const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { randomUUID } = require('node:crypto');
const { join } = require('node:path');
const test = require('node:test');
const { runInNewContext } = require('node:vm');

const root = join(__dirname, '..');
const sources = ['catalog.js', 'concurrency.js', 'atlas-history.js', 'recall.js', 'progress.js', 'sprint.js']
  .map(name => readFileSync(join(root, name), 'utf8')).join('\n');
const hour = 3_600_000;
const day = 24 * hour;
const start = Date.UTC(2026, 0, 3, 12);
const retryTitle = 'Contains Duplicate';
const hintTitle = 'Valid Anagram';
const concurrencyTitle = 'Join parallel squares';
const storageKey = 'recall-lab-progress-v4-tracks';

function fixture() {
  const storage = new Map();
  let now = start;
  let writes = 0;
  class Clock extends Date {
    constructor(...args) {
      super(...(args.length ? args : [now]));
    }
    static now() { return now; }
  }

  const { PracticeProgress, problems, concurrencyCards, buildSprintDay, sprintEvidence,
    startRecall, transitionRecall, recallNeedsAttention } = runInNewContext(
    sources + '\n({ PracticeProgress, problems, concurrencyCards, buildSprintDay, sprintEvidence,\n' +
      'startRecall, transitionRecall, recallNeedsAttention })',
    {
      Date: Clock,
      crypto: { randomUUID },
      localStorage: {
        getItem: key => storage.get(key) ?? null,
        setItem: (key, value) => { writes++; storage.set(key, value); }
      }
    }
  );

  const reload = () => new PracticeProgress(problems, concurrencyCards);
  return {
    progress: reload(),
    reload,
    storage,
    writeCount: () => writes,
    setNow: at => { now = at; },
    encounter: (progress, title) => startRecall(title, progress.reviews[title], now),
    transition: transitionRecall,
    needsAttention: schedule => recallNeedsAttention(schedule, now),
    plan: (progress, number = 1) => buildSprintDay(number, progress, now),
    evidence: progress => sprintEvidence(progress, now)
  };
}

const titles = rows => Array.from(rows, ({ problem }) => problem.title);

test('One recall state grades aids after independent recall, without duplicate events', () => {
  const { progress, encounter, transition, needsAttention } = fixture();
  let state = encounter(progress, retryTitle);
  const press = action => {
    const next = transition(state, action);
    if (next.choice !== state.choice) progress.rate(state.title, next.choice, { day: 1 });
    state = next;
    return progress.recallSchedules().get(state.title);
  };
  assert.equal(press('solid').due - start, 7 * day);
  const hint = press('hint');
  assert.equal(hint.choice, 'hard');
  assert.equal(hint.due - hint.updatedAt, 3 * day);
  assert.equal(press('hint').due, hint.due);
  assert.equal(press('hint').due, hint.due);
  assert.equal(press('solid').choice, 'hard', 'A hinted attempt cannot be credited as unaided');
  assert.equal(progress.recallEvents.length, 2);
  assert.ok(needsAttention(hint));
  const miss = press('answer');
  assert.equal(miss.choice, 'again');
  assert.equal(miss.due - miss.updatedAt, day);
  const retry = press('retry');
  assert.equal(retry.due - retry.updatedAt, 6 * hour);
  assert.equal(press('answer').due, retry.due);
  assert.equal(press('answer').choice, 'retry');
  assert.equal(progress.recallEvents.length, 4);
  assert.equal(progress.recallSchedules().has(hintTitle), false);
});

