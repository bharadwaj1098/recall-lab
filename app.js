const byId = id => document.getElementById(id);
let cloudSync;
let scopeGeneration = 0;
const progress = new PracticeProgress(problems, concurrencyCards, { onChange: () => cloudSync?.schedule() });
const problemMap = new Map(problems.map(problem => [problem.title, problem]));
const questionNumber = new Map(problems.map((problem, index) => [problem.title, index + 1]));
const concurrencyByTitle = new Map(concurrencyCards.map(card => [card.title, card]));
const leetCodeCounts = new Intl.NumberFormat();
const profileRefreshInterval = 60 * 60 * 1000;
const solveCheckInterval = 5 * 60 * 1000;
const solveReturnInterval = 60 * 1000;
let profileRequest = null;
let profileRefreshAttempt = null;
let solveCheck = null;
let lastStudyReportAt = -Infinity;
let studyCountRequest = 0;
const patternMap = new Map();

for (const problem of problems) {
  if (!patternMap.has(problem.pattern)) patternMap.set(problem.pattern, []);
  patternMap.get(problem.pattern).push(problem);
}

const sessionSize = 12;
const readinessTargets = {
  covered: Math.ceil(patternMap.size * 2 / 3),
  timed: 12,
  repeated: 5
};
const readinessMeasures = [
  { key: 'covered', label: 'Patterns with a solo solve', weight: 45 },
  { key: 'timed', label: 'Distinct timed solves', weight: 35 },
  { key: 'repeated', label: 'Distinct repeat solves', weight: 20 }
];
const starMapTarget = 72;
const attemptLabels = { solo: 'Solved without hints', hinted: 'Solved with help', stuck: 'Couldn’t finish' };
const recallDate = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });
const recallViews = {
  sprint: { group: 'sprint-recall-actions', hint: 'sprint-recall-hint', answer: 'sprint-recall-answer',
    cue: 'sprint-recall-hint-text', solution: 'sprint-recall-answer-text', solid: 'sprint-recall-solid', retry: 'sprint-recall-retry' },
  deck: { group: 'recall-actions', hint: 'card-hint', answer: 'reveal', cue: 'hint-text', solution: 'answer',
    solid: 'recall-independently', retry: 'recall-retry' }
};
const difficultyRank = { Easy: 0, Medium: 1, Hard: 2 };
const sprintTasks = {
  review: { label: 'Day questions', coding: false },
  revisit: { label: 'Question revisit', coding: false },
  anchors: { label: 'Go anchor problems', coding: true },
  drills: { label: 'Extra Go drills', coding: true },
  mock: { label: 'Mixed mock', coding: true }
};
const sprintSessionKey = 'recall-lab-sprint-session';
const mockMinutes = 70;

let session = { mode: 'browse', pattern: '', cards: problems, index: 0 };
let questionGridOpen = true;
let sprintViewDay = progress.sprint?.day ?? 1;
let sprintRecall = null;
let mockClock;
let pendingAttempt = null;
let activePage = null;
let lastRecallClock = Date.now();
let dashboardMetrics;
let deckHistory = new Map();

function isPracticeQueue() {
  return session.mode === 'sprint' || session.mode === 'concurrency' || session.mode === 'today';
}

function isSprintReview() {
  return session.mode === 'sprint' && session.task === 'review';
}

function currentStudyCard() {
  return session.completed?.problem ?? session.cards[session.index];
}

function updateRecallChoice(state) {
  const saved = progress.reviews[state.title];
  const choice = saved?.due > Date.now() ? recallReviewChoice(saved) : state.choice;
  return choice === state.choice ? state : { ...state, choice };
}

function insertRecallTime(due) {
  const time = element('time', recallDate.format(due));
  time.dateTime = new Date(due).toISOString();
  return time;
}

function renderRecallControls(view, state, { coding = false, mock = false } = {}) {
  const hint = byId(view.hint);
  const answer = byId(view.answer);
  const hintOpen = state.aid === 'hint';
  const answerOpen = state.aid === 'answer';
  hint.hidden = answerOpen;
  hint.setAttribute('aria-expanded', String(hintOpen));
  answer.setAttribute('aria-expanded', String(answerOpen));
  hint.querySelector('span').textContent = hintOpen ? 'Hide hint' : 'Show hint';
  answer.querySelector('span').textContent = answerOpen ? 'Hide answer' : 'Reveal answer';
  hint.querySelector('small').hidden = hintOpen || !recallActionChangesGrade(state, 'hint');
  answer.querySelector('small').hidden = answerOpen || !recallActionChangesGrade(state, 'answer');
  byId(view.cue).hidden = !hintOpen;
  byId(view.solution).hidden = !answerOpen;
  byId(view.solid).hidden = coding || !recallActionChangesGrade(state, 'solid');
  byId(view.retry).hidden = coding || !recallActionChangesGrade(state, 'retry');
  byId(view.group).hidden = mock;
}

function renderLogUndoActions(id, title) {
  const group = byId(id);
  let visible = false;
  for (const button of group.querySelectorAll('[data-undo-log]')) {
    const kind = button.dataset.undoLog;
    const log = progress.latestLog(title, kind);
    button.hidden = !log;
    if (!log) continue;
    visible = true;
    button.dataset.undoId = log.id;
    button.dataset.undoTitle = title;
    const outcome = kind === 'recall' ? recallChoices[log.choice].label : attemptLabels[log.outcome];
    button.title = outcome + ' · ' + recallDate.format(log.at);
    button.setAttribute('aria-label', button.textContent.trim() + ' for ' + title);
  }
  group.hidden = !visible;
}

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function quantity(count, noun) {
  return count + ' ' + noun + (count === 1 ? '' : 's');
}

function notice(message, isError = false) {
  const node = byId('notice');
  node.textContent = message;
  node.toggleAttribute('data-error', isError);
  node.hidden = !message;
}

function reviewFeedback(message = '', error = false) {
  const status = byId('review-feedback');
  status.textContent = message;
  status.toggleAttribute('data-error', error);
  status.hidden = !message;
}

function progressBar(tag, label, value, max) {
  const bar = element(tag);
  bar.setAttribute('aria-label', label);
  bar.max = max;
  bar.value = Math.min(value, max);
  return bar;
}

function svgElement(tag, attributes, text) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  if (text !== undefined) node.textContent = text;
  return node;
}

function renderStarMap(groups) {
  const center = { x: 200, y: 136 };
  const radius = 90;
  const showLeetCode = progress.storageScope !== null;
  const axes = groups.map((group, index) => {
    const angle = -Math.PI / 2 + index * 2 * Math.PI / groups.length;
    return {
      ...group,
      percentage: group.total ? group.independent / group.total * 100 : 0,
      historyPercentage: showLeetCode && group.total ? group.historical / group.total * 100 : 0,
      dx: Math.cos(angle),
      dy: Math.sin(angle)
    };
  });
  const point = (axis, percent) => ({
    x: Math.round(center.x + axis.dx * radius * percent / 100),
    y: Math.round(center.y + axis.dy * radius * percent / 100)
  });
  const polygon = (className, value) => svgElement('polygon', {
    class: className,
    points: axes.map(axis => {
      const { x, y } = point(axis, value(axis));
      return x + ',' + y;
    }).join(' ')
  });

  const rings = [20, 40, 60, 80, 100].map(level => polygon('star-grid', () => level));
  const lines = axes.map(axis => {
    const { x, y } = point(axis, 100);
    return svgElement('line', { class: 'star-axis', x1: center.x, y1: center.y, x2: x, y2: y });
  });
  const hasHistory = axes.some(axis => axis.historyPercentage > 0);
  const labels = axes.map(axis => {
    const { x, y } = point(axis, 125);
    const label = svgElement('g', {});
    const value = svgElement('text', { class: 'star-value', x, y: y + 15 }, Math.round(axis.percentage) + '%');
    if (hasHistory) {
      value.append(svgElement('tspan', { class: 'star-history-value' }, ' · ' + Math.round(axis.historyPercentage) + '%'));
    }
    label.append(
      svgElement('title', {}, axis.independent + ' of ' + axis.total + ' questions solved without hints' +
        (hasHistory ? ' · ' + axis.historical + ' solved on LeetCode' : '')),
      svgElement('text', { class: 'star-label', x, y }, axis.name),
      value
    );
    return label;
  });
  const dots = axes.filter(axis => axis.percentage > 0).map(axis => {
    const { x, y } = point(axis, axis.percentage);
    return svgElement('circle', { class: 'star-point', cx: x, cy: y, r: 4 });
  });
  const historyDots = axes.filter(axis => axis.historyPercentage > 0).map(axis => {
    const { x, y } = point(axis, axis.historyPercentage);
    return svgElement('circle', { class: 'star-history-point', cx: x, cy: y, r: 4 });
  });

  byId('star-map-plot').replaceChildren(
    ...rings,
    ...lines,
    polygon('star-target', () => starMapTarget),
    ...(hasHistory ? [polygon('star-history', axis => axis.historyPercentage)] : []),
    polygon('star-current', axis => axis.percentage),
    svgElement('circle', { class: 'star-point', cx: center.x, cy: center.y, r: 3 }),
    ...historyDots,
    ...dots,
    ...labels
  );
  byId('star-history-key').hidden = !hasHistory;
  byId('star-target').textContent = starMapTarget + '% practice benchmark';
  byId('star-map-description').textContent = axes.map(axis =>
    axis.name + ', ' + axis.independent + ' of ' + axis.total + ' questions solved without hints.' +
    (hasHistory ? ' ' + axis.historical + ' solved on LeetCode.' : '')
  ).join(' ') + ' The dashed line marks the ' + starMapTarget + ' percent practice benchmark.';
}

function problemAction(problem, label, description, ariaLabel) {
  const row = element('div', undefined, 'recommendation');
  const info = element('div');
  const button = element('button', label, 'button secondary');
  button.type = 'button';
  button.dataset.problem = problem.title;
  button.setAttribute('aria-label', ariaLabel + ' ' + problem.title);
  info.append(element('strong', problem.title), element('span', description));
  row.append(info, button);
  return row;
}

function renderRevisits() {
  const reviewAge = 30 * 86_400_000;
  const old = [...deckHistory].flatMap(([title, entry]) => {
    const solvedAt = Date.parse(entry.solvedAt);
    const reviewedAt = Math.max(Date.parse(entry.reviewedAt) || 0, progress.reviews[title]?.updatedAt ?? 0);
    if (!Number.isFinite(solvedAt) || Date.now() - solvedAt < reviewAge || reviewedAt >= solvedAt) return [];
    return [{ title, solvedAt }];
  }).sort((a, b) => a.solvedAt - b.solvedAt);
  byId('revisit-panel').hidden = old.length === 0;
  byId('revisit-list').replaceChildren(...old.slice(0, 6).map(({ title, solvedAt }) => {
    const problem = problemMap.get(title);
    const age = Math.floor((Date.now() - solvedAt) / 86_400_000);
    return problemAction(problem, 'Review', problem.pattern + ' · Solved ' + quantity(age, 'day') + ' ago', 'Review');
  }));
}

