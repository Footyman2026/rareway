#!/usr/bin/env python3
"""
SQL tests for Chainoodle (supabase/chain.sql + the Chainoodle bank and audit), on a fresh database with the real
Rareway schema, functions, factory, seed and grants underneath.

Checks scheduling (Easy, Easy, Moderate, Easy, Moderate; a Challenging day in five; only
audited questions), frozen snapshots
(exactly one mythical per question), the server clock (deadline, grace, refresh-safe,
expiry), submissions (points = base × multiplier half-up, bonus on the fifth, duplicates
and aliases, unrecognised answers, ambiguous, closed rounds), one attempt per day, results,
leaderboard, friend challenges and comparison, admin config/preview/schedule, analytics,
and that nothing secret is exposed. Usage: python3 tests/chain_sql_test.py
"""
import json, sys, uuid
sys.argv += ['--db', 'cr_test']
import sql_test as T
from sql_test import psql, rpc, check, ROOT

def node_score(tiers):
    out = T.node(f"import {{ roundScore }} from './chain/js/scoring.js'; console.log(JSON.stringify(roundScore({json.dumps(tiers)})));")
    return out

def answers_for(qid, tier=None, limit=50):
    cond = f"and p.tier = '{tier}'" if tier else ''
    out, _ = psql(f"""select coalesce(json_agg(v.canonical order by p.share desc), '[]') from cr_snapshots p join valid_answers v on v.question_id = p.question_id and v.key = p.answer_key
                      where p.challenge_id = (select id from cr_challenges where play_date = rw_today()) and p.question_id = '{qid}' {cond} limit {limit};""")
    return json.loads(out)

