class PracticeProgress {
  #scope = null;
  #leetcodeSolves;
  #revertedLogs;
  static #format = 'recall-lab-progress';
  static #storageKey = 'recall-lab-progress-v4-tracks';
  static #version = 4;
  static #hour = 3_600_000;
  static #day = 24 * PracticeProgress.#hour;
  static #maxTimestamp = 8_640_000_000_000_000;
  static #ratings = new Set(['again', 'hard', 'solid']);
  static #ratingPriority = { again: 0, hard: 1, solid: 2 };
  static #outcomes = new Set(['solo', 'hinted', 'stuck']);
  static #attemptRecallDays = { stuck: 1, hinted: 3, solo: 7 };
  static #starMapGroups = [
    ['Foundations', [
      'Hash map / set', 'Prefix and suffix', 'String encoding', 'Two pointers',
      'Stack simulation', 'Fast / slow pointers', 'Matrix traversal', 'Math / geometry'
    ]],
    ['Core', [
      'Sliding window', 'Binary search', 'Ordered lookup', 'Pointer rewiring',
      'Linked list design', 'Tree DFS', 'Tree BFS', 'Interval merge', 'Sweep line', 'Expand around center'
    ]],
    ['Heap + graph', [
      'Heap / priority queue', 'Streaming heap', 'Backtracking', 'Grid traversal',
      'Graph traversal', 'Topological sort', 'Union find'
    ]],
    ['Advanced', [
      'Monotonic deque', 'Monotonic stack', 'Trie', 'Shortest path',
      '1-D dynamic programming', '2-D dynamic programming', 'Greedy choice', 'Bit tricks'
    ]],
    ['Expert', ['Bounded shortest path', 'Minimum spanning tree', 'Eulerian path', 'Interval DP']]
  ];

  constructor(problems, extraProblems = [], { onChange } = {}) {
    this.problems = problems;
    this.extraProblems = extraProblems;
    this.onChange = onChange;
    this.deckTitles = new Set(problems.map(problem => problem.title));
    this.titles = new Set([...this.deckTitles, ...extraProblems.map(problem => problem.title)]);
    this.atlasTitles = new Map();
    for (const { title, url } of problems) {
      this.atlasTitles.set(deckProblemKey(title), title);
      if (url) this.atlasTitles.set(deckProblemKey(url), title);
    }
    this.#restoreState(this.#readSaved());
  }

  get storageScope() {
    return this.#scope;
  }

  get linkedLeetCodeSolves() {
    const profile = this.leetcodeProfile;
    return profile ? this.#leetcodeSolves[profile.username.toLowerCase()] ?? [] : [];
  }

  get solveHistory() {
    return this.#mergeHistory(this.atlasHistory, this.linkedLeetCodeSolves).rows;
  }

  useStorageScope(scope) {
    if (scope !== null && (typeof scope !== 'string' || !scope.trim())) {
      throw new TypeError('Choose a valid progress storage scope.');
    }
    if (this.#scope === scope) return false;

    this.#scope = scope;
    this.#restoreState(this.#readSaved());
    return true;
  }

  recallSchedules() {
    const schedules = new Map(Object.entries(this.reviews).map(([title, review]) =>
      [title, { ...review, choice: recallReviewChoice(review), source: 'recall' }]));
    const latestAttempts = new Map();
    for (const attempt of this.attempts) {
      if (schedules.has(attempt.title)) continue;
      const previous = latestAttempts.get(attempt.title);
      if (!previous || PracticeProgress.#compareAttempts(attempt, previous) > 0) {
        latestAttempts.set(attempt.title, attempt);
      }
    }
    for (const [title, attempt] of latestAttempts) {
      schedules.set(title, PracticeProgress.#attemptSchedule(attempt));
    }
    return schedules;
  }

  static #attemptSchedule({ at, outcome }) {
    const days = PracticeProgress.#attemptRecallDays[outcome];
    return {
      due: Math.min(PracticeProgress.#maxTimestamp, at + days * PracticeProgress.#day),
      days,
      updatedAt: at,
      source: 'attempt'
    };
  }

  dueCards(schedules = this.recallSchedules(), now = Date.now()) {
    const due = problem => schedules.get(problem.title)?.due ?? Number.MAX_SAFE_INTEGER;
    return this.problems
      .filter(problem => !schedules.has(problem.title) || due(problem) <= now)
      .sort((left, right) => due(left) - due(right));
  }

  extraPractice(now = Date.now()) {
    const states = new Map(this.extraProblems.map(problem => {
      const review = this.reviews[problem.title] ?? null;
      return [problem.title, { reviewed: review !== null, solved: false, latestAttempt: null, review }];
    }));
    for (const attempt of this.attempts) {
      const state = states.get(attempt.title);
      if (!state) continue;
      if (attempt.outcome === 'solo') state.solved = true;
      if (!state.latestAttempt || PracticeProgress.#compareAttempts(attempt, state.latestAttempt) > 0) {
        state.latestAttempt = attempt;
      }
    }

    let reviewed = 0;
    let solved = 0;
    let due = 0;
    const candidates = [];
    for (const problem of this.extraProblems) {
      const state = states.get(problem.title);
      const { review, latestAttempt } = state;
      const schedule = review ?? (latestAttempt ? PracticeProgress.#attemptSchedule(latestAttempt) : null);
      if (state.reviewed) reviewed++;
      if (state.solved) solved++;

      if (schedule && schedule.due > now) continue;
      due++;
      candidates.push({
        problem,
        reason: schedule ? 'Spaced review is due.' : 'New concurrency card.',
        dueAt: schedule?.due ?? Infinity
      });
    }

    const review = candidates
      .sort((a, b) => a.dueAt - b.dueAt)
      .slice(0, 8).map(({ problem, reason }) => ({ problem, reason }));
    return { reviewed, solved, due, review, drills: this.#extraDrills(states, now), states };
  }

  #extraDrills(states, now) {
    const problems = this.extraProblems;
    const limit = 6;
    const trouble = [];
    for (const problem of problems) {
      const { latestAttempt, review } = states.get(problem.title);
      if (latestAttempt && latestAttempt.outcome !== 'solo' && now - latestAttempt.at <= 14 * PracticeProgress.#day) {
        trouble.push({ problem, priority: latestAttempt.outcome === 'stuck' ? 0 : 1, at: latestAttempt.at });
      }
      if (review && review.rating !== 'solid' && now - review.updatedAt <= 7 * PracticeProgress.#day) {
        trouble.push({ problem, priority: review.rating === 'again' ? 2 : 3, at: review.updatedAt });
      }
    }
    trouble.sort((a, b) => a.priority - b.priority || b.at - a.at);

    const selected = new Set();
    const focusPatterns = new Set();
    const drills = [];
    const add = (problem, reason) => {
      selected.add(problem.title);
      drills.push({ problem, reason });
    };

    for (const source of trouble) {
      if (drills.length === 3) break;
      if (focusPatterns.has(source.problem.pattern)) continue;
      focusPatterns.add(source.problem.pattern);

      const sibling = problems.find(problem => problem !== source.problem &&
        problem.pattern === source.problem.pattern && !selected.has(problem.title) && !states.get(problem.title).latestAttempt);
      if (sibling) add(sibling, 'Try a fresh drill using the same idea as ' + source.problem.title + '.');
      else if (!selected.has(source.problem.title)) {
        add(source.problem, source.priority < 2
          ? 'Retry this drill from a blank Go file after getting stuck or needing help.'
          : 'Apply the idea you struggled to recall by writing Go.');
      }
    }

    const attemptOf = problem => states.get(problem.title).latestAttempt;
    const rank = problem => !attemptOf(problem) ? 0 : attemptOf(problem).outcome === 'solo' ? 2 : 1;
    const remaining = problems.filter(problem => !selected.has(problem.title))
      .sort((a, b) => rank(a) - rank(b) || (attemptOf(a)?.at ?? 0) - (attemptOf(b)?.at ?? 0));
    for (const problem of remaining) {
      if (drills.length === limit) break;
      const previous = attemptOf(problem);
      add(problem, !previous ? 'Fresh Go practice.' : previous.outcome === 'solo'
        ? 'Rebuild this earlier solve from a blank Go file.' : 'Try this drill again and check the rough spots.');
    }
    return drills;
  }

  rate(title, choice, { day, newAttempt = false } = {}) {
    if (!this.titles.has(title) || typeof choice !== 'string' || !Object.hasOwn(recallChoices, choice)) {
      throw new Error('Choose a problem and a review rating.');
    }
    if (day !== undefined) PracticeProgress.#assertSprintDay(day);

    const state = this.#snapshot();
    const now = Date.now();
    const previous = state.reviews[title];
    if (!newAttempt && previous?.due > now && !recallGradeEscalates(recallReviewChoice(previous), choice)) {
      this.#restoreState(state);
      return previous;
    }
    const eventId = PracticeProgress.#eventId();
    const review = Object.freeze({ ...buildRecallReview(choice, previous, now, { newAttempt }), eventId });
    if (!state.sprint && day !== undefined) {
      state.sprint = Object.freeze({ day, startedAt: now, updatedAt: now });
    }

    state.reviews[title] = review;
    state.recallEvents.push(Object.freeze({
      id: eventId, title, rating: review.rating, at: review.updatedAt, choice,
      previous: previous ?? null, review
    }));
    this.#save(state);
    return review;
  }

  static #assertSprintDay(day) {
    if (!Number.isInteger(day) || day < 1 || day > 7) {
      throw new Error('Choose a sprint day from 1 to 7.');
    }
  }

  setSprintDay(day) {
    PracticeProgress.#assertSprintDay(day);
    const state = this.#snapshot();
    if (state.sprint?.day !== day) {
      const now = Date.now();
      state.sprint = Object.freeze({
        day,
        startedAt: state.sprint?.startedAt ?? now,
        updatedAt: Math.max(now, (state.sprint?.updatedAt ?? 0) + 1)
      });
    }
    this.#save(state);
    return state.sprint;
  }

  logAttempt(title, { outcome, minutes = null, explained = false }) {
    const attempt = this.#normalizeAttempt({
      id: PracticeProgress.#eventId(),
      title,
      outcome,
      minutes,
      explained,
      at: Date.now()
    });
    if (!attempt) throw new Error('Choose an outcome and enter a whole number of minutes or leave it blank.');

    const state = this.#snapshot();
    state.attempts.push(attempt);
    this.#save(state);
    return attempt;
  }

  latestLog(title, kind) {
    return PracticeProgress.#latestLog(this, title, kind);
  }

  undoLog(title, kind, expectedId) {
    const state = this.#snapshot();
    const log = PracticeProgress.#latestLog(state, title, kind);
    if (!log || log.id !== expectedId) {
      this.#restoreState(state);
      return false;
    }

    const { id } = log;
    const reversion = { kind, title, id };
    if (kind === 'recall') {
      const { due, rating, updatedAt } = state.reviews[title];
      Object.assign(reversion, {
        at: updatedAt, due, rating,
        previous: Object.hasOwn(log, 'previous') ? log.previous : PracticeProgress.#earlierRecall(state, log)
      });
    }
    this.#merge(state, { reviews: {}, attempts: [], revertedLogs: [this.#normalizeLogReversion(reversion)] });
    this.#save(state);
    return true;
  }

  static #latestLog(state, title, kind) {
    if (kind === 'attempt') {
      let latest = null;
      for (const attempt of state.attempts) {
        if (attempt.title === title && (!latest || PracticeProgress.#compareAttempts(attempt, latest) > 0)) latest = attempt;
      }
      return latest;
    }
    if (kind !== 'recall' || !Object.hasOwn(state.reviews, title)) return null;

    const review = state.reviews[title];
    const { updatedAt: at, rating, due, eventId } = review;
    const event = PracticeProgress.#recallEvent(state.recallEvents, title, review);
    return {
      ...event, id: eventId ?? event?.id ?? PracticeProgress.#legacyReviewId(at, rating, due),
      title, at, rating, choice: recallReviewChoice(review)
    };
  }

  static #recallEvent(events, title, { eventId, updatedAt, rating }) {
    return events.find(item => item.title === title &&
      (eventId ? item.id === eventId : item.at === updatedAt && item.rating === rating));
  }

  static #legacyReviewId(at, rating, due) {
    return ['legacy-review', at, rating, due].join(':');
  }

  static #earlierRecall(state, log) {
    const events = state.recallEvents.filter(event => event.title === log.title && event.at < log.at)
      .sort(PracticeProgress.#compareAttempts);
    let previous = null;
    for (const event of events) {
      if (previous?.updatedAt === event.at) continue;
      const review = event.review ?? buildRecallReview(event.choice ?? event.rating, previous, event.at);
      previous = { ...review, updatedAt: event.at, eventId: event.id };
    }
    return previous;
  }

  exportData() {
    return PracticeProgress.#serialize(this.#snapshot());
  }

  static #serialize({ leetcodeSolves, revertedLogs, ...state }) {
    return {
      format: PracticeProgress.#format,
      version: PracticeProgress.#version,
      exportedAt: new Date().toISOString(),
      ...state,
      ...(revertedLogs.length ? { revertedLogs } : {}),
      ...(Object.keys(leetcodeSolves).length ? { leetcodeSolves } : {})
    };
  }

  guestBackup() {
    const state = this.#readGuestSaved();
    if (!state || !(Object.keys(state.reviews).length || state.attempts.length || state.atlasHistory?.length ||
        state.leetcodeProfile || state.sprint || state.recallEvents?.length || state.revertedLogs?.length)) return null;
    return { format: PracticeProgress.#format, version: PracticeProgress.#version, ...state };
  }

  importAtlasHistory(rows) {
    const history = this.#normalizeHistory(rows);
    if (!history.length) throw new Error('No titled problems were found in this history.');
    const state = this.#snapshot();
    const merged = this.#mergeHistory(state.atlasHistory, history);
    state.atlasHistory = merged.rows;
    this.#save(state);
    return merged.changed;
  }

  saveLeetCodeProfile(snapshot, { refreshing } = {}) {
    const profile = PracticeProgress.#normalizeProfile(snapshot);
    if (!profile) throw new Error('The LeetCode profile did not include valid solve totals.');
    const state = this.#snapshot();
    const current = state.leetcodeProfile;
    if (refreshing && (current?.selectedAt !== refreshing.selectedAt ||
        current?.username.toLowerCase() !== refreshing.username.toLowerCase() ||
        profile.analyzedAt <= current.analyzedAt)) return null;
    if (current?.username.toLowerCase() === profile.username.toLowerCase()) {
      profile.selectedAt = current.selectedAt;
    }
    state.leetcodeProfile = profile;
    this.#save(state);
    return profile;
  }

  saveLeetCodeSolves(profile, rows) {
    const state = this.#snapshot();
    const username = profile.username.toLowerCase();
    const current = state.leetcodeProfile;
    if (!current || current.username.toLowerCase() !== username || current.selectedAt !== profile.selectedAt) return null;

    const history = this.#normalizeHistory(rows).filter(row => row.solvedAt);
    const changed = this.#mergeLeetCodeHistory(state.leetcodeSolves, username, history);
    if (changed) this.#save(state);
    return changed;
  }

  importData(data, { notify = true } = {}) {
    const incoming = this.#decode(data);
    if (!incoming) throw new Error('Choose a Recall Lab progress backup.');

    const state = this.#snapshot();
    const changes = this.#merge(state, incoming);
    this.#save(state, notify);
    return changes;
  }

  refreshFromStorage(key) {
    if (key !== this.#activeStorageKey) return null;
    const { changes } = this.reconcileCloudData(null);
    return Object.values(changes).some(Boolean) ? changes : null;
  }

  reconcileCloudData(data) {
    const incoming = data == null ? null : this.#decode(data);
    if (data != null && !incoming) throw new Error('Choose a Recall Lab progress backup.');

    const state = this.#currentState();
    const saved = this.#readSaved();
    const changes = saved ? this.#merge(state, saved) : {};
    const cloudChanges = incoming ? this.#merge(state, incoming) : {};
    if (Object.values(cloudChanges).some(Boolean)) this.#save(state, false);
    else if (Object.values(changes).some(Boolean)) this.#restoreState(state);

    for (const [field, count] of Object.entries(cloudChanges)) {
      changes[field] = (changes[field] ?? 0) + count;
    }
    return { snapshot: PracticeProgress.#serialize(state), changes };
  }

  metrics() {
    const soloByTitle = new Map();
    const goSolves = new Set();
    let attempts = 0;
    for (const attempt of this.attempts) {
      if (!this.deckTitles.has(attempt.title)) continue;
      attempts++;
      if (attempt.outcome === 'solo' || attempt.outcome === 'hinted') goSolves.add(attempt.title);
      if (attempt.outcome !== 'solo') continue;
      const evidence = soloByTitle.get(attempt.title) ?? {
        earliest: attempt.at,
        latest: attempt.at,
        explainedMinutes: Infinity
      };
      evidence.earliest = Math.min(evidence.earliest, attempt.at);
      evidence.latest = Math.max(evidence.latest, attempt.at);
      if (attempt.explained && attempt.minutes !== null) {
        evidence.explainedMinutes = Math.min(evidence.explainedMinutes, attempt.minutes);
      }
      soloByTitle.set(attempt.title, evidence);
    }

    const totals = { reviewed: 0, independent: 0, covered: 0, timed: 0, repeated: 0 };
    const patterns = new Map();
    const historicalKeys = new Set(this.solveHistory.map(record => deckProblemKey(record.title)));
    const historyMatches = new Set();
    const includeHistory = this.storageScope !== null;
    for (const { title, pattern, difficulty } of this.problems) {
      const counts = patterns.get(pattern) ?? { name: pattern, total: 0, solved: 0, reviewed: 0, independent: 0, timed: 0, historical: 0 };
      patterns.set(pattern, counts);
      counts.total++;
      const titleKey = deckProblemKey(title);
      const hasHistoricalSolve = historicalKeys.has(titleKey);
      if (goSolves.has(title) || (includeHistory && hasHistoricalSolve)) counts.solved++;
      if (hasHistoricalSolve) {
        counts.historical++;
        historyMatches.add(titleKey);
      }
      if (Object.hasOwn(this.reviews, title)) {
        counts.reviewed++;
        totals.reviewed++;
      }

      const evidence = soloByTitle.get(title);
      if (!evidence) continue;
      counts.independent++;
      totals.independent++;
      if (evidence.explainedMinutes <= (difficulty === 'Hard' ? 45 : 35)) {
        counts.timed++;
        totals.timed++;
      }
      if (evidence.latest - evidence.earliest >= PracticeProgress.#day) totals.repeated++;
    }

    const counts = [...patterns.values()];
    totals.covered = counts.filter(pattern => pattern.independent > 0).length;
    const starMap = PracticeProgress.#starMapGroups.map(([name, groupPatterns]) => {
      let total = 0;
      let independent = 0;
      let historical = 0;
      for (const pattern of groupPatterns) {
        const counts = patterns.get(pattern);
        if (!counts) continue;
        total += counts.total;
        independent += counts.independent;
        historical += counts.historical;
      }
      return { name, total, independent, historical };
    });

    return { ...totals, attempts, patterns: counts, starMap, historyMatches };
  }

  get #activeStorageKey() {
    return this.#scope === null ? PracticeProgress.#storageKey : PracticeProgress.#storageKey + ':account:' + this.#scope;
  }

  #readSaved() {
    return this.#scope === null ? this.#readGuestSaved() : this.#readStored(this.#activeStorageKey);
  }

  #readGuestSaved() {
    let saved = null;
    for (const key of [PracticeProgress.#storageKey, 'recall-lab-progress-v4', 'recall-lab-progress-v3', PracticeProgress.#format]) {
      const record = this.#readStored(key);
      if (!record) continue;
      if (saved) this.#merge(saved, record);
      else saved = record;
    }
    if (saved) return saved;

    try {
      const legacy = JSON.parse(localStorage.getItem('recall-reviews'));
      if (PracticeProgress.#isRecord(legacy)) {
        return { reviews: this.#normalizeReviews(legacy), attempts: [] };
      }
    } catch {
      return null;
    }
    return null;
  }

  #readStored(key) {
    try {
      return this.#decode(JSON.parse(localStorage.getItem(key)));
    } catch {
      return null;
    }
  }

  #currentState() {
    return {
      reviews: { ...this.reviews },
      attempts: [...this.attempts],
      atlasHistory: [...this.atlasHistory],
      leetcodeSolves: Object.assign(Object.create(null), this.#leetcodeSolves),
      leetcodeProfile: this.leetcodeProfile,
      sprint: this.sprint,
      recallEvents: [...this.recallEvents],
      revertedLogs: [...this.#revertedLogs]
    };
  }

  #snapshot() {
    const state = this.#currentState();
    const stored = this.#readSaved();
    if (stored) this.#merge(state, stored);
    return state;
  }

  #save(state, notify = true) {
    try {
      localStorage.setItem(this.#activeStorageKey, JSON.stringify({
        format: PracticeProgress.#format,
        version: PracticeProgress.#version,
        ...state
      }));
    } catch {
      throw new Error('This browser could not save your progress. Check that site storage is available and try again.');
    }

    this.#restoreState(state);
    if (notify) this.onChange?.();
  }

  #restoreState(state) {
    this.reviews = state?.reviews ?? {};
    this.attempts = state?.attempts ?? [];
    this.atlasHistory = state?.atlasHistory ?? [];
    this.#leetcodeSolves = state?.leetcodeSolves ?? Object.create(null);
    this.leetcodeProfile = state?.leetcodeProfile ?? null;
    this.sprint = state?.sprint ?? null;
    this.recallEvents = state?.recallEvents ?? [];
    this.#revertedLogs = state?.revertedLogs ?? [];
  }

  #decode(data) {
    if (!PracticeProgress.#isRecord(data) || data.format !== PracticeProgress.#format ||
        !PracticeProgress.#isRecord(data.reviews)) return null;

    if (![1, 2, 3, PracticeProgress.#version].includes(data.version)) return null;
    if (data.version !== 1 && !Array.isArray(data.attempts)) return null;

    const state = {
      reviews: this.#normalizeReviews(data.reviews),
      attempts: [],
      atlasHistory: [],
      leetcodeSolves: Object.create(null),
      leetcodeProfile: null,
      sprint: null,
      recallEvents: [],
      revertedLogs: []
    };
    this.#merge(state, {
      reviews: {},
      attempts: data.version === 1 ? [] : data.attempts.map(attempt => this.#normalizeAttempt(attempt)).filter(Boolean),
      atlasHistory: this.#normalizeHistory(data.atlasHistory),
      leetcodeProfile: PracticeProgress.#normalizeProfile(data.leetcodeProfile),
      sprint: PracticeProgress.#normalizeSprint(data.sprint),
      recallEvents: Array.isArray(data.recallEvents) ? data.recallEvents.map(event => this.#normalizeRecallEvent(event, state.reviews)).filter(Boolean) : [],
      revertedLogs: Array.isArray(data.revertedLogs) ? data.revertedLogs.map(log => this.#normalizeLogReversion(log)).filter(Boolean) : []
    });
    if (PracticeProgress.#isRecord(data.leetcodeSolves)) {
      for (const [username, rows] of Object.entries(data.leetcodeSolves)) {
        if (!/^[a-zA-Z0-9_-]{1,50}$/.test(username)) continue;
        const history = this.#normalizeHistory(rows).filter(row => row.solvedAt);
        this.#mergeLeetCodeHistory(state.leetcodeSolves, username.toLowerCase(), history);
      }
    }
    return state;
  }

  #normalizeHistory(rows) {
    if (!Array.isArray(rows)) return [];
    return rows.flatMap(input => {
      const row = normalizeAtlasHistoryRow(input);
      if (!row) return [];
      const title = this.atlasTitles.get(deckProblemKey(input.titleSlug ?? input.slug)) ??
        this.atlasTitles.get(deckProblemKey(row.title)) ?? row.title;
      return [{ ...row, title }];
    });
  }

  #mergeHistory(current, incoming) {
    if (!incoming.length) return { rows: current, changed: 0 };
    const byTitle = new Map(current.map(row => [deckProblemKey(row.title), row]));
    const changed = new Set();
    for (const row of incoming) {
      const key = deckProblemKey(row.title);
      const previous = byTitle.get(key);
      const combined = previous ? {
        ...previous,
        difficulty: row.difficulty !== 'Unknown' && (previous.difficulty === 'Unknown' || row.solvedAt > previous.solvedAt)
          ? row.difficulty : previous.difficulty,
        topics: [...new Set([...previous.topics, ...row.topics])],
        solvedAt: row.solvedAt > previous.solvedAt ? row.solvedAt : previous.solvedAt,
        reviewedAt: row.reviewedAt > previous.reviewedAt ? row.reviewedAt : previous.reviewedAt,
        attempts: Math.max(row.attempts, previous.attempts)
      } : row;
      if (!previous || JSON.stringify(previous) !== JSON.stringify(combined)) {
        byTitle.set(key, combined);
        changed.add(key);
      }
    }
    return { rows: [...byTitle.values()], changed: changed.size };
  }

  #mergeLeetCodeHistory(solves, username, incoming) {
    const merged = this.#mergeHistory(solves[username] ?? [], incoming);
    if (merged.changed) {
      solves[username] = merged.rows.sort((left, right) =>
        left.title < right.title ? -1 : left.title > right.title ? 1 : 0);
    }
    return merged.changed;
  }

  static #normalizeProfile(value) {
    if (!PracticeProgress.#isRecord(value) || typeof value.username !== 'string' ||
        !/^[a-zA-Z0-9_-]{1,50}$/.test(value.username) ||
        typeof value.analyzedAt !== 'string' || !Number.isFinite(Date.parse(value.analyzedAt)) ||
        !Array.isArray(value.stats)) return null;
    const stats = value.stats.filter(item => item && ['All', 'Easy', 'Medium', 'Hard'].includes(item.difficulty) &&
      Number.isSafeInteger(item.count) && item.count >= 0).map(({ difficulty, count }) => ({ difficulty, count }));
    if (!stats.length) return null;
    const skills = Array.isArray(value.skills) ? value.skills.filter(item => item && typeof item.tagName === 'string' &&
      Number.isSafeInteger(item.problemsSolved) && item.problemsSolved >= 0).map(item => ({
      tagName: item.tagName.slice(0, 100),
      tagSlug: typeof item.tagSlug === 'string' ? item.tagSlug.slice(0, 100) : '',
      problemsSolved: item.problemsSolved
    })) : [];
    return {
      username: value.username,
      ranking: Number.isSafeInteger(value.ranking) && value.ranking > 0 ? value.ranking : null,
      stats,
      skills,
      source: typeof value.source === 'string' ? value.source.slice(0, 100) : 'LeetCode',
      analyzedAt: new Date(value.analyzedAt).toISOString(),
      selectedAt: typeof value.selectedAt === 'string' && Number.isFinite(Date.parse(value.selectedAt))
        ? new Date(value.selectedAt).toISOString() : new Date(value.analyzedAt).toISOString()
    };
  }

  #normalizeReviews(reviews) {
    const normalized = {};
    for (const [title, review] of Object.entries(reviews)) {
      if (!this.titles.has(title)) continue;
      const saved = PracticeProgress.#normalizeReview(review);
      if (saved) normalized[title] = saved;
    }
    return normalized;
  }

  static #normalizeReview(review) {
    if (!PracticeProgress.#isRecord(review) || !PracticeProgress.#isTimestamp(review.due) ||
        !Number.isInteger(review.days) || review.days < 1) return null;

    const rating = PracticeProgress.#ratings.has(review.rating) ? review.rating : review.solid === true ? 'solid' : 'again';
    const updatedAt = PracticeProgress.#isTimestamp(review.updatedAt) && review.updatedAt > 0
      ? review.updatedAt
      : Math.max(0, review.due - review.days * PracticeProgress.#day);
    const choice = recallReviewChoice({ ...review, rating, updatedAt });
    const normalized = { due: review.due, days: review.days, solid: rating === 'solid', rating, updatedAt, choice };
    if (choice === 'solid' && Number.isInteger(review.stage) && review.stage >= 0 && review.stage <= 2) {
      normalized.stage = review.stage;
    }
    if (PracticeProgress.#isLogId(review.eventId)) normalized.eventId = review.eventId;
    return Object.freeze(normalized);
  }

  #normalizeLogReversion(log) {
    if (!PracticeProgress.#isRecord(log) || !this.titles.has(log.title) ||
        !PracticeProgress.#isLogId(log.id)) return null;
    const { kind, id, title, at, rating, due } = log;
    if (kind === 'attempt') return Object.freeze({ kind, id, title });
    if (kind !== 'recall' || !PracticeProgress.#isTimestamp(at) || !PracticeProgress.#isTimestamp(due) ||
        !PracticeProgress.#ratings.has(rating)) return null;
    const previous = PracticeProgress.#normalizeReview(log.previous);
    return Object.freeze({
      kind, id, title, at, due, rating, previous: previous?.updatedAt < at ? previous : null
    });
  }

  #normalizeAttempt(attempt) {
    if (!PracticeProgress.#isRecord(attempt)) return null;
    const { id, title, outcome, minutes, explained, at } = attempt;
    if (typeof id !== 'string' || id.length < 1 || id.length > 128 ||
        !this.titles.has(title) || !PracticeProgress.#outcomes.has(outcome) ||
        (minutes !== null && (!Number.isSafeInteger(minutes) || minutes < 1)) ||
        typeof explained !== 'boolean' || !PracticeProgress.#isTimestamp(at)) return null;
    return Object.freeze({ id, title, outcome, minutes, explained, at });
  }

  #normalizeRecallEvent(event, reviews) {
    if (!PracticeProgress.#isRecord(event)) return null;
    const { id, title, rating, at } = event;
    if (typeof id !== 'string' || id.length < 1 || id.length > 128 || !this.titles.has(title) ||
        !PracticeProgress.#ratings.has(rating) || !PracticeProgress.#isTimestamp(at)) return null;
    const review = reviews[title];
    const choice = typeof event.choice === 'string' && Object.hasOwn(recallChoices, event.choice)
      ? recallReviewChoice({ choice: event.choice, rating })
      : review?.updatedAt === at && review.rating === rating ? recallReviewChoice(review) : null;
    const previous = PracticeProgress.#normalizeReview(event.previous);
    const checkpoint = previous?.updatedAt < at ? { previous } : event.previous === null ? { previous: null } : {};
    const savedReview = PracticeProgress.#normalizeReview(event.review) ?? review;
    const schedule = savedReview?.eventId === id && savedReview.updatedAt === at && savedReview.rating === rating
      ? { review: savedReview } : {};
    return Object.freeze({ id, title, rating, at, ...(choice && { choice }), ...checkpoint, ...schedule });
  }

  static #normalizeSprint(sprint) {
    if (!PracticeProgress.#isRecord(sprint)) return null;
    const { day, startedAt, updatedAt } = sprint;
    if (!Number.isInteger(day) || day < 1 || day > 7 || !PracticeProgress.#isTimestamp(startedAt) ||
        !PracticeProgress.#isTimestamp(updatedAt) || startedAt === 0 || startedAt > updatedAt) return null;
    return Object.freeze({ day, startedAt, updatedAt });
  }

  static #mergeSprint(current, incoming) {
    if (!current || !incoming) return incoming ?? current;
    const startedAt = Math.min(current.startedAt, incoming.startedAt);
    const latest = incoming.updatedAt > current.updatedAt ||
      (incoming.updatedAt === current.updatedAt && incoming.day > current.day) ? incoming : current;
    return startedAt === latest.startedAt ? latest : Object.freeze({ ...latest, startedAt });
  }

  static #reversionKey(kind, title, id) {
    return JSON.stringify([kind, title, id]);
  }

  #mergeReversions(state, incoming) {
    const key = log => PracticeProgress.#reversionKey(log.kind, log.title, log.id);
    const logs = new Map(state.revertedLogs.map(log => [key(log), log]));
    let changes = 0;
    for (const log of incoming) {
      const logKey = key(log);
      const existing = logs.get(logKey);
      // Old clients can reconstruct different checkpoints from partial history.
      if (existing && JSON.stringify(existing) >= JSON.stringify(log)) continue;
      logs.set(logKey, log);
      changes++;
    }
    if (changes) state.revertedLogs = [...logs.keys()].sort().map(logKey => logs.get(logKey));
    return { logs, changes };
  }

  static #restoreReview(title, review, byTitle, events) {
    const reversions = byTitle.get(title);
    if (!reversions) return review;
    let current = review;
    while (current) {
      const id = current.eventId ?? PracticeProgress.#recallEvent(events, title, current)?.id;
      const matching = reversions.find(log => log.at === current.updatedAt && log.rating === current.rating &&
        (log.id === id || (!current.eventId && log.due === current.due)));
      if (!matching) break;
      current = matching.previous;
    }
    return current;
  }

  #merge(state, incoming) {
    const { logs, changes } = this.#mergeReversions(state, incoming.revertedLogs ?? []);
    const added = { reviews: 0, attempts: 0, history: 0, profile: 0, recallEvents: 0, sprint: 0, revertedLogs: changes };
    const isReverted = (kind, log) => logs.size && logs.has(PracticeProgress.#reversionKey(kind, log.title, log.id));
    const recallReversions = new Map();
    for (const log of state.revertedLogs) {
      if (log.kind !== 'recall') continue;
      if (!recallReversions.has(log.title)) recallReversions.set(log.title, []);
      recallReversions.get(log.title).push(log);
    }
    const incomingEvents = incoming.recallEvents ?? [];
    const recallReverted = event => isReverted('recall', event) ||
      (!Object.hasOwn(event, 'previous') && recallReversions.get(event.title)?.some(log =>
        log.at === event.at && log.rating === event.rating &&
        log.id === PracticeProgress.#legacyReviewId(log.at, log.rating, log.due)));
    if (changes) {
      const events = [...state.recallEvents, ...incomingEvents];
      for (const [title, review] of Object.entries(state.reviews)) {
        const restored = PracticeProgress.#restoreReview(title, review, recallReversions, events);
        if (restored === review) continue;
        if (restored) state.reviews[title] = restored;
        else delete state.reviews[title];
        added.reviews++;
      }
      const attempts = state.attempts.filter(log => !isReverted('attempt', log));
      const recallEvents = state.recallEvents.filter(log => !recallReverted(log));
      added.attempts = state.attempts.length - attempts.length;
      added.recallEvents = state.recallEvents.length - recallEvents.length;
      state.attempts = attempts;
      state.recallEvents = recallEvents;
    }
    for (const [title, rawReview] of Object.entries(incoming.reviews)) {
      const review = PracticeProgress.#restoreReview(title, rawReview, recallReversions, incomingEvents);
      const existing = state.reviews[title];
      if (review && (!existing || PracticeProgress.#compareReviews(review, existing) > 0)) {
        state.reviews[title] = review;
        added.reviews++;
      }
    }

    const ids = new Set(state.attempts.map(attempt => attempt.id));
    for (const attempt of incoming.attempts) {
      if (ids.has(attempt.id) || isReverted('attempt', attempt)) continue;
      ids.add(attempt.id);
      state.attempts.push(attempt);
      added.attempts++;
    }
    const recallIndices = new Map(state.recallEvents.map((event, index) => [event.id, index]));
    for (const event of incomingEvents) {
      if (recallReverted(event)) continue;
      const index = recallIndices.get(event.id);
      if (index !== undefined) {
        const existing = state.recallEvents[index];
        if (existing.title !== event.title || existing.rating !== event.rating || existing.at !== event.at) continue;
        const choice = !existing.choice && event.choice ? { choice: event.choice } : null;
        const checkpoint = !Object.hasOwn(existing, 'previous') && Object.hasOwn(event, 'previous')
          ? { previous: event.previous } : null;
        const schedule = !existing.review && event.review ? { review: event.review } : null;
        if (!choice && !checkpoint && !schedule) continue;
        state.recallEvents[index] = Object.freeze({ ...existing, ...choice, ...checkpoint, ...schedule });
      } else {
        recallIndices.set(event.id, state.recallEvents.length);
        state.recallEvents.push(event);
      }
      added.recallEvents++;
    }
    if (recallReversions.size) {
      for (const { title, review } of state.recallEvents) {
        if (!review || !recallReversions.has(title)) continue;
        const existing = state.reviews[title];
        if (existing && PracticeProgress.#compareReviews(review, existing) <= 0) continue;
        state.reviews[title] = review;
        added.reviews++;
      }
    }
    const sprint = PracticeProgress.#mergeSprint(state.sprint, incoming.sprint);
    if (sprint !== state.sprint) {
      state.sprint = sprint;
      added.sprint = 1;
    }
    if (incoming.atlasHistory?.length) {
      const merged = this.#mergeHistory(state.atlasHistory, incoming.atlasHistory);
      state.atlasHistory = merged.rows;
      added.history = merged.changed;
    }
    for (const [username, rows] of Object.entries(incoming.leetcodeSolves ?? {})) {
      added.history += this.#mergeLeetCodeHistory(state.leetcodeSolves, username, rows);
    }
    const profile = incoming.leetcodeProfile;
    const currentProfile = state.leetcodeProfile;
    if (profile && (!currentProfile || profile.selectedAt > currentProfile.selectedAt ||
        (profile.selectedAt === currentProfile.selectedAt &&
          (profile.analyzedAt > currentProfile.analyzedAt ||
            (profile.analyzedAt === currentProfile.analyzedAt && profile.username > currentProfile.username))))) {
      state.leetcodeProfile = profile;
      added.profile = 1;
    }
    return added;
  }

  static #eventId() {
    if (typeof globalThis.crypto.randomUUID === 'function') return globalThis.crypto.randomUUID();
    return Array.from(globalThis.crypto.getRandomValues(new Uint32Array(4)), part =>
      part.toString(16).padStart(8, '0')
    ).join('');
  }

  static #compareAttempts(left, right) {
    return left.at - right.at || (left.id < right.id ? -1 : left.id > right.id ? 1 : 0);
  }

  static #compareReviews(left, right) {
    return left.updatedAt - right.updatedAt || right.due - left.due ||
      PracticeProgress.#ratingPriority[right.rating] - PracticeProgress.#ratingPriority[left.rating] ||
      right.days - left.days || (left.stage ?? -1) - (right.stage ?? -1) ||
      Number((left.eventId ?? '') > (right.eventId ?? '')) - Number((left.eventId ?? '') < (right.eventId ?? ''));
  }

  static #isRecord(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }

  static #isLogId(value) {
    return typeof value === 'string' && value.length > 0 && value.length <= 128;
  }

  static #isTimestamp(value) {
    return Number.isSafeInteger(value) && value >= 0 && value <= PracticeProgress.#maxTimestamp;
  }
}