function renderTodayPractice() {
  const now = Date.now();
  const { dueCount, reviews, drill, nextDue, completedReviews, completedDrill } = buildDailyPractice(progress, now);
  const reviewDetail = !dueCount ? 'No NeetCode reviews are due.'
    : !reviews.length ? quantity(dueCount, 'review') + ' can roll over to tomorrow.'
      : reviews.length < dueCount ? reviews.length + ' of ' + dueCount + ' due in today’s queue.'
      : quantity(dueCount, 'review') + ' due.';
  byId('today-review-detail').textContent = reviewDetail;
  const list = byId('today-review-list');
  list.hidden = !reviews.length;
  list.replaceChildren(...reviews.map(({ problem, reason }) => {
    const item = element('li');
    item.append(element('strong', problem.title), element('p', reason, 'muted'));
    return item;
  }));
  const drillTitle = byId('today-go-title');
  drillTitle.hidden = !drill;
  drillTitle.textContent = drill?.problem.title ?? '';
  byId('today-go-reason').textContent = drill?.reason ?? (completedDrill ? 'Go attempt logged today.'
    : dueCount > reviews.length ? 'Go practice is paused while reviews are backed up.' : 'No Go problem queued.');
  byId('today-queue').textContent = reviews.length ? 'Start with recall. Try to explain your approach before you reveal the answer.'
    : drill ? 'Try one problem in Go, then log how it went.'
      : completedReviews || completedDrill ? 'You’ve finished today’s practice.' : 'You’re caught up for now.';

  const start = byId('today-start');
  start.hidden = !reviews.length && !drill;
  start.textContent = reviews.length ? 'Review ' + quantity(reviews.length, 'card') : 'Start Go practice';
  byId('today-extra-reviews').hidden = !!reviews.length || !dueCount;

  const schedules = progress.recallSchedules();
  const concurrencyDue = concurrencyCards.map(({ title }) => schedules.get(title)?.due).filter(Number.isFinite);
  const concurrencyCount = concurrencyDue.filter(due => due <= now).length;
  const concurrencyLink = byId('today-concurrency-due');
  concurrencyLink.hidden = !concurrencyCount;
  concurrencyLink.textContent = quantity(concurrencyCount, 'concurrency review') + ' due ↗';
  const upcoming = Math.min(nextDue ?? Infinity, ...concurrencyDue.filter(due => due > now));
  const next = byId('today-next-recall');
  next.hidden = !Number.isFinite(upcoming);
  if (!next.hidden) next.replaceChildren('Next scheduled recall ', insertRecallTime(upcoming));
}

function renderStarDrills(metrics) {
  const { recallGaps, codingGaps } = sprintEvidence(progress, Date.now());
  const recent = [
    ...recallGaps.map(gap => ({ ...gap, reason: 'Recall was difficult on ' + gap.problem.title + '.' })),
    ...codingGaps.map(gap => ({ ...gap, reason: 'Needed practice coding ' + gap.problem.title + '.' }))
  ].sort((a, b) => b.weight - a.weight || b.at - a.at);
  const solo = new Set(progress.attempts.filter(attempt => attempt.outcome === 'solo').map(attempt => attempt.title));
  const suggestions = metrics.patterns.filter(pattern => pattern.independent < pattern.total)
    .map(pattern => {
      const problem = patternMap.get(pattern.name).filter(card => !solo.has(card.title))
        .sort((a, b) => Number(deckHistory.has(a.title)) - Number(deckHistory.has(b.title)) ||
          difficultyRank[a.difficulty] - difficultyRank[b.difficulty])[0];
      return {
        pattern: pattern.name,
        problem,
        coverage: pattern.independent / pattern.total,
        reason: pattern.independent + ' of ' + pattern.total + ' solved independently.'
      };
    })
    .sort((a, b) => a.coverage - b.coverage ||
      difficultyRank[a.problem.difficulty] - difficultyRank[b.problem.difficulty]);
  const selected = new Map();
  for (const suggestion of [...recent, ...suggestions]) {
    if (!selected.has(suggestion.pattern)) selected.set(suggestion.pattern, suggestion);
    if (selected.size === 3) break;
  }
  byId('star-drills').hidden = !selected.size;
  byId('star-drill-list').replaceChildren(...[...selected.values()].map(({ pattern, problem, reason }) => {
    const row = element('div', undefined, 'star-drill');
    const label = element('div');
    label.append(element('strong', pattern), element('p', reason));
    const button = element('button', 'Drill', 'button secondary');
    button.type = 'button';
    button.dataset.drillPattern = pattern;
    button.dataset.startProblem = problem.title;
    button.setAttribute('aria-label', 'Drill ' + pattern);
    row.append(label, button);
    return row;
  }));
}

function updateDashboard() {
  dashboardMetrics = progress.metrics();
  const solveHistory = progress.storageScope === null ? [] : progress.solveHistory;
  deckHistory = new Map(solveHistory.filter(entry => problemMap.has(entry.title)).map(entry => [entry.title, entry]));
  const metrics = dashboardMetrics;
  const score = Math.round(readinessMeasures.reduce((sum, measure) =>
    sum + Math.min(metrics[measure.key] / readinessTargets[measure.key], 1) * measure.weight, 0));

  renderTodayPractice();
  byId('score').textContent = score;
  byId('score-ring').style.setProperty('--score', score + '%');
  byId('score-title').textContent = metrics.attempts === 0 ? 'Establish your baseline'
    : score === 100 ? 'Practice targets met' : 'Building interview readiness';
  byId('score-detail').textContent = metrics.attempts === 0
    ? 'Log a Go attempt after working through a problem on LeetCode.'
    : quantity(metrics.independent, 'solo solve') + ' · ' + quantity(metrics.reviewed, 'card') + ' reviewed';
  renderStarMap(metrics.starMap);
  renderStarDrills(metrics);
  renderRevisits();
  const historyCount = byId('history-count');
  historyCount.textContent = quantity(solveHistory.length, 'tracked LeetCode solve') + ' · ' +
    deckHistory.size + ' NeetCode 150 ' + (deckHistory.size === 1 ? 'match' : 'matches');
  historyCount.hidden = solveHistory.length === 0;
  renderSolveCheck();

  byId('readiness-gates').replaceChildren(...readinessMeasures.map(({ key, label }) => {
    const target = readinessTargets[key];
    const row = element('div');
    const heading = element('div', undefined, 'gate-text');
    heading.append(element('strong', label), element('span', metrics[key] + ' / ' + target));
    row.append(heading, progressBar('meter', label, metrics[key], target));
    return row;
  }));
}

function problemLink(problem) {
  const link = element('a', 'LeetCode ↗', 'text-link');
  link.href = problem.url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.setAttribute('aria-label', problem.title + ' on LeetCode (opens in new tab)');
  return link;
}

const libraryAttemptStatuses = {
  solo: { rank: 3, label: 'Solo Go solve logged', solveState: 'logged' },
  hinted: { rank: 2, label: 'Solved in Go with help', solveState: 'logged' },
  stuck: { rank: 1, label: 'Couldn’t finish in Go', solveState: 'unsolved' }
};

const librarySortLabels = {
  name: { label: 'Pattern', ascending: 'A to Z', descending: 'Z to A' },
  total: { label: 'Questions', ascending: 'fewest first', descending: 'most first' }
};
const librarySortButtons = document.querySelectorAll('[data-library-sort]');
let librarySort = { key: 'name', direction: 1 };

function renderLibrary() {
  const { key, direction } = librarySort;
  for (const button of librarySortButtons) {
    const column = button.dataset.librarySort;
    const { label, ascending, descending } = librarySortLabels[column];
    const active = column === key;
    const nextOrder = active && direction === 1 ? descending : ascending;
    const currentOrder = direction === 1 ? ascending : descending;
    button.toggleAttribute('data-active', active);
    button.querySelector('span').textContent = active ? (direction === 1 ? '↑' : '↓') : '↕';
    button.setAttribute('aria-label', active
      ? label + ', sorted ' + currentOrder + '. Sort ' + nextOrder
      : label + ', sort ' + nextOrder);
  }

  const patterns = [...dashboardMetrics.patterns].sort((a, b) => {
    const nameOrder = a.name.localeCompare(b.name);
    return key === 'total' ? direction * (a.total - b.total) || nameOrder : direction * nameOrder;
  });
  const list = byId('pattern-list');
  const expanded = new Set([...list.querySelectorAll('details[open]')].map(row => row.dataset.pattern));
  const bestAttempts = new Map();
  for (const { title, outcome } of progress.attempts) {
    const status = libraryAttemptStatuses[outcome];
    if (status.rank > (bestAttempts.get(title)?.rank ?? 0)) bestAttempts.set(title, status);
  }
  const showSolveColors = progress.storageScope !== null;
  const schedules = progress.recallSchedules();
  const now = Date.now();
  const rows = [];
  let totalQuestions = 0;

  for (const pattern of patterns) {
    const cards = patternMap.get(pattern.name);
    totalQuestions += pattern.total;

    const row = element('details', undefined, 'pattern');
    row.dataset.pattern = pattern.name;
    row.open = expanded.has(pattern.name);
    const summary = element('summary');
    const solved = element('div', undefined, 'pattern-solved');
    solved.append(element('span', pattern.independent + ' / ' + pattern.total + ' solo solves'),
      progressBar('progress', pattern.name + ' solo solves', pattern.independent, pattern.total));
    summary.append(element('strong', pattern.name), element('span', quantity(pattern.total, 'question'), 'pattern-count'), solved);

    const detail = element('div', undefined, 'pattern-detail');
    const review = element('button', 'Study this pattern', 'button secondary');
    review.type = 'button';
    review.dataset.studyPattern = pattern.name;
    detail.append(element('p', patternClues[pattern.name], 'muted'), review);
    for (const problem of cards) {
      const problemRow = element('div', undefined, 'problem-row');
      const info = element('div');
      const attempt = bestAttempts.get(problem.title);
      const leetCodeOnly = showSolveColors && attempt?.solveState !== 'logged' && deckHistory.has(problem.title);
      const label = leetCodeOnly ? 'Solved on LeetCode · no Go solve logged' : attempt?.label ?? 'No solve logged';
      const status = element('span', label, 'problem-solve-status');
      if (showSolveColors) status.dataset.solveState = leetCodeOnly ? 'unlogged' : attempt?.solveState ?? 'unsolved';
      const meta = element('div', undefined, 'problem-meta');
      meta.append(element('span', problem.difficulty), status);
      const schedule = schedules.get(problem.title);
      if (schedule) {
        const due = schedule.due <= now;
        const recall = element('span', due ? 'Recall due now' : 'Next recall ', 'problem-recall-status');
        if (!due) recall.append(insertRecallTime(schedule.due));
        meta.append(recall);
      }
      info.append(element('strong', problem.title), meta);
      const actions = element('div', undefined, 'problem-actions');
      const card = element('button', 'Flashcard', 'button secondary');
      card.type = 'button';
      card.dataset.problem = problem.title;
      card.setAttribute('aria-label', 'Review ' + problem.title);
      actions.append(problemLink(problem), card);
      problemRow.append(info, actions);
      detail.append(problemRow);
    }
    row.append(summary, detail);
    rows.push(row);
  }
  byId('library-count').textContent = quantity(rows.length, 'pattern') + ' · ' + quantity(totalQuestions, 'question');
  list.replaceChildren(...rows);
}