def main():
    print('Setting up cr_test…'); T.setup()
    r = T.sh(['psql', '-X', '-q', '-v', 'ON_ERROR_STOP=1', '-d', T.DB, '-f', str(ROOT / 'supabase/chain.sql')])
    check('chain.sql applies', r.returncode == 0, r.stderr[-600:])
    r = T.sh(['psql', '-X', '-q', '-v', 'ON_ERROR_STOP=1', '-d', T.DB, '-f', str(ROOT / 'supabase/chain.sql')])
    check('chain.sql is re-runnable', r.returncode == 0, r.stderr[-600:])
    for f in sorted((ROOT / 'supabase').glob('chainoodle_bank_*.sql')) + [ROOT / 'supabase/chainoodle_audit.sql']:
        r = T.sh(['psql', '-X', '-q', '-v', 'ON_ERROR_STOP=1', '-d', T.DB, '-f', str(f)])
        check(f'{f.name} applies', r.returncode == 0, r.stderr[-600:])
    n = psql("select count(*) filter (where cr_status = 'approved'), count(*) filter (where id like 'cn-%' and active) from questions;")
    check('107 approved for Chainoodle; new questions stay out of Rareway', n[0].split('|') == ['107', '0'] if '|' in n[0] else n[:2] == ['107', '0'], n)
    U1, U2, U3 = (str(uuid.uuid4()) for _ in range(3))
    today = psql('select rw_today();')[0]

    # ── Daily challenge ──
    d = rpc('cr_get_daily', 'null', user=U1)
    check('five categories, no question text before play', len(d['categories']) == 5 and 'question' not in json.dumps(d['categories']), json.dumps(d)[:300])
    diffs = [c['difficulty'] for c in d['categories']]
    day = int(psql("select rw_today() - date '2026-12-01';")[0])
    want = [1, 1, 2, 1, 3] if day % 5 == 4 else [1, 1, 2, 1, 2]
    check('Easy, Easy, Moderate, Easy, Moderate (Challenging last one day in five)', diffs == want, diffs)
    check('only audited Chainoodle questions are scheduled', psql("select count(*) from cr_challenge_questions x join questions q on q.id = x.question_id where q.cr_status is distinct from 'approved';")[0] == '0')
    mix5 = rpc('cr_admin_schedule', f"date '2026-12-05'", role='service_role')
    check('1 in 5 days has a Challenging question last', [x['difficulty'] for x in mix5['questions']] == [1, 1, 2, 1, 3], [x['difficulty'] for x in mix5['questions']])
    check('players see the Chainoodle wording', all(len(x['text'].split()) <= 9 for x in mix5['questions']), [x['text'] for x in mix5['questions']])
    check('different categories', len({c['category'] for c in d['categories']}) == 5, [c['category'] for c in d['categories']])
    check('achievable maximum calculated', 0 < d['maxTotal'] <= 3590, d['maxTotal'])
    bad = psql("select count(*) from (select question_id from cr_snapshots group by question_id having count(*) filter (where tier = 'mythical') <> 1) x;")[0]
    check('exactly one mythical per question', bad == '0')
    small = psql("select count(*) from cr_challenge_questions q where (select count(*) from valid_answers v where v.question_id = q.question_id and v.active) < 25;")[0]
    check('every scheduled question has 25+ answers', small == '0')
    check('players cannot read snapshots or answers', psql("set role authenticated; select count(*) from cr_snapshots;", ok=False)[1].returncode != 0)

    # ── One attempt, rounds in order, server clock ──
    st = rpc('cr_start', 'null, null', user=U1); sid = st['session']
    check('official session', st['kind'] == 'official' and len(st['rounds']) == 5 and st['rounds'][0]['status'] == 'pending')
    check('one attempt per day', rpc('cr_start', 'null, null', user=U1)['session'] == sid)
    check('rounds in order', rpc('cr_begin_round', f"'{sid}', 2", user=U1, ok=False).returncode != 0)
    st = rpc('cr_begin_round', f"'{sid}', 1", user=U1)
    r1 = st['rounds'][0]
    check('round 1 live with question and server deadline', r1['status'] == 'live' and r1['question'] and r1['deadline'])
    dl = r1['deadline']
    check('refresh never restarts the clock', rpc('cr_begin_round', f"'{sid}', 1", user=U1)['rounds'][0]['deadline'] == dl)
    check('another player cannot touch this game', rpc('cr_submit', f"'{sid}', 1, 'x'", user=U2, ok=False).returncode != 0)

    q1 = psql(f"select question_id from cr_challenge_questions where position = 1 and challenge_id = (select id from cr_challenges where play_date = rw_today());")[0]
    pool = answers_for(q1, limit=400)
    common = answers_for(q1, 'common')
    res = rpc('cr_submit', f"'{sid}', 1, 'zzqqxxvv'", user=U1)
    check('unrecognised → no link, nothing lost', res['status'] == 'no-link')
    first = common[0] if common else pool[-1]
    res = rpc('cr_submit', f"'{sid}', 1, $${first}$$", user=U1)
    check('first link scored at ×1.00', res['status'] == 'linked' and float(res['link']['multiplier']) == 1 and res['link']['linkNo'] == 1, res)
    res2 = rpc('cr_submit', f"'{sid}', 1, $${first.upper()}$$", user=U1)
    check('duplicate (any spelling) → already linked, no slot used', res2['status'] == 'duplicate')
    picks = [a for a in pool if a != first][:4]
    tiers = [res['link']['tier']]
    for a in picks:
        rr = rpc('cr_submit', f"'{sid}', 1, $${a}$$", user=U1)
        if rr['status'] == 'linked': tiers.append(rr['link']['tier']); last = rr
    check('five links close the round with the 50-point bonus', last['round']['closed'] and last['round']['bonus'] == 50 and last['round']['answers'] == 5, last['round'])
    js = node_score(tiers)
    check('server score == JS engine (base × multiplier, half-up, bonus)', js['total'] == last['round']['score'] + last['round']['bonus'], (js, last['round']))
    check('sixth answer refused', rpc('cr_submit', f"'{sid}', 1, $${pool[-1]}$$", user=U1)['status'] == 'closed')
    sc = psql(f"select count(*) from cr_unrecognised where question_id = '{q1}';")[0]
    check('unrecognised answers logged for review', sc == '1')

    # Round 2: clock expiry (server time)
    rpc('cr_begin_round', f"'{sid}', 2", user=U1)
    q2 = psql(f"select question_id from cr_challenge_questions where position = 2 and challenge_id = (select id from cr_challenges where play_date = rw_today());")[0]
    a2 = answers_for(q2, limit=3)
    rpc('cr_submit', f"'{sid}', 2, $${a2[0]}$$", user=U1)
    check('early end refused while time remains', rpc('cr_end_round', f"'{sid}', 2", user=U1)['rounds'][1]['status'] == 'live')
    psql(f"update cr_session_rounds set deadline = now() - interval '1 second' where session_id = '{sid}' and position = 2;")
    check('within the grace period a late answer still counts', rpc('cr_submit', f"'{sid}', 2, $${a2[1]}$$", user=U1)['status'] == 'linked')
    psql(f"update cr_session_rounds set deadline = now() - interval '5 seconds' where session_id = '{sid}' and position = 2;")
    check('after the deadline + grace: time up', rpc('cr_submit', f"'{sid}', 2, $${a2[2]}$$", user=U1)['status'] == 'time-up')
    st = rpc('cr_state', f"'{sid}'", user=U1)
    check('expired round keeps its links, no bonus', st['rounds'][1]['status'] == 'closed' and st['rounds'][1]['answers'] == 2 and st['rounds'][1]['bonus'] == 0)

    # Rounds 3–5: expire immediately
    for p in (3, 4, 5):
        rpc('cr_begin_round', f"'{sid}', {p}", user=U1)
        psql(f"update cr_session_rounds set deadline = now() - interval '1 second' where session_id = '{sid}' and position = {p};")
        rpc('cr_end_round', f"'{sid}', {p}", user=U1)
    res = rpc('cr_results', f"'{sid}'", user=U1)
    check('results: finished, totals, counts', res['finished'] and res['answersAccepted'] == 7 and res['answersMax'] == 25 and res['chainsCompleted'] == 1, json.dumps(res)[:300])
    check('mythical answers stay secret while the day is live', res['mythicalAnswers'] is None)
    check('global position available', res['position'] == 1 and res['players'] == 1)

    # ── Friend challenge ──
    code = rpc('cr_create_challenge', f"'{sid}'", user=U1)['code']
    check('challenge code', isinstance(code, str) and len(code) == 7)
    info = rpc('cr_challenge', f"'{code}'", user=U2)
    check('challenge info is spoiler-free', 'links' not in json.dumps(info) and info['creatorFinished'] and not info['myFinished'])
    check('no comparison before both finish', rpc('cr_compare', f"'{code}', null", user=U2, ok=False).returncode != 0)
    s2 = rpc('cr_start', f"null, '{code}'", user=U2)['session']
    for p in range(1, 6):
        rpc('cr_begin_round', f"'{s2}', {p}", user=U2)
        if p == 1: rpc('cr_submit', f"'{s2}', 1, $${pool[0]}$$", user=U2)
        psql(f"update cr_session_rounds set deadline = now() - interval '1 second' where session_id = '{s2}' and position = {p};")
        rpc('cr_end_round', f"'{s2}', {p}", user=U2)
    cmp = rpc('cr_compare', f"'{code}', null", user=U2)
    check('comparison: category battles, winner, head-to-head', cmp['winner'] in ('you', 'them', 'draw') and cmp['headToHead']['played'] == 1 and len(cmp['you']['rounds']) == 5, json.dumps(cmp)[:300])
    check('creator sees the same match from their side', rpc('cr_compare', f"'{code}', null", user=U1)['winner'] == {'you': 'them', 'them': 'you', 'draw': 'draw'}[cmp['winner']])
    lb = rpc('cr_leaderboard', 'null', user=U3)
    check('leaderboard: both official players ranked', lb['players'] == 2 and lb['top'][0]['rank'] == 1 and lb['me'] is None)
    check('names validated', rpc('cr_set_name', "'<script>'", user=U1, ok=False).returncode != 0 and rpc('cr_set_name', "'Ethan'", user=U1)['name'] == 'Ethan')

    # ── Admin ──
    check('admin only', rpc('cr_admin_get_config', '', user=U1, ok=False).returncode != 0)
    pv = rpc('cr_admin_preview', f"'{q1}', null", role='service_role')
    check('preview: tiers, mythical, maximum', pv['counts']['mythical'] == 1 and pv['max'] > 0 and pv['mythical'], json.dumps(pv)[:200])
    bad_cfg = rpc('cr_admin_set_config', """'{"allocation": {"legendary": 0.5, "epic": 0.3, "rare": 0.4, "uncommon": 0.15, "common": 0.05}}'::jsonb""", role='service_role', ok=False)
    check('allocations must total 100%', bad_cfg.returncode != 0)
    rpc('cr_admin_set_config', """'{"completionBonus": 60}'::jsonb""", role='service_role')
    check('config change never touches an open day', psql(f"select config->>'completionBonus' from cr_challenges where play_date = '{today}';")[0] == '50')
    sch = rpc('cr_admin_schedule', f"'{today}'::date + 1", role='service_role')
    check('admin can preview tomorrow (unopened)', sch['status'] == 'scheduled' and len(sch['questions']) == 5)
    check('open day cannot be edited', rpc('cr_admin_set_question', f"'{today}', 1, 'sci-elements'", role='service_role', ok=False).returncode != 0)
    an = rpc('cr_admin_analytics', f"'{today}'::date - 7, '{today}'", role='service_role')
    check('analytics', an['games'] == 2 and an['fullChainPct'] is not None and 'sevenDayRetentionPct' in an, json.dumps(an)[:300])
    check('a week of days schedules without running out', all(rpc('cr_admin_schedule', f"'{today}'::date + {i}", role='service_role')['questions'] for i in range(2, 9)))

    print(f'\nChain SQL tests: {T.PASS} passed, {T.FAIL} failed')
    sys.exit(1 if T.FAIL else 0)

if __name__ == '__main__':
    main()