test('Re-entering a card before its due time opens aids without postponing its review', () => {
  const { progress, reload, encounter, transition, setNow } = fixture();
  const scheduled = progress.rate(retryTitle, 'retry');
  const view = reload();
  setNow(scheduled.due - 1);
  const beforeDue = encounter(view, retryTitle);
  assert.equal(beforeDue.choice, 'retry');
  assert.equal(transition(beforeDue, 'hint').choice, 'retry');
  assert.equal(transition(beforeDue, 'answer').choice, 'retry');
  assert.equal(view.recallSchedules().get(retryTitle).due, scheduled.due);

  setNow(scheduled.due);
  const atDue = encounter(view, retryTitle);
  assert.equal(atDue.choice, null);
  assert.equal(transition(atDue, 'solid').choice, 'solid');
  assert.equal(transition(atDue, 'hint').choice, 'hard');
});

test('A Go attempt gives a date without filling the flashcard grade', () => {
  const { progress, encounter, transition, needsAttention } = fixture();
  progress.logAttempt(retryTitle, { outcome: 'solo', minutes: 20, explained: true });
  const before = progress.recallSchedules().get(retryTitle);
  assert.equal(before.source, 'attempt');
  assert.equal(needsAttention(before), false);
  const reveal = transition(encounter(progress, retryTitle), 'hint');
  const saved = progress.rate(retryTitle, reveal.choice);
  assert.equal(saved.choice, 'hard');
  assert.equal(needsAttention(progress.recallSchedules().get(retryTitle)), true);
});

test('Hint and Retry show as scheduled, then join Day Board review exactly when due', () => {
  const { progress, plan, setNow, writeCount } = fixture();
  const retry = progress.rate(retryTitle, 'retry', { day: 1 });
  assert.equal(writeCount(), 1, 'Starting the plan and rating the card is one save');
  const hint = progress.rate(hintTitle, 'hard', { day: 1 });
  assert.equal(progress.sprint.startedAt, start);
  assert.equal(retry.due, start + 6 * hour);
  assert.equal(hint.due, start + 3 * day);

  setNow(retry.due - 1);
  const early = plan(progress);
  assert.equal(early.covered, 2);
  assert.deepEqual(titles(early.scheduled).slice(0, 2), [retryTitle, hintTitle]);
  assert.ok(!titles(early.review).includes(retryTitle));
  assert.ok(!titles(early.review).includes(hintTitle));
  assert.ok(!Array.from(progress.dueCards(progress.recallSchedules(), retry.due - 1), card => card.title).includes(retryTitle));

  setNow(retry.due);
  assert.equal(plan(progress).covered, 2, 'A due review does not undo coverage');
  assert.deepEqual(titles(plan(progress).due), [retryTitle]);
  assert.equal(titles(plan(progress).review)[0], retryTitle);
  assert.deepEqual(titles(plan(progress).scheduled), [hintTitle]);

  setNow(hint.due);
  assert.deepEqual(titles(plan(progress).due), [retryTitle, hintTitle]);
  assert.deepEqual(titles(plan(progress).review).slice(0, 2), [retryTitle, hintTitle]);
  assert.deepEqual(titles(plan(progress, 2).due), []);
});

test('A due review from before the plan appears once while still needing plan coverage', () => {
  const { progress, plan, setNow } = fixture();
  const retry = progress.rate(retryTitle, 'retry');
  setNow(start + hour);
  progress.setSprintDay(1);
  assert.ok(titles(plan(progress).scheduled).includes(retryTitle));
  assert.ok(!titles(plan(progress).review).includes(retryTitle), 'Automatic review respects a future date from before the plan');
  setNow(retry.due);

  const model = plan(progress);
  assert.equal(model.covered, 0);
  assert.ok(Array.from(model.remaining, card => card.title).includes(retryTitle));
  assert.deepEqual(titles(model.due), [retryTitle]);
  assert.equal(titles(model.review).filter(title => title === retryTitle).length, 1);
  assert.equal(model.review[0].problem.title, retryTitle);
});