const deckSolveLabels = {
  logged: 'Go solve logged',
  unlogged: 'Solved on LeetCode, no Go solve logged',
  unsolved: 'No solve recorded'
};
const boardSolveLabels = {
  logged: 'Logged in Recall Lab',
  unlogged: 'LeetCode only',
  unsolved: 'Needs recall',
  untouched: 'Untouched'
};

function renderQuestionTiles(container, questions, action, { currentTitle, uncovered, board = false } = {}) {
  const showProgress = progress.storageScope !== null;
  const labels = board ? boardSolveLabels : deckSolveLabels;
  const schedules = showProgress ? progress.recallSchedules() : new Map();
  const now = Date.now();
  const logged = new Set();
  const attemptCounts = new Map();
  const external = new Set();
  if (showProgress) {
    for (const { title, outcome } of progress.attempts) {
      if (outcome !== 'stuck') logged.add(title);
      attemptCounts.set(title, (attemptCounts.get(title) ?? 0) + 1);
    }
    for (const { title } of progress.solveHistory) external.add(title);
  }

  const groups = new Map();
  for (const problem of questions) {
    const group = board ? problem.pattern : '';
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group).push(problem);
  }
  const sections = [];
  for (const [group, cards] of groups) {
    const tiles = element('div', undefined, 'question-tiles');
    for (const problem of cards) {
      const attempts = attemptCounts.get(problem.title);
      const schedule = schedules.get(problem.title);
      const covered = uncovered && !uncovered.has(problem.title);
      const state = board && recallNeedsAttention(schedule, now) ? 'unsolved'
        : logged.has(problem.title) || (board && schedule?.choice === 'solid') ? 'logged'
        : external.has(problem.title) ? 'unlogged'
          : board && !attempts && !schedule && !covered ? 'untouched' : 'unsolved';
      const recall = schedule && (schedule.due <= now ? 'Recall due now' : 'Recall ' + recallDate.format(schedule.due));
      const status = showProgress ? [labels[state], recall, attempts && quantity(attempts, 'Go attempt'), covered && 'Covered for this day'] : [];
      const button = questionTile(problem, action, [problem.title, ...status.filter(Boolean)].join(' · '));
      if (showProgress) {
        button.dataset.solveState = state;
        if (covered) button.setAttribute('data-covered', '');
      }
      if (board) {
        button.textContent = String(questions.indexOf(problem) + 1).padStart(2, '0');
        button.setAttribute('aria-pressed', 'false');
        button.setAttribute('aria-controls', 'sprint-question-detail');
      } else if (showProgress && problem.title === currentTitle) button.setAttribute('aria-current', 'true');
      tiles.append(button);
    }
    if (board) {
      const row = element('section', undefined, 'question-group');
      row.append(element('h4', group + ' · ' + quantity(cards.length, 'question')), tiles);
      sections.push(row);
    } else sections.push(tiles);
  }

  if (showProgress) {
    const legend = element('ul', undefined, 'question-grid-legend');
    legend.setAttribute('aria-label', 'Question colors');
    for (const [state, label] of Object.entries(labels)) {
      const item = element('li');
      const swatch = element('span', undefined, 'question-swatch');
      swatch.dataset.solveState = state;
      swatch.setAttribute('aria-hidden', 'true');
      item.append(swatch, label);
      legend.append(item);
    }
    if (board) sections.push(legend);
    else sections.unshift(legend);
  } else if (cloudStore.configured) sections.unshift(element('p', 'Sign in to see solve status.', 'question-grid-note'));
  container.replaceChildren(...sections);
}

function questionTile(problem, action, title = problem.title) {
  const button = element('button', questionNumber.get(problem.title), 'question-tile');
  button.type = 'button';
  button.dataset[action] = problem.title;
  button.title = title;
  button.setAttribute('aria-label', title);
  return button;
}

function renderQuestionBrowser() {
  const pattern = byId('review-pattern').value;
  const questions = patternMap.get(pattern) ?? problems;
  byId('question-browser-count').textContent = quantity(questions.length, 'question');
  const current = session.mode === 'browse' ? session.cards[session.index]?.title : undefined;
  renderQuestionTiles(byId('question-browser-grid'), questions, 'deckQuestion', { currentTitle: current });
}

function sprintAnchorRows(day) {
  const start = progress.sprint?.startedAt ?? Infinity;
  const attempts = new Map();
  for (const attempt of progress.attempts) {
    if (attempt.at >= start && attempt.at >= (attempts.get(attempt.title)?.at ?? 0)) {
      attempts.set(attempt.title, attempt);
    }
  }
  return day.anchors.map(problem => ({ problem, attempt: attempts.get(problem.title) }));
}

function sprintProblemRow(title, detail) {
  const item = element('li');
  item.append(element('strong', title), element('p', detail, 'muted'));
  return item;
}

function practiceSessionKey() {
  return progress.storageScope === null ? sprintSessionKey
    : sprintSessionKey + ':' + encodeURIComponent(progress.storageScope);
}

function rememberPracticeSession() {
  try {
    if (!isPracticeQueue()) {
      sessionStorage.removeItem(practiceSessionKey());
      return;
    }
    sessionStorage.setItem(practiceSessionKey(), JSON.stringify({
      mode: session.mode,
      task: session.task,
      day: session.day,
      date: session.date,
      titles: session.cards.map(problem => problem.title),
      reasons: [...session.reasons],
      index: session.index,
      completed: session.completed ? { title: session.completed.problem.title } : null,
      deadline: session.deadline
    }));
  } catch {
    // The plan and rated cards are saved separately from this tab's queue.
  }
}

function restorePracticeSession() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(practiceSessionKey()));
    if (!saved || !Array.isArray(saved.titles) || !Array.isArray(saved.reasons)) return;
    const mode = saved.mode ?? 'sprint';
    const task = mode === 'sprint' && saved.task === 'coverage' ? 'review' : saved.task;
    if (mode === 'sprint' && (!progress.sprint || !Object.hasOwn(sprintTasks, task) || !sprintDays[saved.day - 1])) return;
    if (mode === 'concurrency' && !['review', 'drills'].includes(saved.task)) return;
    if (mode === 'today' && (!['review', 'drills'].includes(task) || saved.date !== new Date().toDateString())) return;
    if (!['sprint', 'concurrency', 'today'].includes(mode)) return;
    const catalog = mode === 'concurrency' ? concurrencyByTitle : problemMap;
    const cards = saved.titles.map(title => catalog.get(title)).filter(Boolean);
    const completed = catalog.get(saved.completed?.title);
    session = {
      mode,
      task,
      day: saved.day,
      date: saved.date,
      cards,
      reasons: new Map(saved.reasons),
      index: Number.isInteger(saved.index) && saved.index >= 0 && saved.index < cards.length ? saved.index : 0,
      completed: completed ? { problem: completed } : null,
      deadline: Number.isFinite(saved.deadline) ? saved.deadline : null
    };
    refreshReviewSession();
  } catch {
    // A malformed queue does not block the saved plan from loading.
  }
}

function isMockOpen() {
  return session.task === 'mock' && session.cards.length > 0;
}

function renderMockClock() {
  window.clearInterval(mockClock);
  const clock = byId('sprint-mock-clock');
  clock.hidden = !isMockOpen() || !session.deadline;
  if (clock.hidden) return;
  function tick() {
    const seconds = Math.ceil(Math.max(0, session.deadline - Date.now()) / 1000);
    clock.textContent = seconds ? Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0') : 'Time’s up';
    if (!seconds) window.clearInterval(mockClock);
  }
  mockClock = window.setInterval(tick, 1000);
  tick();
}

function replaceReviewQueue(entries) {
  const current = session.cards[session.index];
  const cards = entries.map(({ problem }) => problem);
  const changed = cards.length !== session.cards.length || cards.some((card, index) => card !== session.cards[index]);
  session.cards = cards;
  session.reasons = new Map(entries.map(({ problem, reason }) => [problem.title, reason]));
  session.index = Math.max(0, cards.indexOf(current));
  return changed;
}

function inspectSprintQuestion(button, reviewQueue, restart = false) {
  const problem = problemMap.get(button?.dataset.dayQuestion);
  if (!problem) return;
  const saved = progress.reviews[problem.title];
  if (sprintRecall?.title !== problem.title || (restart && saved?.due <= Date.now())) {
    sprintRecall = startRecall(problem.title, saved);
    const card = flashcardDetails[problem.slug];
    byId('sprint-question-prompt').textContent = card.prompt;
    byId('sprint-recall-hint-text').textContent = card.cue;
    byId('sprint-recall-clue').textContent = card.cue;
    byId('sprint-recall-walkthrough').textContent = card.walkthrough;
    byId('sprint-recall-idea').textContent = card.idea;
    byId('sprint-recall-go').textContent = card.go;
    byId('sprint-recall-go-details').open = false;
  }
  for (const tile of byId('sprint-question-grid').querySelectorAll('[data-day-question]')) {
    tile.setAttribute('aria-pressed', String(tile === button));
  }
  const status = byId('sprint-question-status');
  const state = button.dataset.solveState;
  status.textContent = boardSolveLabels[state] ?? '';
  status.hidden = !state;
  if (state) status.dataset.solveState = state;
  else delete status.dataset.solveState;
  byId('sprint-question-number').textContent = 'Question ' + button.textContent;
  byId('sprint-question-title').textContent = problem.title;
  byId('sprint-question-meta').textContent = problem.pattern + ' · ' + problem.difficulty;
  const leetcode = byId('sprint-question-leetcode');
  leetcode.href = problem.url;
  leetcode.setAttribute('aria-label', problem.title + ' on LeetCode (opens in new tab)');
  renderSprintRecall(reviewQueue);
}

function selectSprintQuestion(title, reviewQueue) {
  const button = [...byId('sprint-question-grid').querySelectorAll('[data-day-question]')]
    .find(tile => tile.dataset.dayQuestion === title);
  inspectSprintQuestion(button, reviewQueue, true);
  focusSprintRecall();
}

function sprintRecallFeedback(message = '', error = false) {
  const feedback = byId('sprint-recall-feedback');
  if (feedback.textContent !== message) feedback.textContent = message;
  feedback.toggleAttribute('data-error', error);
  feedback.hidden = !message;
}

