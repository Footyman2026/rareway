#!/usr/bin/env python3
"""
SQL tests for the server-authoritative game logic.

Builds a fresh database with a minimal Supabase shim, loads schema/functions/seed,
then checks:
  1. rw_normalise == JS normalise for every alias in the bank (parity)
  2. rw_match == JS matchAnswer for tests/vectors.json
  3. rw_tier boundaries
  4. A full round through the RPCs (scores, Attack the Pin, skip, wrong answer,
     duplicates, hole order, ownership, finish, leaderboard, dispute re-scoring,
     future-date refusal, rate limiting), replayed through the JS engine to
     confirm identical strokes.

Usage: python3 tests/sql_test.py [--db rw_test]   (needs psql + node; creates/drops the db)
"""
import json, os, subprocess, sys, uuid, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
DB = sys.argv[sys.argv.index('--db') + 1] if '--db' in sys.argv else 'rw_test'
AS_PG = os.geteuid() == 0  # running as root locally: use the postgres OS user
PASS = FAIL = 0

def sh(cmd, inp=None):
    if AS_PG: cmd = ['su', 'postgres', '-c', ' '.join(f"'{c}'" if ' ' in c or ';' in c else c for c in cmd)]
    return subprocess.run(cmd, input=inp, capture_output=True, text=True)

def psql(sql, user=None, role=None, ok=True):
    pre = ''
    if user: pre += f"select set_config('request.jwt.claim.sub', '{user}', false);"
    if role: pre += f"select set_config('request.jwt.claim.role', '{role}', false);"
    r = sh(['psql', '-X', '-q', '-At', '-v', 'ON_ERROR_STOP=1', '-d', DB], inp=pre + sql)
    if ok and r.returncode != 0: raise RuntimeError(r.stderr.strip())
    lines = [l for l in r.stdout.splitlines() if l.strip() and l.strip() not in (user or '', role or '')]
    return (lines[-1] if lines else ''), r

def rpc(fn, args, user=None, role=None, ok=True):
    out, r = psql(f"select {fn}({args});", user=user, role=role, ok=ok)
    if not ok: return r
    return json.loads(out) if out.startswith('{') or out.startswith('[') else out

def check(name, cond, detail=''):
    global PASS, FAIL
    if cond: PASS += 1
    else:
        FAIL += 1; print(f'  ✗ {name} {detail}')

def node(js):
    r = subprocess.run(['node', '--input-type=module', '-e', js], capture_output=True, text=True, cwd=ROOT)
    if r.returncode: raise RuntimeError(r.stderr)
    return json.loads(r.stdout)

def setup():
    sh(['dropdb', '--if-exists', DB]); sh(['createdb', DB])
    shim = ROOT / 'tests' / 'supabase_shim.sql'
    r = subprocess.run(['node', 'tools/make_seed_sql.mjs'], capture_output=True, text=True, cwd=ROOT)
    seed = '/tmp/rw_seed.sql'; open(seed, 'w').write(r.stdout); os.chmod(seed, 0o644)
    for f in [shim, ROOT / 'supabase/schema.sql', ROOT / 'supabase/functions.sql', seed]:
        rr = sh(['psql', '-X', '-q', '-v', 'ON_ERROR_STOP=1', '-d', DB, '-f', str(f)])
        if rr.returncode: raise RuntimeError(f'{f}: {rr.stderr}')

