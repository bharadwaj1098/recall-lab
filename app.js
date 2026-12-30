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
const topicMap = new Map(roadmapTopics.map(([name]) => [name, []]));

for (const problem of problems) {
  topicMap.get(problem.topic).push(problem);
}

const sessionSize = 12;
const readinessTargets = {
  covered: Math.ceil(topicMap.size * 2 / 3),
  timed: 12,
  repeated: 5
};
const readinessMeasures = [
  { key: 'covered', label: 'Topics with a solo solve', weight: 45 },
  { key: 'timed', label: 'Distinct timed solves', weight: 35 },
  { key: 'repeated', label: 'Distinct repeat solves', weight: 20 }
];
const starMapTarget = 72;
const attemptLabels = { solo: 'Solved without hints', hinted: 'Solved with help', stuck: 'Couldn’t finish' };
const recallDate = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });
const recallViews = {
  board: { hint: 'board-recall-hint', answer: 'board-recall-answer',
    cue: 'board-recall-hint-text', solution: 'board-recall-answer-text',
    solid: 'board-recall-solid', restart: 'board-recall-restart', retry: 'board-recall-retry' },
  deck: { hint: 'card-hint', answer: 'reveal', cue: 'hint-text', solution: 'answer',
    solid: 'recall-independently', restart: 'recall-restart', retry: 'recall-retry' }
};
const difficultyRank = { Easy: 0, Medium: 1, Hard: 2 };
const savedPracticeSessionKey = 'recall-lab-sprint-session';

let session = { mode: 'browse', topic: '', cards: problems, index: 0 };
let questionGridOpen = true;
let activeTopic = null;
let boardRecall = null;
let pendingAttempt = null;
let activePage = null;
let lastRecallClock = Date.now();
let dashboardMetrics;
let deckHistory = new Map();

function isPracticeQueue() {
  return session.mode === 'concurrency' || session.mode === 'today';
}

function currentStudyCard() {
  return session.completed?.problem ?? session.cards[session.index];
}

function updateRecallChoice(state) {
  if (state.newAttempt) return state;
  const saved = progress.reviews[state.title];
  const choice = saved?.due > Date.now() ? recallReviewChoice(saved) : state.choice;
  return choice === state.choice ? state : { ...state, choice };
}

function insertRecallTime(due) {
  const time = element('time', recallDate.format(due));
  time.dateTime = new Date(due).toISOString();
  return time;
}