test('Go practice adds a fallback due date that a later flashcard grade supersedes', () => {
  const { progress, plan, setNow } = fixture();
  progress.setSprintDay(1);
  progress.logAttempt(retryTitle, { outcome: 'solo', minutes: 20, explained: true });

  let date = progress.recallSchedules().get(retryTitle);
  assert.equal(date.source, 'attempt');
  assert.equal(date.due, start + 7 * day);
  const retry = progress.rate(retryTitle, 'retry', { day: 1 });
  date = progress.recallSchedules().get(retryTitle);
  assert.equal(date.source, 'recall');
  assert.equal(date.due, retry.due);
  setNow(retry.due);
  assert.equal(plan(progress).covered, 1);
  assert.deepEqual(titles(plan(progress).due), [retryTitle]);
});

test('Successful due reviews increase intervals, while early reviews keep the date and hints reset it', () => {
  const { progress, reload, setNow } = fixture();
  const first = progress.rate(retryTitle, 'solid');
  assert.equal(first.due, start + 7 * day);
  setNow(start + day);
  const early = progress.rate(retryTitle, 'solid');
  assert.equal(early.due, first.due);
  assert.equal(early.stage, first.stage);

  setNow(first.due);
  const second = progress.rate(retryTitle, 'solid');
  assert.equal(second.due - second.updatedAt, 14 * day);
  const reloaded = reload();
  setNow(second.due);
  const third = reloaded.rate(retryTitle, 'solid');
  assert.equal(third.due - third.updatedAt, 30 * day);
  setNow(third.due);
  const fourth = reloaded.rate(retryTitle, 'solid');
  assert.equal(fourth.due - fourth.updatedAt, 30 * day);

  setNow(fourth.due);
  const hint = reloaded.rate(retryTitle, 'hard');
  assert.equal(hint.due - hint.updatedAt, 3 * day);
  setNow(hint.due);
  const afterHint = reloaded.rate(retryTitle, 'solid');
  assert.equal(afterHint.due - afterHint.updatedAt, 7 * day);
});

test('An explicit second recall restarts the interval from the new grade', () => {
  const { progress, encounter, transition, setNow, reload } = fixture();
  const first = progress.rate(retryTitle, 'solid');
  setNow(first.due);
  const dueReview = progress.rate(retryTitle, 'solid');
  assert.equal(dueReview.due - dueReview.updatedAt, 14 * day);

  const practicedAt = dueReview.updatedAt + day;
  setNow(practicedAt);
  const restarted = transition(encounter(progress, retryTitle), 'restart');
  assert.equal(restarted.choice, null);
  assert.equal(restarted.aid, null);
  assert.equal(progress.recallSchedules().get(retryTitle).due, dueReview.due);

  const graded = transition(restarted, 'solid');
  const repeated = progress.rate(retryTitle, graded.choice, { newAttempt: graded.newAttempt });
  assert.equal(repeated.due, practicedAt + 14 * day);
  assert.equal(repeated.stage, dueReview.stage);
  const reopened = reload();
  assert.equal(reopened.recallSchedules().get(retryTitle).due, repeated.due);
  assert.ok(reopened.undoLog(retryTitle, 'recall', repeated.eventId));
  assert.equal(reopened.recallSchedules().get(retryTitle).due, dueReview.due);
});

test('Recall again closes the answer and a repeated miss is due tomorrow from the new attempt', () => {
  const { progress, encounter, transition, setNow } = fixture();
  let state = transition(encounter(progress, retryTitle), 'answer');
  const first = progress.rate(retryTitle, state.choice);
  setNow(start + hour);
  state = transition(state, 'restart');
  assert.equal(state.aid, null);
  state = transition(state, 'answer');
  const repeated = progress.rate(retryTitle, state.choice, { newAttempt: state.newAttempt });
  assert.equal(repeated.choice, 'again');
  assert.equal(repeated.due, first.due + hour);
});