def main():
    print(f'Setting up {DB}…'); setup()

    # 1. Normalisation parity over every alias in the bank
    out, _ = psql("select json_agg(json_build_array(alias, alias_norm)) from answer_aliases;")
    pairs = json.loads(out)
    js = node(f"import {{ normalise }} from './js/engine/match.js'; const a = {json.dumps([p[0] for p in pairs])}; console.log(JSON.stringify(a.map(normalise)));")
    mism = [(p[0], p[1], j) for p, j in zip(pairs, js) if p[1] != j]
    check(f'normalise parity on {len(pairs)} aliases', not mism, str(mism[:5]))
    print(f'  normalise parity checked on {len(pairs)} aliases, {len(mism)} mismatches')

    # 2. Match vectors
    V = json.load(open(ROOT / 'tests/vectors.json'))
    q = V['question']
    rows = node(f"import {{ parseAnswers }} from './js/engine/bank.js'; const q = {json.dumps(q)}; console.log(JSON.stringify(q.answers.map(a => ({{ key: parseAnswers(a.c + '=' + a.w)[0].key, c: a.c, w: a.w, al: a.al || [] }}))));")
    sql = "insert into questions (id, text, category, difficulty) values ('test-q', 'Test', 'Test', 2);"
    for a in rows:
        c = a['c'].replace("'", "''")
        sql += f"insert into valid_answers values ('test-q', '{a['key']}', '{c}', {a['w']});"
        for v in [a['c']] + a['al']:
            vv = v.replace("'", "''")
            sql += f"insert into answer_aliases values ('test-q', '{a['key']}', '{vv}', rw_normalise('{vv}')) on conflict do nothing;"
    for rj in q.get('reject', []): sql += f"insert into rejected_answers values ('test-q', rw_normalise('{rj}'));"
    psql(sql)
    for inp, status, key in V['match']:
        res = rpc('rw_match', f"'test-q', '{inp.replace(chr(39), chr(39)*2)}'")
        check(f'match "{inp}"', res['status'] == status and (key is None or res.get('key') == key), f'→ {res}')

    # 3. Scoring table (exclusive rarest + popularity bands)
    cfgj = "jsonb_build_object('t_eagle', 0.01, 't_birdie', 0.05, 't_par', 0.15)"
    for share, rarest, par, strokes in V['tiers']:
        out, _ = psql(f"select rw_tier_strokes({par}, rw_tier({share}, {str(rarest).lower()}, {par}, {cfgj}));")
        check(f'strokes share {share} rarest {rarest} par {par}', int(out) == strokes, f'→ {out}')

    # 4. Full round through the RPCs
    U1, U2 = str(uuid.uuid4()), str(uuid.uuid4())
    today, _ = psql("select rw_today();")
    daily = rpc('rw_get_daily', f"'{today}'", user=U1)
    check('daily has 9 holes, par 36', len(daily['holes']) == 9 and sum(h['par'] for h in daily['holes']) == 36)
    check('daily exposes no answers or question text', 'answers' not in json.dumps(daily) and 'seed' not in json.dumps(daily) and all('text' not in q for q in daily['questions']))
    cid, _ = psql(f"select id from daily_challenges where play_date = '{today}';")
    out, _ = psql(f"select count(*) from (select question_id from popularity_snapshots where challenge_id = {cid} group by question_id having count(*) filter (where is_rarest) = 1) x;")
    check('exactly one designated rarest answer per hole', int(out) == 9, out)
    r = rpc('rw_get_daily', f"'{today}'::date + 1", user=U1, ok=False)
    check('future course refused', r.returncode != 0 and 'not opened' in r.stderr)
    rnd = rpc('rw_start_round', f"'{today}'", user=U1)
    rid = rnd['id']
    check('one official round per day', rpc('rw_start_round', f"'{today}'", user=U1)['id'] == rid)

    def answers(qid):
        out, _ = psql(f"select json_agg(json_build_object('c', v.canonical, 'share', p.share, 'rarest', p.is_rarest) order by p.share desc, v.canonical) from popularity_snapshots p join valid_answers v on v.question_id = p.question_id and v.key = p.answer_key where p.question_id = '{qid}' and p.challenge_id = {cid};")
        return json.loads(out)
    q1, _ = psql(f"select question_id from daily_challenge_holes where challenge_id = {cid} and hole_number = 1;")
    js_sh = node(f"import {{ QUESTIONS }} from './data/questions.js'; import {{ seedShares }} from './js/engine/bank.js'; const q = QUESTIONS.find(x => x.id === '{q1}'); const s = seedShares(q); console.log(JSON.stringify(q.answers.map(a => [a.c, s[a.key]])));")
    sql_sh = {a['c']: float(a['share']) for a in answers(q1)}
    check('snapshot share == JS seed share', all(abs(sql_sh[c] - v) < 1e-9 for c, v in js_sh))

    q_ = lambda t: t.replace("'", "''")
    def open_hole(hole, user=U1, r=None): return rpc('rw_open_hole', f"'{r or rid}', {hole}", user=user)
    def submit(hole, text, final=False, user=U1, r=None): return rpc('rw_submit_answer', f"'{r or rid}', {hole}, '{q_(text)}', 5000, {str(final).lower()}, false", user=user)
    def attack(hole, text, user=U1, r=None):
        rpc('rw_begin_attack', f"'{r or rid}', {hole}", user=user)
        return rpc('rw_attack', f"'{r or rid}', {hole}, '{q_(text)}', 5000, false, false", user=user)
    hs = lambda res, n: res['round']['holes'][n - 1]

    log = []
    plans = ['rarest', 'practice-then-timeout', 'skip', 'mid+practiceattack', 'common+dup+rarer', 'common', 'mid', 'common', 'common']
    for n in range(1, 10):
        par = daily['holes'][n - 1]['par']
        if n == 1:
            r = rpc('rw_submit_answer', f"'{rid}', 1, 'x', 1, false, false", user=U1, ok=False)
            check('cannot answer before the hole is opened', r.returncode != 0 and 'Open the hole' in r.stderr)
        o = open_hole(n); qid = o['question']['id']
        check(f'hole {n} question released on open with a 20s clock', bool(o['question']['text']) and o['seconds'] == 20)
        A = answers(qid); plan = plans[n - 1]; ev = []
        designated = next(a['c'] for a in A if a['rarest'])
        nonrare = [a for a in A if not a['rarest']]
        if n == 4:
            check('cannot play out of order', rpc('rw_submit_answer', f"'{rid}', 5, 'x', 1, false, false", user=U1, ok=False).returncode != 0)
            r = rpc('rw_submit_answer', f"'{rid}', 4, 'x', 1, false, false", user=U2, ok=False)
            check("cannot play someone else's round", r.returncode != 0 and 'not found' in r.stderr.lower())
        if plan == 'rarest':
            res = submit(n, designated); h = hs(res, n)
            check('the designated answer makes the minimum score', h['strokes'] == max(1, par - 3) and h['best']['tier'] == 'rarest' and h['best']['rarest'])
            ev.append(['correct', float(h['best']['share']), True])
        elif plan == 'skip':
            res = rpc('rw_skip_hole', f"'{rid}', {n}", user=U1); ev.append(['skip'])
            check('pick up = triple bogey', hs(res, n)['strokes'] == par + 3)
        elif plan == 'practice-then-timeout':
            p1 = submit(n, 'Zzzqqxx')
            check('unrecognised answer = practice swing (no penalty)', p1.get('kind') == 'practice')
            out, _ = psql(f"select status, strokes, practice_swings from round_holes where round_id = '{rid}' and hole_number = {n};")
            check('practice swing leaves the hole unplayed', out.startswith('pending||1'), out)
            out, _ = psql(f"select count(*) from unrecognised_answers where challenge_id = {cid} and input_norm = rw_normalise('Zzzqqxx');")
            check('practice swing logged for admins', out == '1')
            d = rpc('rw_dispute_answer', f"'{rid}', {n}, 'Zzzqqxx', 'should count'", user=U1)
            check('player can report an unrecognised answer', d.get('ok') is True)
            res = submit(n, 'Qqzzx', final=True); ev.append(['timeout'])
            check('clock runs out without an accepted answer = double bogey', hs(res, n)['strokes'] == par + 2 and res['attempt']['status'] == 'timeout')
        else:
            first = nonrare[0]['c'] if plan.startswith('common') else nonrare[len(nonrare) // 2]['c']
            res = submit(n, first); h = hs(res, n)
            check(f'hole {n}: non-rarest answer never reaches the minimum', h['strokes'] > max(1, par - 3))
            ev.append(['correct', float(h['best']['share']), False])
            if 'dup' in plan:
                check('duplicate attack is free', attack(n, first.upper()).get('kind') == 'duplicate')
            if 'practiceattack' in plan and h['can_attack']:
                pa = attack(n, 'Qqqzzxx')
                check('unrecognised attack = practice swing, no attack used', pa.get('kind') == 'practice')
                out, _ = psql(f"select attacks_left from rounds where id = '{rid}';"); left_before = int(out)
            if 'rarer' in plan and h['can_attack']:
                a = attack(n, nonrare[-1]['c']); ev.append(['atk-correct', float(a['attempt']['share']), False]); res = a
            if hs(res, n)['status'] == 'answered':
                res = rpc('rw_bank_hole', f"'{rid}', {n}", user=U1)
        log.append([par, ev])
        st = hs(res, n)
        check(f'hole {n} complete', st['status'] in ('banked', 'done'), st['status'])
        rv = st.get('reveal') or {}
        check(f'hole {n} reveal never shows the rarest answer', 'rarest' not in rv and all(t['canonical'] != designated for t in rv.get('top', [])))
        nxt = rpc('rw_next_hole', f"'{rid}'", user=U1)
    final = nxt['round']
    check('round finished', final['finished'] is True and final['attacksLeft'] == 0)
    sc = final['scorecard']
    check('scorecard gross = sum of holes', sc['gross'] == sum(h['strokes'] for h in final['holes']))
    out, _ = psql(f"select count(*) from player_achievements where user_id = '{U1}' and achievement_id = 'the-rarest';")
    check('"The Rarest Answer" achievement awarded', out == '1')
    ra = rpc('rw_round_answers', f"'{rid}'", user=U1)
    check('after the round: full lists with exactly one rarest each', len(ra['holes']) == 9 and all(sum(1 for a in x['answers'] if a['rarest']) == 1 for x in ra['holes']))

    js_strokes = node(f"""
      import {{ DEFAULT_CONFIG as cfg }} from './js/engine/config.js';
      import {{ newRound, applyInitial, applyAttack }} from './js/engine/scoring.js';
      const log = {json.dumps(log)};
      const r = newRound({{ date: 'x', number: 1, courseId: 'c', holes: log.map(([par]) => ({{ par, questionId: 'q' }})), cfg }});
      log.forEach(([par, ev], i) => ev.forEach((e, j) => {{
        const o = e[0] === 'skip' ? {{ status: 'skip' }} : e[0] === 'timeout' ? {{ status: 'timeout' }} : {{ status: 'correct', key: 'k' + j, canonical: 'k', share: e[1], rarest: e[2] }};
        if (j === 0) applyInitial(r, i, o, cfg); else applyAttack(r, i, o, cfg);
      }}));
      console.log(JSON.stringify(r.holes.map(h => h.strokes)));""")
    sql_strokes = [h['strokes'] for h in final['holes']]
    check('JS engine and SQL agree on every hole', js_strokes == sql_strokes, f'JS {js_strokes} vs SQL {sql_strokes}')
    print(f'  pars {[p for p, _ in log]}\n  strokes SQL {sql_strokes} / JS {js_strokes}')

    lb = rpc('rw_leaderboard', f"'{today}', null", user=U1)
    check('leaderboard shows the round', lb['total'] == 1 and lb['me']['rank'] == 1)
    r2 = rpc('rw_start_round', f"'{today}'", user=U2); rid2 = r2['id']
    check('answer lists refused mid-round', 'Finish your round' in rpc('rw_round_answers', f"'{rid2}'", user=U2, ok=False).stderr)
    check("can't read another player's round answers", rpc('rw_round_answers', f"'{rid}'", user=U2, ok=False).returncode != 0)
    for n in range(1, 10):
        open_hole(n, user=U2, r=rid2); rpc('rw_skip_hole', f"'{rid2}', {n}", user=U2); rpc('rw_next_hole', f"'{rid2}'", user=U2)
    lb = rpc('rw_leaderboard', f"'{today}', null", user=U2)
    check('second player ranked behind', lb['total'] == 2 and lb['me']['rank'] == 2)

    # Reported answer accepted: added for future days; today's frozen scoring untouched
    did, _ = psql("select id from answer_disputes limit 1;")
    before, _ = psql(f"select count(*) from popularity_snapshots where challenge_id = {cid};")
    res = rpc('rw_admin_resolve_dispute', f"{did}, true, 'Zzzqqxx', 'ok'", role='service_role')
    after, _ = psql(f"select count(*) from popularity_snapshots where challenge_id = {cid};")
    check('accepted answer added; today unchanged', res.get('ok') and before == after)
    check('non-admin cannot resolve disputes', 'Admin only' in rpc('rw_admin_resolve_dispute', f"{did}, true", user=U1, ok=False).stderr)

    # Admin pin: a pinned answer becomes that day's rarest
    fut, _ = psql(f"select ('{today}'::date + 3)::text;")
    fcid, _ = psql(f"select rw_schedule_day('{fut}');")
    fq, _ = psql(f"select question_id from daily_challenge_holes where challenge_id = {fcid} and hole_number = 2;")
    top, _ = psql(f"select key from valid_answers where question_id = '{fq}' order by seed_weight desc limit 1;")
    rpc('rw_admin_set_rarest', f"'{fq}', '{top}'", role='service_role')
    psql(f"select rw_open_challenge('{fut}');")
    out, _ = psql(f"select answer_key from popularity_snapshots where challenge_id = {fcid} and question_id = '{fq}' and is_rarest;")
    check('admin-pinned answer is the designated rarest', out == top, f'{out} vs {top}')
    check('pinning an invalid answer is refused', rpc('rw_admin_set_rarest', f"'{fq}', 'not-an-answer'", role='service_role', ok=False).returncode != 0)
    # Validation catches a broken snapshot; the unique index blocks two rarest answers
    psql(f"update popularity_snapshots set is_rarest = false where challenge_id = {fcid} and question_id = '{fq}';")
    _, rr = psql(f"select rw_validate_challenge({fcid});", ok=False)
    check('validation fails when a hole has no rarest answer', rr.returncode != 0 and 'validation failed' in rr.stderr)
    _, rr = psql(f"update popularity_snapshots set is_rarest = true where challenge_id = {fcid} and question_id = '{fq}';", ok=False)
    check('database refuses two rarest answers on one question', rr.returncode != 0 and 'one_rarest_per_question' in rr.stderr)

    # Shot clock: late answers time out (double bogey); late attacks are cancelled
    U4 = str(uuid.uuid4()); rid4 = rpc('rw_start_round', f"'{today}'", user=U4)['id']
    o = open_hole(1, user=U4, r=rid4); par1 = daily['holes'][0]['par']
    psql(f"update round_holes set opened_at = now() - interval '60 seconds' where round_id = '{rid4}' and hole_number = 1;")
    late = submit(1, answers(o['question']['id'])[0]['c'], user=U4, r=rid4)
    check('late answer = timeout (double bogey)', late['round']['holes'][0]['strokes'] == par1 + 2 and late['attempt']['status'] == 'timeout')
    rpc('rw_next_hole', f"'{rid4}'", user=U4)
    o2 = open_hole(2, user=U4, r=rid4); A2 = [a for a in answers(o2['question']['id']) if not a['rarest']]
    first = submit(2, A2[0]['c'], user=U4, r=rid4)
    if first['round']['holes'][1]['can_attack']:
        rpc('rw_begin_attack', f"'{rid4}', 2", user=U4)
        psql(f"update round_holes set attack_opened_at = now() - interval '60 seconds' where round_id = '{rid4}' and hole_number = 2;")
        la = rpc('rw_attack', f"'{rid4}', 2, '{q_(A2[-1]['c'])}', 60000, false, false", user=U4)
        check('late attack cancelled, attack not used', la['kind'] == 'cancelled' and la['round']['attacksLeft'] == 3)

    out, _ = psql("select rw_resolve('open-countries', 'Swed', false, false)::text;")
    check('suggestion offered (Swed → Sweden)', json.loads(out)['status'] == 'suggest')
    out, _ = psql("select rw_resolve('open-countries', 'Swed', true, false)::text;")
    check('clock ran out: single suggestion accepted', json.loads(out).get('key') == 'sweden')
    out, _ = psql("select rw_resolve('open-countries', 'Swed', false, true)::text;")
    check('suggestion declined: judged as typed', json.loads(out)['status'] == 'incorrect')

    psql("update scoring_config set submit_rate_per_minute = 3;")
    U3 = str(uuid.uuid4()); r3 = rpc('rw_start_round', f"'{today}'", user=U3); open_hole(1, user=U3, r=r3['id'])
    hit = False
    for _ in range(6):
        r = rpc('rw_submit_answer', f"'{r3['id']}', 1, 'qqqq', 1, false, false", user=U3, ok=False)
        if r.returncode != 0 and 'slow down' in r.stderr: hit = True; break
    check('rate limit stops rapid guessing', hit)

    out, rr = psql("set role authenticated; select count(*) from valid_answers;", ok=False)
    check('answers table not readable by players', rr.returncode != 0 and 'permission denied' in rr.stderr)
    out, rr = psql("set role authenticated; select count(*) from popularity_snapshots;", ok=False)
    check('snapshot (incl. rarest flag) not readable by players', rr.returncode != 0 and 'permission denied' in rr.stderr)
    out, rr = psql("set role authenticated; select rw_match('open-countries', 'France');", ok=False)
    check('rw_match not callable by players', rr.returncode != 0 and 'permission denied' in rr.stderr)

    print(f'\nSQL tests: {PASS} passed, {FAIL} failed')
    sys.exit(1 if FAIL else 0)

if __name__ == '__main__':
    main()