function renderRecallControls(view, state, { coding = false } = {}) {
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
  byId(view.restart).hidden = coding || !state.choice;
  byId(view.retry).hidden = coding || !recallActionChangesGrade(state, 'retry');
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
    return problemAction(problem, 'Review', problem.topic + ' · Solved ' + quantity(age, 'day') + ' ago', 'Review');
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
  const suggestions = metrics.topics.filter(topic => topic.independent < topic.total)
    .map(topic => {
      const problem = topicMap.get(topic.name).filter(card => !solo.has(card.title))
        .sort((a, b) => Number(deckHistory.has(a.title)) - Number(deckHistory.has(b.title)) ||
          difficultyRank[a.difficulty] - difficultyRank[b.difficulty])[0];
      return {
        problem,
        coverage: topic.independent / topic.total,
        reason: topic.independent + ' of ' + topic.total + ' solved independently.'
      };
    })
    .sort((a, b) => a.coverage - b.coverage ||
      difficultyRank[a.problem.difficulty] - difficultyRank[b.problem.difficulty]);
  const selected = new Map();
  for (const suggestion of [...recent, ...suggestions]) {
    const topic = suggestion.problem.topic;
    if (!selected.has(topic)) selected.set(topic, suggestion);
    if (selected.size === 3) break;
  }
  byId('star-drills').hidden = !selected.size;
  byId('star-drill-list').replaceChildren(...[...selected].map(([topic, { problem, reason }]) => {
    const row = element('div', undefined, 'star-drill');
    const label = element('div');
    label.append(element('strong', topic), element('p', reason));
    const button = element('button', 'Drill', 'button secondary');
    button.type = 'button';
    button.dataset.drillTopic = topic;
    button.dataset.startProblem = problem.title;
    button.setAttribute('aria-label', 'Drill ' + topic);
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

const boardAttemptStatuses = {
  solo: { rank: 3, label: 'Solo Go solve logged', solveState: 'logged' },
  hinted: { rank: 2, label: 'Solved in Go with help', solveState: 'logged' },
  stuck: { rank: 1, label: 'Couldn’t finish in Go', solveState: 'unsolved' }
};

const librarySortLabels = {
  name: { label: 'Topic', ascending: 'A to Z', descending: 'Z to A' },
  total: { label: 'Questions', ascending: 'fewest first', descending: 'most first' },
  solved: { label: 'Solved', ascending: 'fewest first', descending: 'most first' }
};
const librarySortButtons = document.querySelectorAll('[data-library-sort]');
let librarySort = { key: null, direction: 1 };

function topicRoute(topic) {
  return '#patterns/' + encodeURIComponent(topic);
}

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

  const counts = new Map(dashboardMetrics.topics.map(topic => [topic.name, topic]));
  const topics = [...topicMap.keys()].map(name => counts.get(name));
  if (key) {
    topics.sort((a, b) => {
      const nameOrder = a.name.localeCompare(b.name);
      return key === 'name' ? direction * nameOrder : direction * (a[key] - b[key]) || nameOrder;
    });
  }
  let totalQuestions = 0;
  const rows = topics.map(topic => {
    totalQuestions += topic.total;
    const row = element('div', undefined, 'pattern');
    const link = element('a', undefined, 'pattern-link');
    link.href = topicRoute(topic.name);
    const solved = element('div', undefined, 'pattern-solved');
    const bar = progressBar('progress', topic.name + ' questions solved', topic.solved, topic.total);
    bar.title = topic.solved + ' / ' + topic.total + ' questions solved';
    solved.append(element('span', topic.solved + ' / ' + topic.total + ' solved (' + topic.independent + ' solo in Go)'), bar);
    link.append(element('strong', topic.name), element('span', quantity(topic.total, 'question'), 'pattern-count'), solved);
    row.append(link);
    return row;
  });
  byId('library-count').textContent = quantity(rows.length, 'topic') + ' · ' + quantity(totalQuestions, 'question');
  byId('pattern-list').replaceChildren(...rows);
}

const deckSolveLabels = {
  logged: 'Go solve logged',
  unlogged: 'Solved on LeetCode, no Go solve logged',
  unsolved: 'Needs recall',
  scheduled: 'Recall scheduled',
  untouched: 'Not started'
};
const boardSolveLabels = {
  logged: 'Logged in Recall Lab',
  unlogged: 'LeetCode only',
  unsolved: 'Needs recall',
  untouched: 'Untouched'
};

function renderQuestionTiles(container, questions, action, { currentTitle, board = false } = {}) {
  const showProgress = progress.storageScope !== null;
  const labels = board ? boardSolveLabels : deckSolveLabels;
  const scheduledState = board ? 'unsolved' : 'scheduled';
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

  const tiles = element('div', undefined, 'question-tiles');
  for (const [index, problem] of questions.entries()) {
    const attempts = attemptCounts.get(problem.title);
    const schedule = schedules.get(problem.title);
    const state = recallNeedsAttention(schedule, now) ? 'unsolved'
      : logged.has(problem.title) || (board && schedule?.choice === 'solid') ? 'logged'
      : external.has(problem.title) ? 'unlogged'
      : attempts || schedule ? scheduledState : 'untouched';
    const recall = schedule && (schedule.due <= now ? 'Recall due now' : 'Recall ' + recallDate.format(schedule.due));
    const status = showProgress ? [labels[state], recall, attempts && quantity(attempts, 'Go attempt')] : [];
    const button = questionTile(problem, action, [problem.title, ...status.filter(Boolean)].join(' · '));
    if (showProgress) button.dataset.solveState = state;
    if (board) {
      button.textContent = String(index + 1).padStart(2, '0');
      button.setAttribute('aria-pressed', String(problem.title === currentTitle));
      button.setAttribute('aria-controls', 'board-question-detail');
    } else if (showProgress && problem.title === currentTitle) button.setAttribute('aria-current', 'true');
    tiles.append(button);
  }
  const sections = [tiles];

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
  const topic = byId('review-pattern').value;
  const questions = topicMap.get(topic) ?? problems;
  byId('question-browser-count').textContent = quantity(questions.length, 'question');
  const current = session.mode === 'browse' ? session.cards[session.index]?.title : undefined;
  const grid = byId('question-browser-grid');
  const focusedTitle = document.activeElement?.dataset?.deckQuestion;
  renderQuestionTiles(grid, questions, 'deckQuestion', { currentTitle: current });
  if (focusedTitle) {
    const focusedTile = [...grid.querySelectorAll('[data-deck-question]')].find(tile => tile.dataset.deckQuestion === focusedTitle);
    focusedTile?.focus({ preventScroll: true });
  }
}

function practiceSessionKey() {
  return progress.storageScope === null ? savedPracticeSessionKey
    : savedPracticeSessionKey + ':' + encodeURIComponent(progress.storageScope);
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
      date: session.date,
      titles: session.cards.map(problem => problem.title),
      reasons: [...session.reasons],
      index: session.index,
      completed: session.completed ? { title: session.completed.problem.title } : null
    }));
  } catch {
    // Ratings and Go attempts are saved separately from this tab's queue.
  }
}