function renderSprintRecall(reviewQueue) {
  const { title } = sprintRecall;
  sprintRecall = updateRecallChoice(sprintRecall);
  renderRecallControls(recallViews.sprint, sprintRecall);
  renderLogUndoActions('sprint-undo-actions', title);
  byId('sprint-recall-next').hidden = !reviewQueue.length || reviewQueue.some(({ problem }) => problem.title === title);

  const review = progress.recallSchedules().get(title);
  if (!review) {
    sprintRecallFeedback();
    return;
  }
  const label = review.source === 'attempt' ? 'Scheduled from Go attempt' : recallChoices[review.choice].label;
  const schedule = review.due <= Date.now() ? 'Due now' : 'Next review ' + recallDate.format(review.due);
  sprintRecallFeedback(label + ' · ' + schedule);
}

function useSprintRecall(action) {
  if (!sprintRecall) return;
  const current = updateRecallChoice(sprintRecall);
  const next = transitionRecall(current, action);
  if (next === current) return;
  recordStudyActivity();
  if (next.choice === current.choice) {
    sprintRecall = next;
    renderSprintRecall(buildSprintDay(sprintViewDay, progress).review);
    return;
  }
  try {
    const review = progress.rate(next.title, next.choice, { day: sprintViewDay });
    sprintRecall = { ...next, choice: review.choice };
  } catch (error) {
    sprintRecallFeedback(error.message, true);
    return;
  }
  renderSprint();
  if (action === 'solid' || action === 'retry') {
    const advance = byId('sprint-recall-next');
    (advance.hidden ? byId('sprint-question-title') : advance).focus({ preventScroll: true });
  }
}

function focusSprintRecall() {
  byId('sprint-question-title').focus({ preventScroll: true });
  byId('sprint-question-detail').scrollIntoView({ block: 'nearest' });
  recordStudyActivity();
}

function reviewSprintQuestions(next = false) {
  const { review, due } = buildSprintDay(sprintViewDay, progress);
  const selected = !next && (due.length ? due : review).find(({ problem }) => problem.title === sprintRecall?.title);
  const entry = selected || review[0];
  if (!entry) return;
  selectSprintQuestion(entry.problem.title, review);
}

function renderSprintSchedule(due, scheduled) {
  const groups = [due.length && quantity(due.length, 'due review'), scheduled.length && scheduled.length + ' scheduled'];
  byId('sprint-schedule').hidden = !due.length && !scheduled.length;
  byId('sprint-schedule-count').textContent = groups.filter(Boolean).join(' · ');
  const entries = [...due, ...scheduled];
  byId('sprint-schedule-list').replaceChildren(...entries.map(({ problem, schedule }, index) => {
    const item = element('li');
    const button = element('button', problem.title, 'button secondary');
    button.type = 'button';
    button.dataset.sprintScheduledQuestion = problem.title;
    const status = element('span', undefined, 'muted');
    status.append(index < due.length ? 'Due now' : insertRecallTime(schedule.due));
    item.append(button, status);
    return item;
  }));
}

function renderSprint() {
  const model = buildSprintDay(sprintViewDay, progress);
  const { day, totalCovered, covered, remaining, due, scheduled, review, drills, mock, focus } = model;
  const anchors = sprintAnchorRows(day);
  const anchorAttempts = anchors.filter(row => row.attempt).length;
  const finalDay = day.number === sprintDays.length;
  const mockInProgress = isMockOpen();
  const activeCount = isSprintReview() ? review.length : session.cards.length;
  const currentTask = session.mode === 'sprint' && session.day === day.number && activeCount
    ? session.task : null;
  const tasks = [
    { key: 'review', pending: review.length, start: due.length ? 'Review due questions' : 'Review remaining questions', resume: 'Resume day review' },
    { key: 'anchors', pending: anchors.length - anchorAttempts, start: 'Code anchor problems', resume: 'Resume Go anchors' },
    { key: 'mock', pending: finalDay && (mockInProgress || mock.length === 2), start: 'Start timed mock', resume: 'Resume timed mock' },
    { key: 'drills', pending: false, resume: 'Resume Go drills' }
  ];
  const active = tasks.find(task => task.key === currentTask);
  const nextTask = due.length ? tasks[0] : active ?? tasks.find(task => task.pending);

  byId('sprint-total').textContent = totalCovered + ' / ' + problems.length + ' covered';
  byId('sprint-total-bar').max = problems.length;
  byId('sprint-total-bar').value = totalCovered;
  byId('sprint-day-number').textContent = 'Day ' + day.number + ' of ' + sprintDays.length;
  byId('sprint-day-title').textContent = day.title;
  byId('sprint-day-count').textContent = covered + ' of ' + day.cards.length + ' covered';
  byId('sprint-day-bar').max = day.cards.length;
  byId('sprint-day-bar').value = covered;
  byId('sprint-focus').textContent = focus;
  byId('sprint-coverage-note').hidden = progress.storageScope === null;
  const questionGrid = byId('sprint-question-grid');
  const selected = day.cards.find(problem => problem.title === sprintRecall?.title) ?? review[0]?.problem ?? day.cards[0];
  renderQuestionTiles(questionGrid, day.cards, 'dayQuestion', {
    board: true,
    uncovered: new Set(remaining.map(problem => problem.title))
  });
  inspectSprintQuestion([...questionGrid.querySelectorAll('[data-day-question]')]
    .find(button => button.dataset.dayQuestion === selected?.title), review);
  renderSprintSchedule(due, scheduled);
  byId('sprint-anchor-count').textContent = anchorAttempts + ' of ' + anchors.length + ' attempted';
  byId('sprint-drill-count').textContent = quantity(drills.length, 'problem');
  byId('sprint-mock').hidden = !finalDay;
  byId('sprint-mock-count').textContent = mockInProgress ? 'Mock in progress'
    : mock.length === 2 ? 'Two Medium problems ready' : 'Fewer than two unattempted Medium problems remain';
  byId('sprint-anchors').replaceChildren(...anchors.map(({ problem, attempt }) =>
    sprintProblemRow(problem.title, problem.difficulty + (attempt ? ' · ' + attemptLabels[attempt.outcome] : ''))));
  byId('sprint-drills').replaceChildren(...drills.map(({ problem, reason }) => sprintProblemRow(problem.title, reason)));

  const primary = byId('start-sprint');
  primary.hidden = !nextTask && finalDay;
  if (nextTask) {
    primary.dataset.sprintRun = nextTask.key;
    primary.textContent = active?.key === nextTask.key ? nextTask.resume : nextTask.start;
  } else {
    delete primary.dataset.sprintRun;
    primary.textContent = 'Go to Day ' + (day.number + 1) + ' →';
  }

  const counts = {
    review: review.length,
    anchors: anchors.length,
    drills: drills.length,
    mock: mockInProgress || mock.length === 2 ? 1 : 0
  };
  for (const button of document.querySelectorAll('#sprint button[data-sprint-run]:not(#start-sprint)')) {
    const task = button.dataset.sprintRun;
    button.hidden = task === nextTask?.key || counts[task] === 0;
  }

  byId('sprint-days').replaceChildren(...sprintDays.map(item => {
    const button = element('button', 'Day ' + item.number, 'button secondary sprint-day');
    button.type = 'button';
    button.dataset.sprintDay = item.number;
    button.setAttribute('aria-pressed', String(item.number === day.number));
    return button;
  }));
}

function selectSprintDay(day, start = false) {
  if (!sprintDays[day - 1]) return false;
  try {
    if (start || progress.sprint) progress.setSprintDay(day);
    sprintViewDay = day;
    return true;
  } catch (error) {
    notice(error.message, true);
    return false;
  }
}

function openSprintSession(task) {
  if (task === 'review') {
    reviewSprintQuestions();
    return;
  }
  if (session.mode === 'sprint' && session.day === sprintViewDay && session.task === task) {
    if (session.cards.length) {
      showReview();
      return;
    }
  }
  if (!progress.sprint && !selectSprintDay(sprintViewDay, true)) return;
  const model = buildSprintDay(sprintViewDay, progress);
  const anchors = sprintAnchorRows(model.day);
  const unfinished = anchors.filter(row => !row.attempt);
  const entries = {
    anchors: (unfinished.length ? unfinished : anchors).map(({ problem }) => ({ problem })),
    drills: model.drills,
    mock: model.mock.map(problem => ({ problem }))
  }[task];
  if (!entries.length) {
    renderSprint();
    return;
  }
  openPracticeSession('sprint', task, entries, model.day.number);
}

function openPracticeSession(mode, task, entries, day = null) {
  if (!entries.length) return;
  questionGridOpen = false;
  session = {
    mode,
    task,
    day,
    date: mode === 'today' ? new Date().toDateString() : undefined,
    cards: entries.map(entry => entry.problem),
    reasons: new Map(entries.map(({ problem, reason }) => [problem.title, reason])),
    index: 0,
    deadline: task === 'mock' ? Date.now() + mockMinutes * 60_000 : null
  };
  byId('review-pattern').value = '';
  renderCard();
  showReview();
}

function renderConcurrency() {
  const model = progress.extraPractice();
  byId('concurrency-card-count').textContent = concurrencyCards.length;
  byId('concurrency-reviewed').textContent = model.reviewed;
  byId('concurrency-solved').textContent = model.solved;
  byId('concurrency-review').disabled = !model.review.length;
  byId('concurrency-drill').disabled = !model.drills.length;
  byId('concurrency-queue-count').textContent = model.review.length
    ? quantity(model.review.length, 'card') + ' in this set' +
      (model.due > model.review.length ? ' · ' + quantity(model.due, 'card') + ' ready' : '')
    : 'All caught up';
  byId('concurrency-drill-count').textContent = quantity(model.drills.length, 'problem') + ' in this set';

  const groups = [...new Set(concurrencyCards.map(card => card.pattern))];
  const topics = groups.map(pattern => {
    const topic = element('section', undefined, 'concurrency-topic');
    topic.append(element('h3', pattern));
    for (const card of concurrencyCards.filter(item => item.pattern === pattern)) {
      const state = model.states.get(card.title);
      const detail = state.latestAttempt ? attemptLabels[state.latestAttempt.outcome]
        : state.reviewed ? 'Recall reviewed' : 'New exercise';
      const row = element('div', undefined, 'recommendation');
      const info = element('div');
      info.append(element('strong', card.title), element('span', card.difficulty + ' · ' + detail));
      const open = element('button', 'Practice', 'button secondary');
      open.type = 'button';
      open.dataset.concurrencyProblem = card.title;
      open.setAttribute('aria-label', 'Practice ' + card.title);
      row.append(info, open);
      topic.append(row);
    }
    return topic;
  });
  byId('concurrency-exercises').replaceChildren(...topics);
}

