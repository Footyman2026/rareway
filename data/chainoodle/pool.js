// The questions Chainoodle may schedule: the new bank plus the legacy questions the audit
// approved (with their plainer Chainoodle wording). Used by the offline demo and practice,
// and by tools/chainoodle_sql.mjs to mark the same pool in the database.
import { QUESTIONS } from '../questions.js';
import { CHAINOODLE_QUESTIONS } from './index.js';
import { APPROVED } from './audit.js';

const LEGACY_PLACE = {
  'lit-shakespeare': ['Film, TV & Books', null], 'sci-bones': ['Words & Brands', 'cn-body'], 'fod-uk-cheese': ['Food & Drink', 'cn-cheese'],
  'his-us-presidents': ['People & Culture', null], 'geo-landlocked': ['Places', 'cn-country'], 'ftv-pixar': ['Film, TV & Books', 'cn-disney-film'],
  'open-shed': ['Home & Everyday', 'cn-tool'],
};

export function chainoodlePool() {
  const legacy = QUESTIONS.filter(q => APPROVED[q.id]).map(q => {
    const [category, family] = LEGACY_PLACE[q.id] || [q.category, null];
    return { ...q, q: APPROVED[q.id].text, storedText: q.q, difficulty: APPROVED[q.id].grade, category, family: family || q.family || q.id, bank: 'legacy', active: true };
  });
  return [...CHAINOODLE_QUESTIONS, ...legacy];
}
