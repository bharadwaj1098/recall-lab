const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const test = require('node:test');
const { runInNewContext } = require('node:vm');

const sources = ['catalog.js', 'atlas-history.js', 'recall.js', 'progress.js', 'sprint.js', 'daily-practice.js']
  .map(file => readFileSync(join(__dirname, '..', file), 'utf8')).join('\n');
const morning = new Date(2026, 0, 9, 7).getTime();
const hour = 3_600_000;
const day = 24 * hour;
const tree = 'Binary Tree Level Order Traversal';
const treeSibling = 'Binary Tree Right Side View';
const hash = 'Contains Duplicate';

function fixture() {
  let now = morning;
  const storage = new Map();
  class Clock extends Date { static now() { return now; } }
  const { PracticeProgress, problems, buildDailyPractice } = runInNewContext(
    sources + '\n({ PracticeProgress, problems, buildDailyPractice })', {
      Date: Clock,
      crypto: { randomUUID },
      localStorage: {
        getItem: key => storage.get(key) ?? null,
        setItem: (key, value) => storage.set(key, value)
      }
    }
  );
  const reload = () => new PracticeProgress(problems, [{ title: 'Test Go Concurrency Card' }]);
  const progress = reload();
  return {
    progress,
    reload,
    setNow: at => { now = at; },
    plan: (state = progress) => buildDailyPractice(state)
  };
}

const reviewTitles = plan => Array.from(plan.reviews, ({ problem }) => problem.title);

test('A fresh learner gets one Easy Go problem and no manufactured due reviews', () => {
  const { plan } = fixture();
  const today = plan();
  assert.equal(today.dueCount, 0);
  assert.deepEqual(reviewTitles(today), []);
  assert.equal(today.nextDue, null);
  assert.equal(today.drill.problem.title, hash);
  assert.equal(today.drill.problem.difficulty, 'Easy');
  assert.equal(today.completedReviews, 0);
  assert.equal(today.completedDrill, false);
});

test('Review queue favors recent misses and retries while very overdue recalls still surface', () => {
  const { progress, setNow, plan } = fixture();
  setNow(morning - 12 * day);
  progress.rate(hash, 'solid');
  setNow(morning - 7 * day);
  progress.rate('Valid Anagram', 'solid');
  setNow(morning - day);
  progress.rate('Two Sum', 'again');
  setNow(morning - 8 * hour);
  progress.rate(tree, 'retry');
  setNow(morning - day / 3);
  const upcoming = progress.rate('Valid Palindrome', 'hard');
  setNow(morning);

  const today = plan();
  assert.equal(today.dueCount, 4);
  assert.deepEqual(reviewTitles(today), [hash, tree, 'Two Sum']);
  assert.match(today.reviews[1].reason, /retry is due/);
  assert.match(today.reviews[2].reason, /missed/);
  assert.equal(today.nextDue, upcoming.due);
  assert.equal(today.drill, null);
});

test('A failed Go attempt suggests a fresh implementation of that problem', () => {
  const { progress, setNow, plan } = fixture();
  setNow(morning - 10 * hour);
  const attempt = progress.logAttempt(tree, { outcome: 'stuck' });
  setNow(morning);
  assert.equal(plan().drill.problem.title, tree);
  assert.match(plan().drill.reason, /blank Go file after getting stuck/);
  assert.equal(plan().nextDue, attempt.at + day);

  setNow(attempt.at + day);
  assert.deepEqual(reviewTitles(plan()), [tree]);
  assert.equal(plan().drill.problem.title, treeSibling);
  assert.match(plan().reviews[0].reason, /got stuck/);
});

test('A recall struggle recommends a related Go problem without opening a future recall early', () => {
  const { progress, plan } = fixture();
  const missed = progress.rate(tree, 'again');
  const today = plan();
  assert.equal(today.completedReviews, 1);
  assert.deepEqual(reviewTitles(today), []);
  assert.equal(today.nextDue, missed.due);
  assert.equal(today.drill.problem.title, treeSibling);
  assert.match(today.drill.reason, /hard|struggled/);
});

test('Daily slots use actual persisted logs and free space after undo or local midnight', () => {
  const { progress, reload, setNow, plan } = fixture();
  setNow(morning - 8 * day);
  for (const title of [hash, 'Valid Anagram', 'Two Sum', tree]) progress.rate(title, 'solid');
  setNow(morning);
  assert.equal(plan().reviews.length, 3);
  const title = plan().reviews[0].problem.title;
  progress.rate(title, 'hard');
  const changed = progress.rate(title, 'again');
  setNow(morning + 1);
  progress.logAttempt('Test Go Concurrency Card', { outcome: 'solo' });
  assert.equal(plan().completedDrill, false);
  const go = progress.logAttempt('Valid Parentheses', { outcome: 'solo' });
  const saved = reload();
  assert.equal(plan(saved).completedReviews, 1);
  assert.equal(plan(saved).reviews.length, 2);
  assert.equal(plan(saved).completedDrill, true);
  assert.equal(plan(saved).drill, null);
  assert.equal(saved.undoLog(title, 'recall', changed.eventId), true);
  assert.equal(plan(saved).completedReviews, 1);
  assert.equal(saved.undoLog(title, 'recall', saved.latestLog(title, 'recall').id), true);
  assert.equal(plan(saved).completedReviews, 0);
  assert.equal(plan(saved).reviews.length, 3);
  assert.equal(saved.undoLog(go.title, 'attempt', go.id), true);
  assert.equal(plan(saved).completedDrill, false);
  setNow(new Date(2026, 0, 10, 0).getTime());
  assert.equal(plan(saved).completedReviews, 0);
  assert.equal(plan(saved).reviews.length, 3);
});

test('A six-hour retry remains available on the same day after coming due', () => {
  const { progress, setNow, plan } = fixture();
  const review = progress.rate(tree, 'retry');
  setNow(review.due - 1);
  assert.equal(plan().dueCount, 0);
  assert.equal(plan().nextDue, review.due);
  setNow(review.due);
  assert.equal(plan().dueCount, 1);
  assert.deepEqual(reviewTitles(plan()), [tree]);
  assert.equal(plan().completedReviews, 1);
});