function setPage() {
  const route = location.hash.slice(1);
  const page = ['overview', 'sprint', 'concurrency', 'patterns', 'review'].includes(route) ? route : 'overview';
  const changed = page !== activePage;
  for (const node of document.querySelectorAll('.page')) node.hidden = node.id !== page;
  for (const link of document.querySelectorAll('[data-page]')) {
    if (link.dataset.page === page) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  if (page === 'overview') updateDashboard();
  if (page === 'sprint') {
    if (changed && sprintRecall?.choice && progress.reviews[sprintRecall.title]?.due <= Date.now()) sprintRecall = null;
    renderSprint();
  }
  if (page === 'concurrency') renderConcurrency();
  if (page === 'patterns') {
    updateDashboard();
    renderLibrary();
  }
  if (page === 'review') {
    if (changed && session.recall?.choice && progress.reviews[session.recall.title]?.due <= Date.now()) session.recall = null;
    if (questionGridOpen) renderQuestionBrowser();
    else if (refreshReviewSession() ||
        byId('card-title').textContent !== currentStudyCard()?.title) renderCard();
    else {
      renderCardProgress();
      renderDeckRecall();
    }
  }
  if (changed && activePage) {
    notice('');
    reviewFeedback();
    window.scrollTo(0, 0);
    byId(page + '-title').focus({ preventScroll: true });
  }
  activePage = page;
}

function showReview(showGrid = false) {
  if (questionGridOpen !== showGrid) {
    questionGridOpen = showGrid;
    renderCard();
  }
  if (location.hash !== '#review') {
    history.pushState(null, '', '#review');
    setPage();
  } else {
    window.scrollTo(0, 0);
  }
  if (!showGrid && currentStudyCard()) recordStudyActivity();
}

function browseQuestions() {
  showReview(true);
  byId('question-browser-title').focus({ preventScroll: true });
}

function reviewPlan(pattern) {
  const schedules = progress.recallSchedules();
  const ready = progress.dueCards(schedules).filter(card => !pattern || card.pattern === pattern);
  const due = ready.filter(card => schedules.has(card.title));
  const newCards = ready.filter(card => !schedules.has(card.title));
  const patterns = new Set();
  const firstOfEachPattern = newCards.filter(card => {
    if (patterns.has(card.pattern)) return false;
    patterns.add(card.pattern);
    return true;
  });
  const mixed = new Set(firstOfEachPattern);
  const cards = [...due, ...firstOfEachPattern, ...newCards.filter(card => !mixed.has(card))].slice(0, sessionSize);
  return { due, newCards, cards };
}

function refreshReviewSession() {
  if (isSprintReview()) return replaceReviewQueue(buildSprintDay(session.day, progress).review);
  if (session.mode === 'today' && session.task === 'review') return replaceReviewQueue(buildDailyPractice(progress).reviews);
  if (session.mode !== 'due') return false;
  const { due, newCards } = reviewPlan(session.pattern);
  const eligible = new Set(session.dueOnly ? due : [...due, ...newCards]);
  const current = session.cards[session.index];
  const cards = session.cards.filter(card => eligible.has(card) || card.title === session.firstTitle);
  if (cards.length === session.cards.length) return false;
  session.cards = cards;
  session.index = Math.max(0, cards.indexOf(current));
  return true;
}

function studyPattern(pattern, title, mode = 'browse', dueOnly = false) {
  questionGridOpen = false;
  const cards = pattern ? patternMap.get(pattern) : problems;
  const plan = mode === 'due' ? reviewPlan(pattern) : null;
  let queue = plan ? (dueOnly ? plan.due.slice(0, sessionSize) : plan.cards) : cards;
  const first = mode === 'due' && title ? cards.find(card => card.title === title) : null;
  if (first) queue = [first, ...queue.filter(card => card !== first)].slice(0, sessionSize);
  session = {
    mode,
    pattern,
    cards: queue,
    index: title ? Math.max(0, queue.findIndex(card => card.title === title)) : 0,
    size: queue.length,
    reasons: new Map(),
    dueOnly,
    firstTitle: first?.title
  };
  byId('review-pattern').value = pattern;
  renderCard();
  showReview();
}

function isCodingTask() {
  return isPracticeQueue() && sprintTasks[session.task].coding;
}

function renderDeckRecall() {
  const problem = currentStudyCard();
  if (!problem) return;
  session.recall = session.recall?.title === problem.title ? updateRecallChoice(session.recall)
    : startRecall(problem.title, progress.reviews[problem.title]);
  byId('card-retrieval-prompt').hidden = session.task === 'mock';
  renderRecallControls(recallViews.deck, session.recall, { coding: isCodingTask(), mock: session.task === 'mock' });
}

function renderCardProgress() {
  const coverage = byId('review-day-coverage');
  coverage.hidden = session.mode !== 'sprint';
  if (session.mode === 'sprint') {
    const { day, covered } = buildSprintDay(session.day, progress);
    coverage.textContent = 'Day coverage · ' + covered + ' of ' + day.cards.length + ' covered';
  }
  const problem = currentStudyCard();
  if (!problem) return;
  renderLogUndoActions('deck-undo-actions', problem.title);

  const review = progress.recallSchedules().get(problem.title);
  const recall = byId('recall-status');
  recall.textContent = !review ? 'Not rated yet'
    : (review.source === 'attempt' ? 'Scheduled from Go attempt' : recallChoices[review.choice].label) + ' · ';
  if (review) {
    if (review.due <= Date.now()) recall.append('Due now');
    else recall.append('Next review ', insertRecallTime(review.due));
  }

  const attempts = progress.attempts.filter(attempt => attempt.title === problem.title);
  const latest = attempts.reduce((current, attempt) => !current || attempt.at >= current.at ? attempt : current, null);
  byId('attempt-status').textContent = latest
    ? attemptLabels[latest.outcome] + ' · ' + quantity(attempts.length, 'attempt')
    : deckHistory.has(problem.title) ? 'Solved on LeetCode · no Go attempt logged' : 'No Go attempts logged';
}

function renderCard(focus = false) {
  reviewFeedback();
  rememberPracticeSession();
  renderMockClock();
  const problem = currentStudyCard();
  const concurrency = session.mode === 'concurrency';
  const today = session.mode === 'today';
  const task = isPracticeQueue() ? sprintTasks[session.task] : null;
  const taskLabel = concurrency ? (task.coding ? 'Concurrency drills' : 'Concurrency review')
    : today ? (task.coding ? 'Go practice' : 'Spaced recall') : task?.label;
  const backText = concurrency ? 'Back to Go concurrency' : today ? 'Back to today’s practice' : 'Back to the 7-day plan';
  const backLink = byId('review-practice-back');
  backLink.href = today ? '#overview' : concurrency ? '#concurrency' : '#sprint';
  backLink.textContent = '← ' + backText;
  byId('neetcode-review-tools').hidden = concurrency;
  byId('review-sprint-bar').hidden = questionGridOpen || !task;
  byId('review-sprint-info').textContent = concurrency || today ? taskLabel : task ? 'Day ' + session.day + ' · ' + taskLabel : '';
  byId('question-browser').hidden = !questionGridOpen;
  byId('study').hidden = questionGridOpen || !problem;
  byId('empty-study').hidden = questionGridOpen || Boolean(problem);
  if (questionGridOpen) {
    renderQuestionBrowser();
    return;
  }
  renderCardProgress();

  if (!problem) {
    const completed = task || (session.mode === 'due' && session.size > 0);
    byId('empty-title').textContent = task ? taskLabel + ' complete' : completed ? 'Review complete' : 'You’re caught up';
    byId('empty-copy').textContent = task
      ? 'Your progress is saved. Go back to recalculate review and drill suggestions.'
      : completed ? 'You reviewed ' + quantity(session.size, 'card') + '. Browse the deck or start another batch.'
        : 'There are no cards due in this selection. You can still browse and practise.';
    byId('empty-action').textContent = task ? backText : 'Browse cards';
    if (focus) byId('empty-action').focus();
    return;
  }
  const card = concurrency ? problem : flashcardDetails[problem.slug];
  byId('card-counter').textContent = task || session.mode === 'due'
    ? quantity(session.cards.length, task?.coding ? 'problem' : 'card') +
      (isSprintReview() ? ' left for Day ' + session.day : ' left in this set')
    : 'Card ' + (session.index + 1) + ' of ' + session.cards.length;
  byId('front-copy').textContent = card.prompt;
  byId('card-sample').hidden = concurrency;
  byId('card-sample-input').textContent = card.sample ?? '';
  const taskNote = session.task === 'mock'
    ? 'Budget up to 35 minutes. Code from a blank editor, then log your attempt.'
    : task?.coding ? 'Try it in Go before using the hint or revealing the answer.' : '';
  byId('card-task-note').textContent = taskNote;
  byId('card-task-note').hidden = !taskNote;
  const reason = session.reasons?.get(problem.title);
  byId('sprint-card-reason').textContent = reason ?? '';
  byId('sprint-card-reason').hidden = !reason;
  byId('card-difficulty').textContent = problem.difficulty;
  byId('card-difficulty').dataset.level = problem.difficulty;
  byId('card-title').textContent = problem.title;
  const leetcodeLink = byId('leetcode');
  leetcodeLink.hidden = concurrency;
  byId('concurrency-editor').hidden = !concurrency;
  byId('concurrency-checks').hidden = !concurrency;
  const reference = byId('concurrency-reference');
  reference.hidden = !concurrency;
  if (concurrency) {
    byId('concurrency-check-list').replaceChildren(...problem.checks.map(check => element('li', check)));
    reference.href = problem.reference.url;
    reference.textContent = problem.reference.label + ' ↗';
  } else {
    leetcodeLink.href = problem.url;
    leetcodeLink.setAttribute('aria-label', problem.title + ' on LeetCode (opens in new tab)');
  }
  byId('answer-pattern').textContent = problem.pattern;
  byId('answer-clue').textContent = concurrency ? card.clue : card.cue;
  byId('hint-text').textContent = concurrency ? card.clue : card.cue;
  byId('answer-idea').textContent = card.idea;
  byId('answer-example-label').textContent = concurrency ? 'Worked example' : 'Walk through the input';
  byId('answer-example').textContent = concurrency ? card.example : card.walkthrough;
  byId('answer-go').textContent = card.go;
  byId('go-details-label').textContent = concurrency ? 'Go example' : 'Go solution';
  byId('go-details').open = false;
  byId('previous').disabled = session.index === 0;
  byId('next').parentElement.classList.toggle('study-nav-complete', Boolean(session.completed));
  const canContinue = session.completed && (session.mode === 'due' || isPracticeQueue());
  byId('next').disabled = !canContinue && session.index >= session.cards.length - 1;
  byId('next').textContent = canContinue && !session.cards.length ? 'Finish set' : 'Next →';
  renderDeckRecall();
  if (focus) byId('card-title').focus();
}

function moveCard(offset) {
  if (session.completed && (session.mode === 'due' || isPracticeQueue())) {
    if (offset < 0 && session.index === 0) return;
    session.completed = null;
    session.recall = null;
    if (offset < 0) session.index--;
    renderCard(true);
    return;
  }
  const index = session.index + offset;
  if (index < 0 || index >= session.cards.length) return;
  session.completed = null;
  session.recall = null;
  session.index = index;
  renderCard(true);
}

function finishStudyCard(problem, { focus = true } = {}) {
  const previous = session.completed;
  if (isSprintReview() || (session.mode === 'today' && session.task === 'review')) refreshReviewSession();
  else if (!previous && (session.mode === 'due' || isPracticeQueue())) {
    if (problem.title === session.firstTitle) delete session.firstTitle;
    session.cards.splice(session.index, 1);
    if (session.index >= session.cards.length) session.index = 0;
  }
  session.completed = { problem };
  renderCard(focus);
  updateDashboard();
}

function restoreCompletedReview() {
  const problem = session.completed?.problem;
  if (!problem) return false;

  if (isSprintReview() || (session.mode === 'today' && session.task === 'review')) refreshReviewSession();
  else if (session.mode === 'today' && session.task === 'drills') {
    if (!buildDailyPractice(progress).completedDrill && !session.cards.includes(problem)) session.cards.push(problem);
  }
  else if (session.mode === 'due' || (session.mode === 'concurrency' && session.task === 'review')) {
    const schedule = progress.recallSchedules().get(problem.title);
    const eligible = schedule ? schedule.due <= Date.now() : !session.dueOnly;
    if (eligible && !session.cards.includes(problem)) session.cards.splice(session.index, 0, problem);
  } else return false;
  const index = session.cards.indexOf(problem);
  if (index < 0) return false;
  session.index = index;
  session.completed = null;
  return true;
}

function resetSprintRecall() {
  const { title } = sprintRecall;
  sprintRecall = startRecall(title, progress.reviews[title]);
  byId('sprint-recall-go-details').open = false;
}

function undoCardLog(button) {
  const { undoId, undoLog: kind, undoTitle: title } = button.dataset;
  const onDay = activePage === 'sprint';
  const current = onDay ? sprintRecall?.title : currentStudyCard()?.title;
  if (!undoId || title !== current) return;
  const report = onDay ? sprintRecallFeedback : reviewFeedback;

  let undone;
  try {
    undone = progress.undoLog(title, kind, undoId);
  } catch (error) {
    report(error.message, true);
    return;
  }
  const message = !undone ? 'This log changed. Check the latest entry before undoing it.'
    : kind === 'recall' ? 'Recall log undone.' : 'Go attempt undone.';

  if (kind === 'recall') {
    if (sprintRecall?.title === title) resetSprintRecall();
    if (session.recall?.title === title) session.recall = null;
  }
  const restoredReview = undone && session.completed?.problem.title === title && restoreCompletedReview();
  if (onDay) {
    if (restoredReview) renderCard();
    renderSprint();
    const schedule = byId('sprint-recall-feedback').textContent;
    report(undone && schedule ? message + ' ' + schedule : message, !undone);
  } else {
    renderCard();
    report(message, !undone);
  }
  if (undone) updateDashboard();
  if (undone || button.hidden) byId(onDay ? 'sprint-question-title' : 'card-title').focus({ preventScroll: true });
}

function useDeckRecall(action) {
  const problem = currentStudyCard();
  if (!problem || !session.recall || session.task === 'mock') return;
  const current = updateRecallChoice(session.recall);
  const next = transitionRecall(current, action);
  if (next === current) return;
  if (next.choice === current.choice) {
    session.recall = next;
    renderDeckRecall();
    return;
  }
  try {
    const review = progress.rate(problem.title, next.choice);
    session.recall = { ...next, choice: review.choice };
    if (isCodingTask()) {
      rememberPracticeSession();
      renderCardProgress();
      renderDeckRecall();
      updateDashboard();
    } else {
      finishStudyCard(problem, { focus: false });
    }
    if (action === 'solid' || action === 'retry') {
      const advance = byId('next');
      (advance.disabled ? byId('card-title') : advance).focus({ preventScroll: true });
    }
    reviewFeedback(recallChoices[review.choice].label + ' for ' + problem.title + '. ' +
      'Next review ' + recallDate.format(review.due) + '.');
  } catch (error) {
    reviewFeedback(error.message, true);
  }
}

function exportProgress() {
  const file = new Blob([JSON.stringify(progress.exportData(), null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(file);
  const link = element('a');
  link.href = url;
  link.download = 'recall-lab-progress.json';
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  backupStatus('Progress backup exported.');
}

async function importProgress(file) {
  if (!file) return;
  const generation = scopeGeneration;
  try {
    const text = await file.text();
    if (generation !== scopeGeneration) return;
    const changes = progress.importData(JSON.parse(text));
    renderMergedProgress(changes);
    backupStatus('Imported ' + quantity(changes.reviews, 'review') + ', ' + quantity(changes.attempts, 'attempt') +
      ', and ' + quantity(changes.history ?? 0, 'history record') + '.');
  } catch (error) {
    if (generation !== scopeGeneration) return;
    backupStatus(error instanceof SyntaxError ? 'Choose a valid Recall Lab JSON backup.' : error.message, true);
  }
}

function backupStatus(message, error = false) {
  const status = byId('backup-status');
  status.textContent = message;
  status.hidden = !message;
  status.toggleAttribute('data-error', error);
}

function renderMergedProgress(changes) {
  let restoredReview = false;
  if (changes?.revertedLogs) {
    const hasOutdatedChoice = state => state?.choice && state.choice !== startRecall(state.title, progress.reviews[state.title]).choice;
    if (hasOutdatedChoice(sprintRecall)) resetSprintRecall();
    if (hasOutdatedChoice(session.recall)) session.recall = null;
    restoredReview = restoreCompletedReview();
    if (restoredReview && activePage !== 'review') renderCard();
  }
  if (!changes || changes.sprint) sprintViewDay = progress.sprint?.day ?? sprintViewDay;
  if (activePage !== 'review') refreshReviewSession();
  updateDashboard();
  if (progress.storageScope !== null && progress.leetcodeProfile && (!changes || changes.profile)) {
    if (document.activeElement !== byId('leetcode-username')) {
      byId('leetcode-username').value = progress.leetcodeProfile.username;
    }
    renderProfile();
    updateProfileButton();
  }
  if (activePage === 'patterns') renderLibrary();
  if (activePage === 'sprint') renderSprint();
  if (activePage === 'concurrency') renderConcurrency();
  if (activePage === 'review') {
    if (questionGridOpen) renderQuestionBrowser();
    else if (restoredReview || refreshReviewSession()) renderCard();
    else {
      renderCardProgress();
      renderDeckRecall();
    }
  }
}

function renderProgressScope() {
  scopeGeneration++;
  lastStudyReportAt = -Infinity;
  profileRequest = null;
  solveCheck = null;
  pendingAttempt = null;
  if (dialog.open) dialog.close();
  if (historyDialog.open) historyDialog.close();
  historyForm.reset();
  byId('leetcode-username').value = progress.storageScope === null ? '' : progress.leetcodeProfile?.username ?? '';
  byId('profile-summary').hidden = true;
  byId('profile-summary').replaceChildren();
  byId('analyze-profile').disabled = false;
  updateProfileButton();
  profileStatus('');
  backupStatus('');
  if (cloudDialog.open) renderGuestTransfer();
  notice('');

  sprintViewDay = progress.sprint?.day ?? 1;
  sprintRecall = null;
  session = { mode: 'browse', pattern: '', cards: problems, index: 0 };
  byId('review-pattern').value = '';
  restorePracticeSession();
  if (activePage === 'review' && isPracticeQueue()) questionGridOpen = false;
  renderCard();
  renderMergedProgress();
}

const cloudDialog = byId('cloud-dialog');
const cloudStore = new RecallCloudStore(recallCloudConfig);
const recallReminders = new RecallReminders(cloudStore);
let reminderAccount;
let reminderEnabled = false;
let reminderChange = null;
const cloudButtons = {
  'cloud-sign-in': 'signIn',
  'cloud-sync-now': 'syncNow',
  'cloud-retry': 'initialize',
  'cloud-sign-out': 'signOut'
};

function renderReminderPreference(enabled, message = '', actionable = true) {
  const button = byId('today-reminders');
  reminderEnabled = enabled;
  button.hidden = !actionable;
  button.textContent = enabled ? 'Turn off recall reminders' : 'Enable recall reminders';
  byId('today-reminder-status').textContent = message || (enabled ? 'Browser reminders are on for this device.' : 'Get a browser alert when recall is due.');
}

async function refreshReminderPreference(accountId) {
  if (reminderAccount === accountId) return;
  reminderAccount = accountId;
  if (!accountId) {
    renderReminderPreference(false, 'Sign in with GitHub to get recall reminders when the site is closed.', false);
    return;
  }
  if (!RecallReminders.supported || Notification.permission === 'denied') {
    renderReminderPreference(false, RecallReminders.supported
      ? 'Allow notifications in your browser settings to get recall reminders.'
      : 'Open Recall Lab in a browser that supports Web Push to get reminders.', false);
    return;
  }
  renderReminderPreference(false, 'Checking recall reminders…', false);
  try {
    const enabled = await recallReminders.enabled(accountId);
    if (reminderAccount === accountId) renderReminderPreference(enabled);
  } catch (error) {
    if (reminderAccount === accountId) renderReminderPreference(false, error.message);
  }
}

byId('today-reminders').addEventListener('click', async event => {
  const button = event.currentTarget;
  const accountId = reminderAccount;
  if (!accountId || !cloudSync.hasVerifiedAccount || reminderChange) return;
  button.disabled = true;
  const enabling = !reminderEnabled;
  reminderChange = enabling ? recallReminders.enable(accountId) : recallReminders.disable(accountId);
  try {
    const enabled = Boolean(await reminderChange);
    if (reminderAccount !== accountId) return;
    const declined = enabling && !enabled;
    renderReminderPreference(enabled, declined ? 'Allow browser notifications to get recall reminders.' : '', Notification.permission !== 'denied');
  } catch (error) {
    if (reminderAccount === accountId) renderReminderPreference(reminderEnabled, error.message);
  } finally {
    reminderChange = null;
    button.disabled = false;
  }
});

function renderStarSync(state, account) {
  const status = byId('star-sync-status');
  const chartState = state === 'syncing' && status.dataset.state === 'synced' ? 'synced' : state;
  const labels = {
    checking: 'Checking GitHub sign-in…',
    restoring: 'Restoring your star map…',
    syncing: 'Syncing progress…',
    synced: account ? 'Synced for @' + account.login : 'Synced',
    error: 'Sync unavailable',
    'wrong-account': 'Sync paused',
    'signed-out': 'Guest progress',
    unconfigured: 'Saved on this device'
  };
  const label = labels[chartState] ?? '';
  if (status.textContent !== label) status.textContent = label;
  status.dataset.state = chartState;
  const hasSavedCoverage = dashboardMetrics?.starMap.some(group => group.independent || group.historical);
  const loading = state === 'checking' || (state === 'restoring' && !hasSavedCoverage);
  byId('star-chart').setAttribute('aria-busy', String(loading));
}

function renderCloudStatus({ state, message, account, connected }) {
  const status = byId('cloud-status');
  status.textContent = message;
  status.toggleAttribute('data-error', state === 'error' || state === 'wrong-account');
  const identity = byId('cloud-account');
  identity.hidden = !account;
  identity.textContent = account ? 'Signed in as @' + account.login + '.' : '';
  const sidebarAccount = byId('sidebar-account');
  sidebarAccount.hidden = !account;
  sidebarAccount.textContent = account ? '@' + account.login : '';
  sidebarAccount.title = sidebarAccount.textContent;

  const profileEnabled = cloudSync.hasVerifiedAccount;
  if (profileEnabled || state === 'signed-out' || state === 'unconfigured') refreshReminderPreference(profileEnabled ? account.id : null);
  byId('profile-tools').hidden = !profileEnabled;
  byId('profile-description').textContent = profileEnabled
    ? 'Save your username once to sync recent accepted solves to your star map.'
    : 'Sign in with GitHub to sync your LeetCode solves and see them on your star map.';

  renderStarSync(state, account);
  const caption = byId('storage-caption');
  caption.textContent = state === 'synced' ? 'Progress synced across devices.'
    : ['checking', 'restoring'].includes(state) ? message
      : state === 'syncing' ? 'Progress saved here. Syncing…'
      : 'Progress is saved in this browser.';

  const signIn = byId('cloud-sign-in');
  signIn.hidden = !cloudStore.configured || Boolean(account) ||
    !['signed-out', 'error'].includes(state);
  byId('cloud-sync-now').hidden = !connected;
  byId('cloud-sync-now').disabled = state === 'syncing' || state === 'restoring';
  byId('cloud-retry').hidden = connected || state !== 'error';
  const signOut = byId('cloud-sign-out');
  if (signOut.disabled && state === 'signed-out') {
    if (document.activeElement === signOut) signIn.focus();
    notice('Signed out on this device.');
  }
  if ((signIn.disabled || signOut.disabled) && state === 'error') notice(message, true);
  signOut.hidden = !account && state !== 'wrong-account';
  if (state === 'synced') {
    refreshSavedProfile();
    refreshLeetCodeSolves();
  }
}

cloudSync = new RecallProgressSync({
  store: cloudStore,
  progress,
  onStatus: renderCloudStatus,
  onMerge: renderMergedProgress,
  onScopeChange: renderProgressScope
});

function renderGuestTransfer() {
  byId('guest-transfer').hidden = progress.storageScope === null || !progress.guestBackup();
}

byId('open-cloud-sync').addEventListener('click', () => {
  backupStatus('');
  renderGuestTransfer();
  cloudDialog.showModal();
});
byId('close-cloud-sync').addEventListener('click', () => cloudDialog.close());
byId('add-guest-progress').addEventListener('click', () => {
  if (progress.storageScope === null) return;
  const backup = progress.guestBackup();
  if (!backup) return;
  if (progress.exportData().leetcodeProfile) delete backup.leetcodeProfile;
  try {
    renderMergedProgress(progress.importData(backup));
    byId('guest-transfer').hidden = true;
    backupStatus('Guest progress added to this account.');
  } catch (error) {
    backupStatus(error.message, true);
  }
});
for (const [id, action] of Object.entries(cloudButtons)) {
  byId(id).addEventListener('click', async event => {
    const button = event.currentTarget;
    button.disabled = true;
    try {
      if (action === 'signOut' && reminderAccount) {
        if (reminderChange) await reminderChange.catch(() => {});
        await recallReminders.disable(reminderAccount).catch(() => {});
      }
      await cloudSync[action]();
    } catch (error) {
      notice(error.message, true);
    } finally {
      button.disabled = false;
    }
  });
}
async function restoreCloudProgress(minSolveAge) {
  await cloudSync.initialize();
  if (activePage === 'overview') renderTodayPractice();
  if (activePage === 'review') renderCardProgress();
  refreshSavedProfile();
  refreshLeetCodeSolves(minSolveAge);
}

async function renderStudyCount() {
  const request = ++studyCountRequest;
  const count = await cloudStore.studyingCount();
  if (count === null || request !== studyCountRequest) return;
  const counter = byId('studying-count');
  counter.textContent = count.toLocaleString() + ' online';
  counter.hidden = false;
}

async function recordStudyActivity() {
  if (!cloudSync.hasVerifiedAccount || document.visibilityState !== 'visible' || navigator.onLine === false) return;
  const now = Date.now();
  if (now - lastStudyReportAt < 30_000) return;
  lastStudyReportAt = now;
  if (await cloudStore.recordStudyActivity()) renderStudyCount();
}

function refreshTimedRecall(now = Date.now()) {
  const since = lastRecallClock;
  const schedules = progress.recallSchedules();
  lastRecallClock = now;
  const becameDue = schedule => Boolean(schedule && schedule.due > since && schedule.due <= now);
  const crossed = now < since || new Date(since).toDateString() !== new Date(now).toDateString() || [...schedules.values()].some(becameDue);
  if (!crossed) return;
  if (activePage === 'overview') renderTodayPractice();
  if (activePage === 'sprint') {
    if (becameDue(schedules.get(sprintRecall?.title))) {
      sprintRecall = startRecall(sprintRecall.title, progress.reviews[sprintRecall.title], now);
      byId('sprint-recall-go-details').open = false;
    }
    renderSprint();
  }
  if (activePage === 'concurrency') renderConcurrency();
  if (activePage === 'patterns') renderLibrary();
  if (activePage === 'review' && !questionGridOpen) {
    if (becameDue(schedules.get(currentStudyCard()?.title))) {
      session.recall = null;
      byId('go-details').open = false;
    }
    if (session.mode === 'today' && refreshReviewSession()) renderCard();
    else {
      renderCardProgress();
      renderDeckRecall();
    }
  }
}

window.addEventListener('online', () => restoreCloudProgress(solveReturnInterval).then(renderStudyCount));
window.addEventListener('storage', event => {
  if (cloudStore.configured && (event.key === cloudStore.sessionKey || event.key === null)) cloudSync.initialize();
  const changes = progress.refreshFromStorage(event.key);
  if (changes) renderMergedProgress(changes);
});
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  refreshTimedRecall();
  restoreCloudProgress(solveReturnInterval).then(renderStudyCount);
});
window.setInterval(() => {
  if (document.visibilityState !== 'visible') return;
  refreshTimedRecall();
  if (navigator.onLine === false) return;
  cloudSync.syncNow();
  refreshLeetCodeSolves();
  renderStudyCount();
}, 60_000);

function solveCheckKey(profile) {
  return profile ? [scopeGeneration, profile.username.toLowerCase(), profile.selectedAt].join('|') : '';
}

function renderSolveCheck() {
  const status = byId('solve-sync-status');
  const profile = progress.leetcodeProfile;
  status.hidden = !profile;
  if (!profile) return;
  const check = solveCheck?.key === solveCheckKey(profile) ? solveCheck : null;
  const at = check?.retryAt ?? check?.finished;
  const time = at ? new Date(at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '';
  const messages = {
    checking: 'Checking recent accepted solves…',
    current: 'Checked recent accepted solves at ' + time + '.',
    empty: 'No recent public accepted submissions found.',
    'rate-limited': 'The LeetCode feed is rate-limited. Next check after ' + time + '.',
    unavailable: 'LeetCode’s recent solves are unavailable. Recall Lab will retry automatically.'
  };
  status.textContent = messages[check?.state] ?? 'Recent accepted solves are checked automatically.';
}

async function refreshLeetCodeSolves(minAge = solveCheckInterval) {
  if (!cloudSync.hasVerifiedAccount) return;
  const profile = progress.leetcodeProfile;
  if (!profile || navigator.onLine === false || document.visibilityState !== 'visible') return;
  const key = solveCheckKey(profile);
  const now = Date.now();
  if (solveCheck?.key === key) {
    const delay = solveCheck.state === 'unavailable' ? solveCheckInterval : minAge;
    if (solveCheck.state === 'checking' || now < (solveCheck.retryAt ?? solveCheck.at + delay)) return;
  }

  const check = { key, at: now, state: 'checking' };
  solveCheck = check;
  renderSolveCheck();
  try {
    const rows = await lookupLeetCodeSolves(profile.username);
    if (solveCheck !== check || solveCheckKey(progress.leetcodeProfile) !== key) return;
    const changed = progress.saveLeetCodeSolves(profile, rows);
    check.state = rows.length || progress.linkedLeetCodeSolves.length ? 'current' : 'empty';
    check.finished = Date.now();
    if (changed) renderMergedProgress({ history: changed });
  } catch (error) {
    check.state = error?.code === 'RATE_LIMITED' ? 'rate-limited' : 'unavailable';
    if (check.state === 'rate-limited') check.retryAt = error.retryAt;
  } finally {
    if (solveCheck === check) renderSolveCheck();
  }
}

function profileStatus(message, error = false) {
  const status = byId('profile-status');
  status.textContent = message;
  status.toggleAttribute('data-error', error);
}

function profileStat(label, value) {
  const stat = element('div');
  stat.append(element('dt', label), element('dd', leetCodeCounts.format(value)));
  return stat;
}

function renderProfile() {
  const profile = progress.leetcodeProfile;
  if (!profile) return;
  const summary = byId('profile-summary');
  const account = element('a', '@' + profile.username + ' on LeetCode ↗', 'text-link profile-account');
  account.href = 'https://leetcode.com/u/' + encodeURIComponent(profile.username) + '/';
  account.target = '_blank';
  account.rel = 'noopener noreferrer';

  const totals = element('dl', undefined, 'profile-totals');
  for (const difficulty of ['All', 'Easy', 'Medium', 'Hard']) {
    const stat = profile.stats.find(item => item.difficulty === difficulty);
    if (stat) totals.append(profileStat(difficulty === 'All' ? 'Total solved' : difficulty, stat.count));
  }
  if (profile.ranking != null) totals.append(profileStat('Global rank', profile.ranking));
  summary.replaceChildren(account, totals);
  if (profile.skills.length) {
    const topics = element('details', undefined, 'profile-topics');
    const counts = element('dl');
    const skills = [...profile.skills].sort((a, b) => b.problemsSolved - a.problemsSolved);
    counts.append(...skills.map(skill => profileStat(skill.tagName, skill.problemsSolved)));
    topics.append(element('summary', 'See topic activity'), counts);
    summary.append(topics);
  }
  summary.hidden = false;
  const updated = new Date(profile.analyzedAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
  profileStatus('Last updated ' + updated + '.');
}

function updateProfileButton() {
  if (profileRequest?.manual) return;
  const username = byId('leetcode-username').value.trim().toLowerCase();
  byId('analyze-profile').textContent = username === progress.leetcodeProfile?.username.toLowerCase()
    ? 'Refresh stats' : 'Save profile';
}

async function loadProfile(username, { refreshing, manual = false } = {}) {
  if (!cloudSync.hasVerifiedAccount) return;
  const button = byId('analyze-profile');
  const input = byId('leetcode-username');
  const request = { manual };
  profileRequest = request;
  if (manual) {
    button.disabled = true;
    button.textContent = 'Loading…';
    profileStatus('Looking up @' + username + '…');
  }
  try {
    const profile = await lookupLeetCodeProfile(username);
    if (profileRequest !== request) return;
    progress.saveLeetCodeProfile(profile, { refreshing });
    if (manual && input.value.trim() === username) input.value = progress.leetcodeProfile.username;
    renderProfile();
    if (manual) {
      updateDashboard();
      refreshLeetCodeSolves(solveReturnInterval);
    }
  } catch (error) {
    if (profileRequest === request && manual) profileStatus(error.message, true);
  } finally {
    if (profileRequest === request) {
      profileRequest = null;
      button.disabled = false;
      updateProfileButton();
    }
  }
}

function refreshSavedProfile() {
  if (!cloudSync.hasVerifiedAccount) return;
  const profile = progress.leetcodeProfile;
  if (!profile || profileRequest || navigator.onLine === false || document.visibilityState !== 'visible') return;
  const now = Date.now();
  if (now - Date.parse(profile.analyzedAt) < profileRefreshInterval) return;
  const key = JSON.stringify([scopeGeneration, profile.username.toLowerCase(), profile.selectedAt]);
  if (profileRefreshAttempt?.key === key && now - profileRefreshAttempt.at < profileRefreshInterval) return;
  profileRefreshAttempt = { key, at: now };
  loadProfile(profile.username, { refreshing: profile });
}

byId('leetcode-username').addEventListener('input', updateProfileButton);
byId('profile-form').addEventListener('submit', event => {
  event.preventDefault();
  if (profileRequest?.manual) return;
  const username = byId('leetcode-username').value.trim();
  const saved = progress.leetcodeProfile;
  const refreshing = saved?.username.toLowerCase() === username.toLowerCase() ? saved : undefined;
  loadProfile(username, { manual: true, refreshing });
});

const historyDialog = byId('history-dialog');
const historyForm = byId('history-form');
byId('open-history').addEventListener('click', () => {
  if (!cloudSync.hasVerifiedAccount) return;
  historyForm.reset();
  historyForm.querySelector('[type=submit]').disabled = false;
  byId('history-error').hidden = true;
  historyDialog.showModal();
});
byId('cancel-history').addEventListener('click', () => historyDialog.close());
historyForm.addEventListener('submit', async event => {
  event.preventDefault();
  if (!cloudSync.hasVerifiedAccount) return;
  const generation = scopeGeneration;
  const button = event.submitter;
  const fields = new FormData(historyForm);
  const file = byId('history-file').files[0];
  if (button) button.disabled = true;
  try {
    const text = file ? await file.text() : String(fields.get('history'));
    if (generation !== scopeGeneration || !cloudSync.hasVerifiedAccount) return;
    const changes = progress.importAtlasHistory(parseAtlasHistory(text));
    updateDashboard();
    historyDialog.close();
    notice(changes ? 'Updated ' + quantity(changes, 'LeetCode history record') + '.' : 'This solve history is already up to date.');
  } catch (error) {
    if (generation !== scopeGeneration) return;
    byId('history-error').textContent = error.message;
    byId('history-error').hidden = false;
  } finally {
    if (button && generation === scopeGeneration) button.disabled = false;
  }
});

for (const [name, cards] of patternMap) {
  const option = element('option', name + ' · ' + quantity(cards.length, 'question'));
  option.value = name;
  byId('review-pattern').append(option);
}

document.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (activePage === 'review' && !questionGridOpen && button.closest('#study')) recordStudyActivity();
  if (button.dataset.sprintDay) {
    const day = Number(button.dataset.sprintDay);
    if (selectSprintDay(day)) {
      renderSprint();
      document.querySelector('[data-sprint-day="' + day + '"]').focus();
    }
  } else if (button.dataset.sprintRun) {
    openSprintSession(button.dataset.sprintRun);
  } else if (button.dataset.concurrencyRun) {
    const task = button.dataset.concurrencyRun;
    openPracticeSession('concurrency', task, progress.extraPractice()[task]);
  } else if (button.dataset.concurrencyProblem) {
    const problem = concurrencyByTitle.get(button.dataset.concurrencyProblem);
    openPracticeSession('concurrency', 'review', [{ problem }]);
  } else if (button.dataset.action === 'today-practice') {
    const { reviews, drill } = buildDailyPractice(progress);
    if (reviews.length) openPracticeSession('today', 'review', reviews);
    else if (drill) openPracticeSession('today', 'drills', [drill]);
  } else if (button.dataset.drillPattern) {
    studyPattern(button.dataset.drillPattern, button.dataset.startProblem, 'due');
  } else if (button.dataset.deckQuestion) {
    studyPattern(byId('review-pattern').value, button.dataset.deckQuestion);
    byId('card-title').focus({ preventScroll: true });
  } else if (button.dataset.dayQuestion) {
    selectSprintQuestion(button.dataset.dayQuestion, buildSprintDay(sprintViewDay, progress).review);
  } else if (button.dataset.sprintScheduledQuestion) {
    selectSprintQuestion(button.dataset.sprintScheduledQuestion, buildSprintDay(sprintViewDay, progress).review);
  } else if (button.dataset.sprintRecall) {
    useSprintRecall(button.dataset.sprintRecall);
  } else if (button.dataset.undoLog) {
    if (event.detail <= 1) undoCardLog(button);
  } else if (button.dataset.action === 'review-due') {
    studyPattern(activePage === 'review' ? byId('review-pattern').value : '', null, 'due', true);
  } else if (button.dataset.problem) {
    const problem = problemMap.get(button.dataset.problem);
    studyPattern(problem.pattern, problem.title);
  } else if (button.dataset.studyPattern) {
    studyPattern(button.dataset.studyPattern);
  } else if (button.dataset.rating) {
    useDeckRecall(button.dataset.rating);
  }
});

byId('sprint-recall-next').addEventListener('click', () => reviewSprintQuestions(true));
byId('start-sprint').addEventListener('click', event => {
  if (event.currentTarget.dataset.sprintRun) return;
  if (selectSprintDay(sprintViewDay + 1, true)) {
    renderSprint();
    byId('sprint-day-title').focus();
  }
});
for (const button of librarySortButtons) {
  button.addEventListener('click', () => {
    const key = button.dataset.librarySort;
    librarySort = { key, direction: key === librarySort.key ? -librarySort.direction : 1 };
    renderLibrary();
  });
}
byId('review-pattern').addEventListener('change', () => {
  if (questionGridOpen) renderQuestionBrowser();
  else browseQuestions();
});
byId('browse').addEventListener('click', browseQuestions);
byId('empty-action').addEventListener('click', () => {
  if (isPracticeQueue()) location.hash = session.mode === 'today' ? 'overview' : session.mode;
  else browseQuestions();
});
byId('previous').addEventListener('click', () => moveCard(-1));
byId('next').addEventListener('click', () => moveCard(1));
byId('card-hint').addEventListener('click', () => useDeckRecall('hint'));
byId('reveal').addEventListener('click', () => useDeckRecall('answer'));
byId('export').addEventListener('click', exportProgress);
byId('import').addEventListener('click', () => byId('progress-file').click());
byId('progress-file').addEventListener('change', event => {
  const file = event.target.files[0];
  event.target.value = '';
  importProgress(file);
});

const dialog = byId('attempt-dialog');
const attemptForm = byId('attempt-form');
function openAttemptDialog(problem, source) {
  if (!problem || dialog.open) return;
  pendingAttempt = { problem, source };
  attemptForm.reset();
  byId('attempt-error').hidden = true;
  byId('attempt-problem').textContent = problem.title;
  byId('attempt-explanation-label').textContent = source === 'review' && session.mode === 'concurrency'
    ? 'I could explain when each goroutine exits and how shared state stays safe.'
    : 'I could explain my approach and its time and space complexity.';
  dialog.showModal();
}

byId('log').addEventListener('click', () => openAttemptDialog(currentStudyCard(), 'review'));
byId('sprint-log-attempt').addEventListener('click', () => {
  const problem = problemMap.get(sprintRecall?.title);
  if (!problem) return;
  recordStudyActivity();
  openAttemptDialog(problem, 'sprint');
});
byId('cancel-attempt').addEventListener('click', () => dialog.close());
dialog.addEventListener('close', () => { if (!dialog.open) pendingAttempt = null; });
attemptForm.addEventListener('submit', event => {
  event.preventDefault();
  if (!pendingAttempt || !dialog.open) return;
  const { problem, source } = pendingAttempt;
  const fields = new FormData(attemptForm);
  const minutes = fields.get('minutes');
  const { title } = problem;
  try {
    if (source === 'sprint' && !progress.sprint) progress.setSprintDay(sprintViewDay);
    progress.logAttempt(title, {
      outcome: fields.get('outcome'),
      minutes: minutes === '' ? null : Number(minutes),
      explained: fields.has('explained')
    });
    pendingAttempt = null;
    dialog.close();
    const { due } = progress.recallSchedules().get(title);
    const schedule = due <= Date.now() ? 'Recall is due now.' : 'Next recall ' + recallDate.format(due) + '.';
    const feedback = 'Go attempt saved for ' + title + '. ' + schedule;
    if (source === 'sprint') {
      updateDashboard();
      renderSprint();
      if (sprintRecall?.title === title) sprintRecallFeedback(feedback);
    } else {
      finishStudyCard(problem);
      reviewFeedback(feedback);
    }
  } catch (error) {
    byId('attempt-error').textContent = error.message;
    byId('attempt-error').hidden = false;
  }
});

document.addEventListener('keydown', event => {
  if (activePage !== 'review' || questionGridOpen || dialog.open || historyDialog.open || cloudDialog.open || !currentStudyCard() ||
      event.target.closest('button, a, input, select, summary, textarea') ||
      event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    moveCard(event.key === 'ArrowLeft' ? -1 : 1);
    recordStudyActivity();
  }
  if (event.key === ' ' && session.task !== 'mock') {
    event.preventDefault();
    useDeckRecall('answer');
    recordStudyActivity();
  }
});

window.addEventListener('hashchange', setPage);
updateDashboard();
updateProfileButton();
restorePracticeSession();
if (isPracticeQueue()) questionGridOpen = false;
renderCard();
setPage();
restoreCloudProgress().then(renderStudyCount);
