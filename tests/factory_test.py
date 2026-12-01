"""Unit tests for the Question Factory core.  python3 -m unittest tests/factory_test.py"""
import json
import subprocess
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
from factory.core import answer_key, build_answers, normalise, popularity_weight  # noqa: E402
from factory.validate import REPETITIVE, grade  # noqa: E402
from factory.core import Answer, Question  # noqa: E402

SAMPLES = ['The Beatles', 'Zürich', "Mozart's Requiem", 'Bosnia & Herzegovina', '3.1 Phillips', 'Cookies', 'Glasses', 'São Tomé',
           'A Tale of Two Cities', "O'Neill", 'Ćevapi', 'Hammersmith & City', 'X-ray', 'Ice-cream', 'Kraków', 'Les Misérables']


class Core(unittest.TestCase):
    def test_normalise_matches_js(self):
        js = subprocess.run(['node', '--input-type=module', '-e',
                             f"import {{ normalise, answerKey }} from './js/engine/match.js'; const s = {json.dumps(SAMPLES)}; console.log(JSON.stringify([s.map(normalise), s.map(answerKey)]))"],
                            capture_output=True, text=True, cwd=ROOT, check=True)
        n, k = json.loads(js.stdout)
        self.assertEqual([normalise(s) for s in SAMPLES], n)
        self.assertEqual([answer_key(s) for s in SAMPLES], k)

    def test_dedupe_merges_and_drops_shared_aliases(self):
        a = build_answers([('Paris', 5, ['Paree', 'Lutetia'], None), ('paris', 2, ['City of Light'], None),
                           ('Rome', 4, ['Roma', 'Paree'], None), ('The Rome', 1, [], None), ('Milan', 1, ['Rome'], None)], max_aliases=4)
        names = [x.canonical for x in a]
        self.assertEqual(names, ['Paris', 'Rome', 'Milan'])           # "paris" and "The Rome" merged
        paris = a[0]
        self.assertEqual(paris.weight, 5)                               # homonyms: the most popular one counts (max)
        self.assertNotIn('Paree', paris.aliases)                       # claimed by two answers → dropped
        self.assertIn('City of Light', paris.aliases)
        self.assertNotIn('Rome', a[2].aliases)                         # another answer's name is never an alias

    def test_caps(self):
        a = build_answers([(f'Name {i}', i + 1, [f'Alias {i} {j}' for j in range(10)], None) for i in range(50)], max_answers=20, max_aliases=3)
        self.assertEqual(len(a), 20)
        self.assertTrue(all(len(x.aliases) <= 3 for x in a))
        self.assertEqual(a[0].canonical, 'Name 49')                    # most popular kept

    def test_weights_monotonic(self):
        self.assertLess(popularity_weight(10), popularity_weight(1000))
        self.assertGreater(popularity_weight(0), 0)

    def test_repetitive_patterns(self):
        self.assertTrue(REPETITIVE.search('Name a city beginning with the letter B'))
        self.assertTrue(REPETITIVE.search('Name a film released in 1994'))
        self.assertFalse(REPETITIVE.search('Name a club that has played in La Liga at any time from 2010–11 to 2024–25'))

    def test_grade(self):
        q = Question('x', 'q', 'c', 'wordnet', 'g', [Answer(f'a{i}', 100 if i < 10 else 1) for i in range(2000)])
        self.assertEqual(grade(q), 1)                                    # a few very obvious answers
        q = Question('x', 'q', 'c', 'wordnet', 'g', [Answer(f'a{i}', 1) for i in range(2000)])
        self.assertEqual(grade(q), 4)                                    # no obvious answers at all



class ChainoodleWording(unittest.TestCase):
    """factory/accessibility.py must agree with js/engine/accessibility.js."""
    CASES = ['Name a fruit', 'Name a town or city in Africa with over 20,000 people', 'Name a species of mammal (common name)',
             'Name a UK Prime Minister who held office at any time between 1945 and 2025', 'Name a famous writer',
             'Name a band or musical group formed in the 1960s', 'Name a letter of the Greek alphabet', 'Name something you find in a kitchen']

    def test_parity_with_browser_rules(self):
        from factory.accessibility import text_problems
        js = subprocess.run(['node', '--input-type=module', '-e',
            "import('./js/engine/accessibility.js').then(m => console.log(JSON.stringify(" + json.dumps(self.CASES) + ".map(t => m.textProblems(t)))))"],
            capture_output=True, text=True, check=True, cwd=ROOT)
        self.assertEqual(json.loads(js.stdout), [text_problems(t) for t in self.CASES])

if __name__ == '__main__':
    unittest.main()