function restorePracticeSession() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(practiceSessionKey()));
    if (!saved || !Array.isArray(saved.titles) || !Array.isArray(saved.reasons)) return;
    const { mode, task } = saved;
    if (!['concurrency', 'today'].includes(mode) || !['review', 'drills'].includes(task)) return;
    if (mode === 'today' && saved.date !== new Date().toDateString()) return;
    const catalog = mode === 'concurrency' ? concurrencyByTitle : problemMap;
    const cards = saved.titles.map(title => catalog.get(title)).filter(Boolean);
    const completed = catalog.get(saved.completed?.title);
    session = {
      mode,
      task,
      date: saved.date,
      cards,
      reasons: new Map(saved.reasons),
      index: Number.isInteger(saved.index) && saved.index >= 0 && saved.index < cards.length ? saved.index : 0,
      completed: completed ? { problem: completed } : null
    };
    refreshReviewSession();
  } catch {
    // A malformed queue does not block the app from loading.
  }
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

function boardQuestionStatus(problem, recallDue) {
  const attempt = progress.attempts.reduce((best, entry) => {
    if (entry.title !== problem.title) return best;
    const status = boardAttemptStatuses[entry.outcome];
    return status.rank > (best?.rank ?? 0) ? status : best;
  }, null);
  const showSolveColors = progress.storageScope !== null;
  const leetCodeOnly = showSolveColors && attempt?.solveState !== 'logged' && deckHistory.has(problem.title);
  const status = byId('board-question-status');
  const solveLabel = leetCodeOnly ? 'Solved on LeetCode · no Go solve logged' : attempt?.label ?? 'No solve logged';
  status.textContent = recallDue ? solveLabel + ' · Recall due now' : solveLabel;
  status.hidden = false;
  if (showSolveColors) {
    const solveState = leetCodeOnly ? 'unlogged' : attempt?.solveState ?? 'untouched';
    status.dataset.solveState = recallDue ? 'unsolved' : solveState;
  } else delete status.dataset.solveState;
}

function renderBoardQuestion(problem, index, recallDue) {
  if (boardRecall?.title !== problem.title) {
    boardRecall = startRecall(problem.title, progress.reviews[problem.title]);
    const card = flashcardDetails[problem.slug];
    byId('board-question-prompt').textContent = card.prompt;
    byId('board-recall-hint-text').textContent = card.cue;
    byId('board-recall-clue').textContent = card.cue;
    byId('board-recall-walkthrough').textContent = card.walkthrough;
    byId('board-recall-idea').textContent = card.idea;
    byId('board-recall-go').textContent = card.go;
    byId('board-recall-go-details').open = false;
  }
  boardQuestionStatus(problem, recallDue);
  byId('board-question-number').textContent = 'Question ' + String(index + 1).padStart(2, '0');
  byId('board-question-title').textContent = problem.title;
  byId('board-question-meta').textContent = problem.difficulty;
  const leetcode = byId('board-question-leetcode');
  leetcode.href = problem.url;
  leetcode.setAttribute('aria-label', problem.title + ' on LeetCode (opens in new tab)');
  byId('board-recall-next').hidden = index + 1 >= topicMap.get(activeTopic).length;
  renderBoardRecall();
}

function selectBoardQuestion(title) {
  if (activePage !== 'patterns' || !topicMap.get(activeTopic)?.some(problem => problem.title === title)) return;
  if (title !== boardRecall?.title || progress.reviews[title]?.due <= Date.now()) {
    boardRecall = null;
    renderPatternBoard(title);
  }
  byId('board-question-title').focus({ preventScroll: true });
  byId('board-question-detail').scrollIntoView({ block: 'nearest' });
  recordStudyActivity();
}

