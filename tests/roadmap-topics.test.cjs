const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const test = require('node:test');
const { runInNewContext } = require('node:vm');

const sources = ['atlas-history.js', 'recall.js', 'progress.js']
  .map(file => readFileSync(join(__dirname, '..', file), 'utf8')).join('\n');

test('The 150 questions cover exactly the 18 roadmap topics', () => {
  const catalog = readFileSync(join(__dirname, '..', 'catalog.js'), 'utf8');
  const problems = runInNewContext(catalog + '\nproblems');
  const counts = new Map();
  for (const { topic } of problems) counts.set(topic, (counts.get(topic) ?? 0) + 1);

  assert.equal(new Set(problems.map(problem => problem.slug)).size, 150);
  assert.deepEqual(Object.fromEntries(counts), {
    'Arrays & Hashing': 9,
    'Two Pointers': 5,
    'Stack': 6,
    'Binary Search': 7,
    'Sliding Window': 6,
    'Linked List': 11,
    'Trees': 15,
    'Tries': 3,
    'Backtracking': 10,
    'Heap / Priority Queue': 7,
    'Graphs': 13,
    '1-D Dynamic Programming': 12,
    'Intervals': 6,
    'Greedy': 8,
    'Advanced Graphs': 6,
    '2-D Dynamic Programming': 11,
    'Bit Manipulation': 7,
    'Math & Geometry': 8
  });
  assert.equal(problems.find(problem => problem.slug === 'copy-list-with-random-pointer').topic, 'Linked List');
  assert.equal(problems.find(problem => problem.slug === 'top-k-frequent-elements').topic, 'Arrays & Hashing');
  assert.equal(problems.find(problem => problem.slug === 'alien-dictionary').topic, 'Advanced Graphs');
});

test('Roadmap totals use topics while the star map retains its technique groups', () => {
  const deck = [
    { title: 'Two Sum', pattern: 'Hash map / set', topic: 'Arrays & Hashing' },
    { title: 'Product of Array Except Self', pattern: 'Prefix and suffix', topic: 'Arrays & Hashing' },
    { title: 'Top K Frequent Elements', pattern: 'Heap / priority queue', topic: 'Arrays & Hashing' },
    { title: 'Copy List With Random Pointer', pattern: 'Hash map / set', topic: 'Linked List' },
    { title: 'Add Two Numbers', pattern: 'Pointer rewiring', topic: 'Linked List' }
  ];
  const storage = new Map();
  let now = Date.UTC(2026, 0, 3);
  class Clock extends Date { static now() { return now; } }
  const PracticeProgress = runInNewContext(sources + '\nPracticeProgress', {
    Date: Clock,
    crypto: { randomUUID },
    localStorage: {
      getItem: key => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value)
    }
  });
  const progress = new PracticeProgress(deck);
  progress.logAttempt('Two Sum', { outcome: 'solo', minutes: 20, explained: true });
  now += 86_400_000;
  progress.logAttempt('Two Sum', { outcome: 'solo' });
  progress.logAttempt('Product of Array Except Self', { outcome: 'solo' });
  progress.rate('Two Sum', 'solid');
  const solvedAt = new Date(now).toISOString();
  progress.importAtlasHistory([
    { title: 'Two Sum', solvedAt },
    { title: 'Top K Frequent Elements', solvedAt },
    { title: 'Top K Frequent Elements', solvedAt },
    { title: 'Copy List With Random Pointer', solvedAt }
  ]);
  const guest = progress.metrics();
  assert.deepEqual(Array.from(guest.topics, topic => topic.solved), [2, 0]);

  const account = new PracticeProgress(deck);
  account.useStorageScope('test-account');
  account.importData(progress.exportData());
  const { topics, starMap, historyMatches, covered, timed, repeated, reviewed } = account.metrics();
  assert.deepEqual(structuredClone(topics), [
    { name: 'Arrays & Hashing', total: 3, solved: 3, independent: 2 },
    { name: 'Linked List', total: 2, solved: 1, independent: 0 }
  ]);
  assert.equal(covered, 1);
  assert.equal(timed, 1);
  assert.equal(repeated, 1);
  assert.equal(reviewed, 1);
  assert.equal(historyMatches.size, 3);
  assert.deepEqual(structuredClone(starMap), [
    { name: 'Foundations', total: 3, independent: 2, historical: 2 },
    { name: 'Core', total: 1, independent: 0, historical: 0 },
    { name: 'Heap + graph', total: 1, independent: 0, historical: 1 },
    { name: 'Advanced', total: 0, independent: 0, historical: 0 },
    { name: 'Expert', total: 0, independent: 0, historical: 0 }
  ]);
});
