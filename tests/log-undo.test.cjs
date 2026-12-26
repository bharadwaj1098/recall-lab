const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { randomUUID } = require('node:crypto');
const { join } = require('node:path');
const test = require('node:test');
const { runInNewContext } = require('node:vm');

const sources = ['catalog.js', 'atlas-history.js', 'recall.js', 'progress.js', 'sprint.js']
  .map(name => readFileSync(join(__dirname, '..', name), 'utf8')).join('\n');
const start = Date.UTC(2026, 0, 3, 12);
const hour = 3_600_000;
const day = 24 * hour;
const title = 'Contains Duplicate';
const other = 'Valid Anagram';

function fixture() {
  const storage = new Map();
  let now = start;
  let writes = 0;
  class Clock extends Date {
    constructor(...args) { super(...(args.length ? args : [now])); }
    static now() { return now; }
  }
  const { PracticeProgress, problems, buildSprintDay } = runInNewContext(
    sources + '\n({ PracticeProgress, problems, buildSprintDay })',
    {
      Date: Clock,
      crypto: { randomUUID },
      localStorage: {
        getItem: key => storage.get(key) ?? null,
        setItem: (key, value) => { writes++; storage.set(key, value); }
      }
    }
  );
  const reload = () => new PracticeProgress(problems);
  return {
    progress: reload(),
    reload,
    setNow: time => { now = time; },
    writes: () => writes,
    plan: progress => buildSprintDay(1, progress, now)
  };
}

const solo = { outcome: 'solo', minutes: 20, explained: true };
const activeIds = rows => Array.from(rows, row => row.id);
const plain = value => JSON.parse(JSON.stringify(value));
const backup = fields => ({ format: 'recall-lab-progress', version: 4, reviews: {}, attempts: [], ...fields });

test('Undoing recall restores the exact previous due date and stage, then allows another undo', () => {
  const { progress, reload, setNow, plan } = fixture();
  const first = progress.rate(title, 'solid', { day: 1 });
  setNow(first.due);
  const second = progress.rate(title, 'solid');
  const independent = progress.rate(other, 'hard');
  setNow(second.due);
  const latest = progress.rate(title, 'retry');

  assert.equal(second.stage, 1);
  assert.equal(progress.latestLog(title, 'recall').id, latest.eventId);
  assert.equal(progress.undoLog(title, 'recall', latest.eventId), true);

  const reopened = reload();
  assert.deepEqual(plain(reopened.reviews[title]), plain(second));
  assert.deepEqual(plain(reopened.reviews[other]), plain(independent));
  assert.deepEqual(activeIds(reopened.recallEvents), [first.eventId, second.eventId, independent.eventId]);
  assert.equal(reopened.recallSchedules().get(title).due, second.due);
  assert.equal(plan(reopened).covered, 2);
  assert.equal(reopened.undoLog(title, 'recall', second.eventId), true);
  assert.deepEqual(plain(reopened.reviews[title]), plain(first));
  assert.equal(reopened.undoLog(title, 'recall', first.eventId), true);
  assert.equal(reopened.latestLog(title, 'recall'), null);
  assert.equal(reopened.recallSchedules().has(title), false);
  assert.equal(plan(reopened).covered, 1);
});

test('Undoing a saved Go attempt changes its fallback review and leaves other card evidence intact', () => {
  const { progress, reload, setNow, plan } = fixture();
  progress.setSprintDay(1);
  const existing = { id: 'old-go-log', title, outcome: 'hinted', minutes: 25, explained: false, at: start };
  progress.importData(backup({ attempts: [existing] }));
  const otherAttempt = progress.logAttempt(other, solo);
  const otherReview = progress.rate(other, 'solid');

  // A stale tab can see the former attempt after a second tab has logged another.
  const stale = reload();
  setNow(start + hour);
  const later = progress.logAttempt(title, solo);
  assert.equal(stale.latestLog(title, 'attempt').id, existing.id);
  assert.equal(stale.undoLog(title, 'attempt', existing.id), false);
  assert.equal(stale.latestLog(title, 'attempt').id, later.id);

  assert.equal(progress.metrics().independent, 2);
  assert.equal(progress.undoLog(title, 'attempt', later.id), true);
  assert.deepEqual(activeIds(progress.attempts), [existing.id, otherAttempt.id]);
  assert.equal(progress.recallSchedules().get(title).due, start + 3 * day);
  assert.equal(progress.metrics().independent, 1);
  assert.equal(progress.undoLog(title, 'attempt', existing.id), true);
  assert.equal(progress.latestLog(title, 'attempt'), null);
  assert.equal(progress.recallSchedules().has(title), false);
  assert.equal(progress.latestLog(other, 'recall').id, otherReview.eventId);
  assert.equal(plan(progress).covered, 1);
});