function boardRecallFeedback(message = '', error = false) {
  const feedback = byId('board-recall-feedback');
  if (feedback.textContent !== message) feedback.textContent = message;
  feedback.toggleAttribute('data-error', error);
  feedback.hidden = !message;
}

function renderBoardRecall() {
  const { title } = boardRecall;
  boardRecall = updateRecallChoice(boardRecall);
  renderRecallControls(recallViews.board, boardRecall);
  renderLogUndoActions('board-undo-actions', title);

  const review = progress.recallSchedules().get(title);
  if (!review) {
    boardRecallFeedback();
    return;
  }
  const label = review.source === 'attempt' ? 'Scheduled from Go attempt' : recallChoices[review.choice].label;
  const schedule = review.due <= Date.now() ? 'Due now' : 'Next review ' + recallDate.format(review.due);
  boardRecallFeedback(label + ' · ' + schedule);
}

function useBoardRecall(action) {
  if (activePage !== 'patterns' || !activeTopic || !boardRecall) return;
  const current = updateRecallChoice(boardRecall);
  const next = transitionRecall(current, action);
  if (next === current) return;
  recordStudyActivity();
  if (!next.choice || next.choice === current.choice) {
    boardRecall = next;
    if (action === 'restart') byId('board-recall-go-details').open = false;
    renderBoardRecall();
    if (action === 'restart') byId(recallViews.board.solid).focus({ preventScroll: true });
    return;
  }
  try {
    const { newAttempt, ...graded } = next;
    const review = progress.rate(graded.title, graded.choice, { newAttempt });
    boardRecall = { ...graded, choice: review.choice };
  } catch (error) {
    boardRecallFeedback(error.message, true);
    return;
  }
  renderPatternBoard();
  if (action === 'solid' || action === 'retry') {
    const advance = byId('board-recall-next');
    (advance.hidden ? byId('board-question-title') : advance).focus({ preventScroll: true });
  }
}

function renderBoardSchedule(due, scheduled) {
  const groups = [due.length && quantity(due.length, 'due review'), scheduled.length && scheduled.length + ' scheduled'];
  byId('board-schedule').hidden = !due.length && !scheduled.length;
  byId('board-schedule-count').textContent = groups.filter(Boolean).join(' · ');
  const entries = [...due, ...scheduled];
  byId('board-schedule-list').replaceChildren(...entries.map(({ problem, schedule }, index) => {
    const item = element('li');
    const button = element('button', problem.title, 'button secondary');
    button.type = 'button';
    button.dataset.boardQuestion = problem.title;
    const status = element('span', undefined, 'muted');
    status.append(index < due.length ? 'Due now' : insertRecallTime(schedule.due));
    item.append(button, status);
    return item;
  }));
}

function renderPatternBoard(title = boardRecall?.title) {
  const cards = topicMap.get(activeTopic);
  if (!cards) return;
  const now = Date.now();
  const schedules = progress.recallSchedules();
  const entries = cards.map(problem => ({ problem, schedule: schedules.get(problem.title) }))
    .filter(entry => entry.schedule).sort((a, b) => a.schedule.due - b.schedule.due);
  const due = entries.filter(entry => entry.schedule.due <= now);
  const scheduled = entries.filter(entry => entry.schedule.due > now);
  const selected = cards.find(problem => problem.title === title) ?? due[0]?.problem ?? cards[0];
  byId('pattern-board-title').textContent = activeTopic;
  byId('pattern-board-count').textContent = quantity(cards.length, 'question');
  renderQuestionTiles(byId('board-question-grid'), cards, 'boardQuestion', { currentTitle: selected.title, board: true });
  renderBoardQuestion(selected, cards.indexOf(selected), schedules.get(selected.title)?.due <= now);
  renderBoardSchedule(due, scheduled);
}

function renderPatterns() {
  byId('pattern-directory').hidden = Boolean(activeTopic);
  byId('pattern-board').hidden = !activeTopic;
  byId('patterns').setAttribute('aria-labelledby', activeTopic ? 'pattern-board-title' : 'patterns-title');
  if (activeTopic) renderPatternBoard();
  else renderLibrary();
}