test('Explicit Retry is weak recall evidence, not an answer miss', () => {
  const { progress, evidence } = fixture();
  const retry = progress.rate(retryTitle, 'retry', { day: 1 });
  assert.equal(retry.rating, 'again');
  assert.equal(progress.recallEvents[0].choice, 'retry');
  const result = evidence(progress);
  assert.ok(result.recallGaps.some(gap => gap.problem.title === retryTitle));
  assert.equal(result.recentMisses.has(retryTitle), false);
  progress.rate(hintTitle, 'again', { day: 1 });
  assert.equal(evidence(progress).recentMisses.get(hintTitle), 1);
});

test('Legacy v4 Retry keeps its exact due time and only identifies a matching event as Retry', () => {
  const { reload, storage } = fixture();
  const due = start + 6 * hour;
  storage.set(storageKey, JSON.stringify({
    format: 'recall-lab-progress', version: 4,
    reviews: { [retryTitle]: { rating: 'again', solid: false, days: 1, due, updatedAt: start } },
    recallEvents: [
      { id: 'older-event', title: retryTitle, rating: 'again', at: start - day },
      { id: 'legacy-retry', title: retryTitle, rating: 'again', at: start }
    ],
    attempts: []
  }));

  const progress = reload();
  assert.equal(progress.recallSchedules().get(retryTitle).choice, 'retry');
  assert.equal(progress.recallSchedules().get(retryTitle).due, due);
  assert.equal(progress.recallEvents[0].choice, undefined);
  assert.equal(progress.recallEvents[1].choice, 'retry');
  const backup = progress.guestBackup();
  progress.useStorageScope('separate-account');
  assert.equal(progress.recallSchedules().has(retryTitle), false);
  progress.importData(backup);
  assert.equal(progress.recallSchedules().get(retryTitle).due, due);
  assert.equal(progress.recallSchedules().get(retryTitle).choice, 'retry');
});

test('A stale cloud merge cannot undo Retry or duplicate recall events', () => {
  const { progress, reload, setNow } = fixture();
  progress.rate(retryTitle, 'solid');
  const stale = progress.exportData();
  setNow(start + 5_000);
  const retry = progress.rate(retryTitle, 'retry');

  const current = reload();
  for (let i = 0; i < 2; i++) current.reconcileCloudData(stale);
  assert.equal(current.recallSchedules().get(retryTitle).choice, 'retry');
  assert.equal(current.recallSchedules().get(retryTitle).due, retry.due);
  assert.equal(current.recallEvents.length, 2);
});

test('Storage refresh loads updates for the current account or guest only', () => {
  const { progress, reload } = fixture();
  const observer = reload();
  progress.rate(retryTitle, 'retry');
  assert.equal(observer.refreshFromStorage(storageKey + ':account:unrelated'), null);
  assert.equal(observer.recallSchedules().has(retryTitle), false);
  assert.equal(observer.refreshFromStorage(storageKey).reviews, 1);
  assert.equal(observer.recallSchedules().get(retryTitle).choice, 'retry');
  assert.equal(observer.refreshFromStorage(storageKey), null);
});

test('A stale tab cannot extend or duplicate a scheduled retry', () => {
  const { progress, reload, setNow, writeCount } = fixture();
  const olderView = reload();
  const retry = progress.rate(retryTitle, 'retry');
  setNow(start + hour);
  const writes = writeCount();
  assert.equal(olderView.rate(retryTitle, 'hard').due, retry.due);
  assert.equal(olderView.rate(retryTitle, 'retry').due, retry.due);
  assert.equal(olderView.rate(retryTitle, 'again').choice, 'retry');
  assert.equal(olderView.recallEvents.length, 1);
  assert.equal(writeCount(), writes);
});

test('Concurrency spaced review waits until a missed exercise is due', () => {
  const { progress } = fixture();
  const miss = progress.rate(concurrencyTitle, 'again');
  assert.ok(!titles(progress.extraPractice(miss.due - 1).review).includes(concurrencyTitle));
  assert.equal(titles(progress.extraPractice(miss.due).review)[0], concurrencyTitle);
});