test('A synced undo and its chained checkpoints resist stale cloud or backup replay', () => {
  const source = fixture();
  const mirror = fixture();
  const first = source.progress.rate(title, 'hard');
  source.setNow(start + day);
  const second = source.progress.rate(title, 'again');
  const attempt = source.progress.logAttempt(title, solo);
  const stale = source.progress.exportData();
  mirror.progress.reconcileCloudData(stale);

  assert.equal(source.progress.undoLog(title, 'recall', second.eventId), true);
  assert.equal(source.progress.undoLog(title, 'attempt', attempt.id), true);
  mirror.progress.reconcileCloudData(source.progress.exportData());
  assert.equal(mirror.progress.latestLog(title, 'recall').id, first.eventId);
  assert.equal(mirror.progress.recallSchedules().get(title).due, first.due);
  assert.equal(mirror.progress.latestLog(title, 'attempt'), null);
  assert.equal(mirror.progress.undoLog(title, 'recall', first.eventId), true);
  source.progress.reconcileCloudData(mirror.progress.exportData());

  const reopened = mirror.reload();
  const written = mirror.writes();
  for (const progress of [reopened, mirror.progress]) {
    const { changes, snapshot } = progress.reconcileCloudData(stale);
    assert.ok(Object.values(changes).every(change => change === 0));
    assert.equal(snapshot.version, 4);
    assert.equal(snapshot.revertedLogs.length, 3);
    assert.equal(progress.latestLog(title, 'recall'), null);
  }
  assert.equal(mirror.writes(), written);
  assert.equal(source.progress.latestLog(title, 'recall'), null);

  const restoredFromBackup = fixture().progress;
  restoredFromBackup.importData(reopened.exportData());
  restoredFromBackup.importData(stale);
  assert.equal(restoredFromBackup.latestLog(title, 'recall'), null);
  assert.equal(restoredFromBackup.latestLog(title, 'attempt'), null);
});

test('Undo restores a concurrent surviving recall with its exact due date and stage', () => {
  const left = fixture();
  const right = fixture();
  const first = left.progress.rate(title, 'solid');
  left.setNow(first.due);
  const independent = left.progress.rate(title, 'solid');
  assert.equal(independent.stage, 1);
  assert.equal(independent.due, first.due + 14 * day);

  right.setNow(first.due + hour);
  const later = right.progress.rate(title, 'hard');
  left.progress.reconcileCloudData(right.progress.exportData());
  right.progress.reconcileCloudData(left.progress.exportData());
  assert.equal(left.progress.latestLog(title, 'recall').id, later.eventId);
  assert.equal(right.progress.latestLog(title, 'recall').id, later.eventId);

  const stale = right.progress.exportData();
  const observer = right.reload();
  assert.equal(left.progress.undoLog(title, 'recall', later.eventId), true);
  for (const progress of [left.progress, observer]) {
    progress.reconcileCloudData(left.progress.exportData());
    assert.deepEqual(plain(progress.reviews[title]), plain(independent));
    assert.equal(progress.latestLog(title, 'recall').id, independent.eventId);
    const { changes } = progress.reconcileCloudData(stale);
    assert.ok(Object.values(changes).every(change => change === 0));
  }
  assert.deepEqual(plain(right.reload().reviews[title]), plain(independent));
});

test('An undo marker does not apply to a different revision of the same card at the same time', () => {
  const left = fixture().progress;
  const right = fixture().progress;
  const undone = left.rate(title, 'again');
  const parallel = right.rate(title, 'again');
  assert.equal(left.undoLog(title, 'recall', undone.eventId), true);

  right.reconcileCloudData(left.exportData());
  left.reconcileCloudData(right.exportData());
  assert.equal(right.latestLog(title, 'recall').id, parallel.eventId);
  assert.equal(left.latestLog(title, 'recall').id, parallel.eventId);
  assert.equal(left.undoLog(title, 'recall', undone.eventId), false);
});

test('Existing recall records can be undone with or without a prior event in their history', () => {
  const { progress, reload } = fixture();
  const old = backup({
    reviews: {
      [title]: { rating: 'again', days: 1, due: start + day, updatedAt: start },
      [other]: { rating: 'hard', days: 3, due: start + 3 * day, updatedAt: start }
    },
    recallEvents: [
      { id: 'old-hint', title, rating: 'hard', at: start - day },
      { id: 'old-miss', title, rating: 'again', at: start }
    ]
  });
  progress.importData(old);
  assert.equal(progress.latestLog(title, 'recall').id, 'old-miss');
  assert.equal(progress.undoLog(title, 'recall', 'old-miss'), true);
  assert.equal(progress.latestLog(title, 'recall').id, 'old-hint');
  assert.equal(progress.reviews[title].due, start + 2 * day);

  const reviewOnlyId = progress.latestLog(other, 'recall').id;
  const reopened = reload();
  assert.equal(reopened.latestLog(other, 'recall').id, reviewOnlyId);
  assert.equal(reopened.undoLog(other, 'recall', reviewOnlyId), true);
  assert.equal(reopened.undoLog(title, 'recall', 'old-hint'), true);
  const earlierBackup = backup({
    reviews: {
      [title]: { rating: 'hard', days: 1, due: start + hour, updatedAt: start - day },
      [other]: old.reviews[other]
    },
    recallEvents: [
      old.recallEvents[0],
      { id: 'different-source-hint', title: other, rating: 'hard', at: start }
    ]
  });
  reopened.reconcileCloudData(earlierBackup);
  reopened.reconcileCloudData(old);
  assert.equal(reopened.recallEvents.length, 0);
  assert.equal(reopened.latestLog(title, 'recall'), null);
  assert.equal(reopened.latestLog(other, 'recall'), null);
  assert.equal(reopened.latestLog('constructor', 'recall'), null);
});