function openPracticeSession(mode, task, entries) {
  if (!entries.length) return;
  questionGridOpen = false;
  session = {
    mode,
    task,
    date: mode === 'today' ? new Date().toDateString() : undefined,
    cards: entries.map(entry => entry.problem),
    reasons: new Map(entries.map(({ problem, reason }) => [problem.title, reason])),
    index: 0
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
  let route = location.hash.slice(1);
  if (route === 'sprint') {
    history.replaceState(null, '', '#patterns');
    route = 'patterns';
  }
  let topic = null;
  if (route.startsWith('patterns/')) {
    try {
      const name = decodeURIComponent(route.slice('patterns/'.length));
      topic = topicMap.has(name) ? name : roadmapTopicForPattern.get(name) ?? null;
      if (topic && topic !== name) history.replaceState(null, '', topicRoute(topic));
    } catch {
      // Invalid encoded pattern names return to the library.
    }
    if (!topic) history.replaceState(null, '', '#patterns');
    route = 'patterns';
  }
  const page = ['overview', 'concurrency', 'patterns', 'review'].includes(route) ? route : 'overview';
  const changed = page !== activePage || topic !== activeTopic;
  if (changed && dialog.open) {
    pendingAttempt = null;
    dialog.close();
  }
  if (topic !== activeTopic) boardRecall = null;
  activeTopic = topic;
  for (const node of document.querySelectorAll('.page')) node.hidden = node.id !== page;
  for (const link of document.querySelectorAll('[data-page]')) {
    if (link.dataset.page === page) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  if (page === 'overview') updateDashboard();
  if (page === 'concurrency') renderConcurrency();
  if (page === 'patterns') {
    updateDashboard();
    renderPatterns();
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
  if (changed && (activePage || topic)) {
    notice('');
    reviewFeedback();
    window.scrollTo(0, 0);
    byId(topic ? 'pattern-board-title' : page + '-title').focus({ preventScroll: true });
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

function reviewPlan(topic) {
  const schedules = progress.recallSchedules();
  const ready = progress.dueCards(schedules).filter(card => !topic || card.topic === topic);
  const due = ready.filter(card => schedules.has(card.title));
  const newCards = ready.filter(card => !schedules.has(card.title));
  const topics = new Set();
  const firstOfEachTopic = newCards.filter(card => {
    if (topics.has(card.topic)) return false;
    topics.add(card.topic);
    return true;
  });
  const mixed = new Set(firstOfEachTopic);
  const cards = [...due, ...firstOfEachTopic, ...newCards.filter(card => !mixed.has(card))].slice(0, sessionSize);
  return { due, newCards, cards };
}

function refreshReviewSession() {
  if (session.mode === 'today' && session.task === 'review') return replaceReviewQueue(buildDailyPractice(progress).reviews);
  if (session.mode !== 'due') return false;
  const { due, newCards } = reviewPlan(session.topic);
  const eligible = new Set(session.dueOnly ? due : [...due, ...newCards]);
  const current = session.cards[session.index];
  const cards = session.cards.filter(card => eligible.has(card) || card.title === session.firstTitle);
  if (cards.length === session.cards.length) return false;
  session.cards = cards;
  session.index = Math.max(0, cards.indexOf(current));
  return true;
}

function studyTopic(topic, title, mode = 'browse', dueOnly = false) {
  questionGridOpen = false;
  const cards = topic ? topicMap.get(topic) : problems;
  const plan = mode === 'due' ? reviewPlan(topic) : null;
  let queue = plan ? (dueOnly ? plan.due.slice(0, sessionSize) : plan.cards) : cards;
  const first = mode === 'due' && title ? cards.find(card => card.title === title) : null;
  if (first) queue = [first, ...queue.filter(card => card !== first)].slice(0, sessionSize);
  session = {
    mode,
    topic,
    cards: queue,
    index: title ? Math.max(0, queue.findIndex(card => card.title === title)) : 0,
    size: queue.length,
    reasons: new Map(),
    dueOnly,
    firstTitle: first?.title
  };
  byId('review-pattern').value = topic;
  renderCard();
  showReview();
}

function isCodingTask() {
  return isPracticeQueue() && session.task === 'drills';
}

function renderDeckRecall() {
  const problem = currentStudyCard();
  if (!problem) return;
  session.recall = session.recall?.title === problem.title ? updateRecallChoice(session.recall)
    : startRecall(problem.title, progress.reviews[problem.title]);
  renderRecallControls(recallViews.deck, session.recall, { coding: isCodingTask() });
}

function renderCardProgress() {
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
  const problem = currentStudyCard();
  const concurrency = session.mode === 'concurrency';
  const practice = isPracticeQueue();
  const coding = isCodingTask();
  const taskLabel = concurrency ? (coding ? 'Concurrency drills' : 'Concurrency review') : coding ? 'Go practice' : 'Spaced recall';
  const backText = concurrency ? 'Back to Go concurrency' : 'Back to today’s practice';
  const backLink = byId('review-practice-back');
  backLink.href = concurrency ? '#concurrency' : '#overview';
  backLink.textContent = '← ' + backText;
  byId('neetcode-review-tools').hidden = concurrency;
  byId('review-sprint-bar').hidden = questionGridOpen || !practice;
  byId('review-sprint-info').textContent = practice ? taskLabel : '';
  byId('question-browser').hidden = !questionGridOpen;
  byId('study').hidden = questionGridOpen || !problem;
  byId('empty-study').hidden = questionGridOpen || Boolean(problem);
  if (questionGridOpen) {
    renderQuestionBrowser();
    return;
  }
  renderCardProgress();

  if (!problem) {
    const completed = practice || (session.mode === 'due' && session.size > 0);
    byId('empty-title').textContent = practice ? taskLabel + ' complete' : completed ? 'Review complete' : 'You’re caught up';
    byId('empty-copy').textContent = practice
      ? 'Your progress is saved. Go back to recalculate review and drill suggestions.'
      : completed ? 'You reviewed ' + quantity(session.size, 'card') + '. Browse the deck or start another batch.'
        : 'There are no cards due in this selection. You can still browse and practise.';
    byId('empty-action').textContent = practice ? backText : 'Browse cards';
    if (focus) byId('empty-action').focus();
    return;
  }
  const card = concurrency ? problem : flashcardDetails[problem.slug];
  byId('card-counter').textContent = practice || session.mode === 'due'
    ? quantity(session.cards.length, coding ? 'problem' : 'card') + ' left in this set'
    : 'Card ' + (session.index + 1) + ' of ' + session.cards.length;
  byId('front-copy').textContent = card.prompt;
  byId('card-sample').hidden = concurrency;
  byId('card-sample-input').textContent = card.sample ?? '';
  const taskNote = coding ? 'Try it in Go before using the hint or revealing the answer.' : '';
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
  if (session.mode === 'today' && session.task === 'review') refreshReviewSession();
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

  if (session.mode === 'today' && session.task === 'review') refreshReviewSession();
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

function resetBoardRecall(now = Date.now()) {
  const { title } = boardRecall;
  boardRecall = startRecall(title, progress.reviews[title], now);
  byId('board-recall-go-details').open = false;
}

function undoCardLog(button) {
  const { undoId, undoLog: kind, undoTitle: title } = button.dataset;
  const onBoard = activePage === 'patterns' && Boolean(activeTopic);
  const current = onBoard ? boardRecall?.title : currentStudyCard()?.title;
  const undoGroup = byId(onBoard ? 'board-undo-actions' : 'deck-undo-actions');
  if ((!onBoard && activePage !== 'review') || !undoGroup.contains(button) || !undoId || title !== current) return;
  const report = onBoard ? boardRecallFeedback : reviewFeedback;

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
    if (boardRecall?.title === title) resetBoardRecall();
    if (session.recall?.title === title) session.recall = null;
  }
  const restoredReview = undone && session.completed?.problem.title === title && restoreCompletedReview();
  if (onBoard) {
    if (restoredReview) renderCard();
    renderPatternBoard();
    const schedule = byId('board-recall-feedback').textContent;
    report(undone && schedule ? message + ' ' + schedule : message, !undone);
  } else {
    renderCard();
    report(message, !undone);
  }
  if (undone) updateDashboard();
  if (undone || button.hidden) byId(onBoard ? 'board-question-title' : 'card-title').focus({ preventScroll: true });
}

function useDeckRecall(action) {
  const problem = currentStudyCard();
  if (!problem || !session.recall) return;
  const current = updateRecallChoice(session.recall);
  const next = transitionRecall(current, action);
  if (next === current) return;
  if (!next.choice || next.choice === current.choice) {
    session.recall = next;
    if (action === 'restart') byId('go-details').open = false;
    renderDeckRecall();
    if (action === 'restart') byId(recallViews.deck.solid).focus({ preventScroll: true });
    return;
  }
  try {
    const { newAttempt, ...graded } = next;
    const review = progress.rate(problem.title, graded.choice, { newAttempt });
    session.recall = { ...graded, choice: review.choice };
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
    if (hasOutdatedChoice(boardRecall)) resetBoardRecall();
    if (hasOutdatedChoice(session.recall)) session.recall = null;
    restoredReview = restoreCompletedReview();
    if (restoredReview && activePage !== 'review') renderCard();
  }
  if (activePage !== 'review') refreshReviewSession();
  updateDashboard();
  if (progress.storageScope !== null && progress.leetcodeProfile && (!changes || changes.profile)) {
    if (document.activeElement !== byId('leetcode-username')) {
      byId('leetcode-username').value = progress.leetcodeProfile.username;
    }
    renderProfile();
    updateProfileButton();
  }
  if (activePage === 'patterns') renderPatterns();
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

  if (boardRecall) resetBoardRecall();
  session = { mode: 'browse', topic: '', cards: problems, index: 0 };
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
  if (activePage === 'concurrency') renderConcurrency();
  if (activePage === 'patterns' && activeTopic) {
    if (becameDue(schedules.get(boardRecall?.title))) resetBoardRecall(now);
    renderPatternBoard();
  }
  if (activePage === 'review' && questionGridOpen && progress.storageScope !== null) renderQuestionBrowser();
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
    renderMergedProgress({ history: changes });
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

for (const [name, cards] of topicMap) {
  const option = element('option', name + ' · ' + quantity(cards.length, 'question'));
  option.value = name;
  byId('review-pattern').append(option);
}

document.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (activePage === 'review' && !questionGridOpen && button.closest('#study')) recordStudyActivity();
  if (button.dataset.concurrencyRun) {
    const task = button.dataset.concurrencyRun;
    openPracticeSession('concurrency', task, progress.extraPractice()[task]);
  } else if (button.dataset.concurrencyProblem) {
    const problem = concurrencyByTitle.get(button.dataset.concurrencyProblem);
    openPracticeSession('concurrency', 'review', [{ problem }]);
  } else if (button.dataset.action === 'today-practice') {
    const { reviews, drill } = buildDailyPractice(progress);
    if (reviews.length) openPracticeSession('today', 'review', reviews);
    else if (drill) openPracticeSession('today', 'drills', [drill]);
  } else if (button.dataset.drillTopic) {
    studyTopic(button.dataset.drillTopic, button.dataset.startProblem, 'due');
  } else if (button.dataset.deckQuestion) {
    studyTopic(byId('review-pattern').value, button.dataset.deckQuestion);
    byId('card-title').focus({ preventScroll: true });
  } else if (button.dataset.boardQuestion) {
    selectBoardQuestion(button.dataset.boardQuestion);
  } else if (button.dataset.boardRecall) {
    useBoardRecall(button.dataset.boardRecall);
  } else if (button.dataset.undoLog) {
    if (event.detail <= 1) undoCardLog(button);
  } else if (button.dataset.action === 'review-due') {
    studyTopic(activePage === 'review' ? byId('review-pattern').value : '', null, 'due', true);
  } else if (button.dataset.problem) {
    const problem = problemMap.get(button.dataset.problem);
    studyTopic(problem.topic, problem.title);
  } else if (button.dataset.rating) {
    useDeckRecall(button.dataset.rating);
  }
});

byId('board-recall-next').addEventListener('click', () => {
  const cards = topicMap.get(activeTopic);
  const index = cards?.findIndex(problem => problem.title === boardRecall?.title);
  if (index >= 0 && cards[index + 1]) selectBoardQuestion(cards[index + 1].title);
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
byId('board-log-attempt').addEventListener('click', () => {
  if (activePage !== 'patterns' || !activeTopic) return;
  const problem = problemMap.get(boardRecall?.title);
  if (!problem) return;
  recordStudyActivity();
  openAttemptDialog(problem, 'board');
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
    if (source === 'board') {
      updateDashboard();
      renderPatternBoard();
      if (boardRecall?.title === title) boardRecallFeedback(feedback);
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
  if (event.key === ' ') {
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
