const sprintDayPlan = [
  {
    title: 'Arrays, pointers, and windows',
    topics: 'Arrays and hashing, two pointers, sliding window',
    patterns: ['Hash map / set', 'Prefix and suffix', 'String encoding', 'Two pointers', 'Sliding window', 'Monotonic deque'],
    anchors: ['two-sum', '3sum', 'longest-substring-without-repeating-characters', 'product-of-array-except-self', 'container-with-most-water']
  },
  {
    title: 'Stacks, search, and linked lists',
    topics: 'Stacks, binary search, linked lists',
    patterns: ['Stack simulation', 'Monotonic stack', 'Binary search', 'Ordered lookup', 'Pointer rewiring', 'Fast / slow pointers', 'Linked list design'],
    anchors: ['daily-temperatures', 'koko-eating-bananas', 'reverse-linked-list', 'valid-parentheses', 'remove-nth-node-from-end-of-list']
  },
  {
    title: 'Trees, tries, and heaps',
    topics: 'Trees, tries, heaps',
    patterns: ['Tree DFS', 'Tree BFS', 'Trie', 'Heap / priority queue', 'Streaming heap'],
    anchors: ['validate-binary-search-tree', 'binary-tree-level-order-traversal', 'kth-largest-element-in-an-array', 'implement-trie-prefix-tree', 'diameter-of-binary-tree']
  },
  {
    title: 'Backtracking and graph traversal',
    topics: 'Backtracking, graphs',
    patterns: ['Backtracking', 'Grid traversal', 'Graph traversal', 'Topological sort', 'Union find'],
    anchors: ['subsets', 'number-of-islands', 'course-schedule', 'combination-sum', 'graph-valid-tree']
  },
  {
    title: 'Advanced graphs, greedy, and intervals',
    topics: 'Advanced graphs, greedy, intervals',
    patterns: ['Shortest path', 'Bounded shortest path', 'Minimum spanning tree', 'Eulerian path', 'Greedy choice', 'Interval merge', 'Sweep line'],
    anchors: ['network-delay-time', 'merge-intervals', 'jump-game', 'non-overlapping-intervals', 'gas-station']
  },
  {
    title: 'Dynamic programming',
    topics: '1-D dynamic programming, 2-D dynamic programming',
    patterns: ['1-D dynamic programming', '2-D dynamic programming', 'Expand around center', 'Interval DP'],
    anchors: ['coin-change', 'longest-common-subsequence', 'house-robber', 'longest-palindromic-substring', 'unique-paths']
  },
  {
    title: 'Math, bits, and a mixed mock',
    topics: 'Math and geometry, bit manipulation, 70-minute mock',
    patterns: ['Matrix traversal', 'Math / geometry', 'Bit tricks'],
    anchors: ['spiral-matrix', 'rotate-image', 'counting-bits', 'sum-of-two-integers', 'powx-n']
  }
];

const sprintDayOverrides = {
  'top-k-frequent-elements': 1,
  'best-time-to-buy-and-sell-stock': 1,
  'copy-list-with-random-pointer': 2,
  'generate-parentheses': 2,
  'merge-k-sorted-lists': 2,
  'alien-dictionary': 5
};

const sprintProblemsBySlug = new Map(problems.map(problem => [problem.url.split('/').at(-2), problem]));
const sprintDays = sprintDayPlan.map(({ title, topics, patterns, anchors }, index) => {
  const number = index + 1;
  const cards = [...sprintProblemsBySlug].filter(([slug, problem]) => {
    const moved = sprintDayOverrides[slug];
    return moved ? moved === number : patterns.includes(problem.pattern);
  }).map(([, problem]) => problem);
  return { number, title, topics, cards, anchors: anchors.map(slug => sprintProblemsBySlug.get(slug)) };
});

const sprintDayByTitle = new Map(sprintDays.flatMap(day => day.cards.map(problem => [problem.title, day.number])));
const sprintDayMillis = 86_400_000;

function sprintEvidence(progress, now) {
  const startedAt = progress.sprint?.startedAt ?? Infinity;
  const covered = new Set();
  const latestAttempts = new Map();
  const recentMisses = new Map();

  for (const [title, review] of Object.entries(progress.reviews)) {
    if (review.updatedAt >= startedAt) covered.add(title);
  }
  for (const event of progress.recallEvents ?? []) {
    if (event.at >= startedAt) covered.add(event.title);
    if (event.rating === 'again' && now - event.at <= 7 * sprintDayMillis) {
      recentMisses.set(event.title, (recentMisses.get(event.title) ?? 0) + 1);
    }
  }
  for (const attempt of progress.attempts) {
    if (attempt.at >= startedAt) covered.add(attempt.title);
    if (attempt.at >= (latestAttempts.get(attempt.title)?.at ?? 0)) latestAttempts.set(attempt.title, attempt);
  }

  const recallGaps = new Map();
  const codingGaps = new Map();
  function recordGap(gaps, problem, weight, at) {
    const gap = gaps.get(problem.pattern) ?? { pattern: problem.pattern, weight: 0, at: 0, problem };
    gap.weight += weight;
    if (at >= gap.at) {
      gap.at = at;
      gap.problem = problem;
    }
    gaps.set(problem.pattern, gap);
  }

  for (const problem of problems) {
    const review = progress.reviews[problem.title];
    if (review && review.rating !== 'solid' && now - review.updatedAt <= 7 * sprintDayMillis) {
      const weight = review.rating === 'again' ? 3 + Math.min(recentMisses.get(problem.title) ?? 0, 2) : 1;
      recordGap(recallGaps, problem, weight, review.updatedAt);
    }
    const attempt = latestAttempts.get(problem.title);
    if (attempt && attempt.outcome !== 'solo' && now - attempt.at <= 14 * sprintDayMillis) {
      recordGap(codingGaps, problem, attempt.outcome === 'stuck' ? 3 : 2, attempt.at);
    }
  }
  const strongestFirst = (a, b) => b.weight - a.weight || b.at - a.at;
  return {
    covered,
    latestAttempts,
    recentMisses,
    recallGaps: [...recallGaps.values()].sort(strongestFirst),
    codingGaps: [...codingGaps.values()].sort(strongestFirst)
  };
}

function sprintReviewCards(day, evidence, reviews, now) {
  const limit = 12;
  const overdue = problems.flatMap(problem => {
    const review = reviews[problem.title];
    if (!review) return [];
    const recentMiss = review.rating === 'again' && now - review.updatedAt <= 2 * sprintDayMillis;
    if (!recentMiss && review.due > now) return [];
    const reason = recentMiss ? 'Missed recently. Recall the approach again.'
      : review.rating === 'hard' ? 'Due for review after you needed a hint.'
        : 'Spaced review is due.';
    const priority = recentMiss ? 3 + Math.min(evidence.recentMisses.get(problem.title) ?? 0, 2)
      : review.rating === 'hard' ? 2 : 1;
    return [{ problem, reason, priority, due: review.due }];
  }).sort((a, b) => b.priority - a.priority || a.due - b.due);

  const newCards = day.cards.filter(problem => !reviews[problem.title])
    .sort((a, b) => Number(evidence.covered.has(a.title)) - Number(evidence.covered.has(b.title)))
    .map(problem => ({ problem, reason: 'New flashcard for Day ' + day.number + '.' }));
  const reserved = Math.min(3, newCards.length);
  return [...overdue.slice(0, limit - reserved), ...newCards].slice(0, limit);
}

function sprintDrills(day, evidence) {
  const { latestAttempts, codingGaps, recallGaps } = evidence;
  const limit = 6;
  const difficulty = { Easy: 0, Medium: 1, Hard: 2 };
  const rank = problem => {
    const attempt = latestAttempts.get(problem.title);
    return !attempt ? 0 : attempt.outcome === 'solo' ? 2 : 1;
  };
  const compare = (a, b) => rank(a) - rank(b) ||
    (latestAttempts.get(a.title)?.at ?? 0) - (latestAttempts.get(b.title)?.at ?? 0) ||
    difficulty[a.difficulty] - difficulty[b.difficulty];
  const drills = [];
  const selected = new Set();
  const add = (problem, reason) => {
    selected.add(problem.title);
    drills.push({ problem, reason });
  };

  const weakPatterns = new Set();
  const gaps = [
    ...codingGaps.map(gap => ({ ...gap, kind: 'coding' })),
    ...recallGaps.map(gap => ({ ...gap, kind: 'recall' }))
  ];
  for (const gap of gaps) {
    if (drills.length === 3) break;
    if (weakPatterns.has(gap.pattern)) continue;
    weakPatterns.add(gap.pattern);
    const candidates = problems.filter(problem => problem.pattern === gap.pattern && !selected.has(problem.title))
      .sort(compare);
    const problem = candidates.find(item => rank(item) < 2);
    if (!problem) continue;
    const source = gap.problem.title;
    const reason = gap.kind === 'coding'
      ? problem.title === source ? 'Retry this Go problem after needing help.' : 'Practise the same Go pattern after needing help on ' + source + '.'
      : problem.title === source ? 'Apply the pattern you struggled to recall.' : 'Apply the pattern that was hard to recall on ' + source + '.';
    add(problem, reason);
  }

  const readyDays = sprintDays.slice(0, day.number).reverse();
  const practicePool = readyDays.flatMap(item => item.cards)
    .filter(problem => !selected.has(problem.title)).sort(compare);
  for (const problem of practicePool) {
    if (drills.length === limit) break;
    const practiceDay = sprintDayByTitle.get(problem.title);
    const reason = rank(problem) === 0 ? 'Fresh Go practice from Day ' + practiceDay + '.'
      : rank(problem) === 1 ? 'Retry a Go problem you found difficult.' : 'Repeat this solo solve from a blank editor.';
    add(problem, reason);
  }
  return drills;
}

function sprintMockCards(day, evidence, reviews) {
  if (day.number !== 7) return [];
  const available = problems.filter(problem => problem.difficulty === 'Medium' && !evidence.latestAttempts.has(problem.title))
    .sort((a, b) => Number(Boolean(reviews[a.title])) - Number(Boolean(reviews[b.title])));
  const first = available[0];
  if (!first) return [];
  const second = available.find(problem => problem.pattern !== first.pattern &&
    sprintDayByTitle.get(problem.title) !== sprintDayByTitle.get(first.title))
    ?? available.find(problem => problem.pattern !== first.pattern);
  return second ? [first, second] : [first];
}

function buildSprintDay(dayNumber, progress, now = Date.now()) {
  const day = sprintDays[dayNumber - 1] ?? sprintDays[0];
  const evidence = sprintEvidence(progress, now);
  const remaining = day.cards.filter(problem => !evidence.covered.has(problem.title));
  const { codingGaps, recallGaps } = evidence;
  const signals = [];
  if (recallGaps.length) signals.push('Recall focus: ' + recallGaps[0].pattern + '. Say the clue and key step before you reveal the answer.');
  if (codingGaps.length) signals.push('Go practice focus: ' + codingGaps[0].pattern + '. Try a related problem from a blank editor.');
  return {
    day,
    covered: day.cards.length - remaining.length,
    totalCovered: problems.filter(problem => evidence.covered.has(problem.title)).length,
    remaining,
    review: sprintReviewCards(day, evidence, progress.reviews, now),
    drills: sprintDrills(day, evidence),
    mock: sprintMockCards(day, evidence, progress.reviews),
    focus: signals.join(' ') || 'Start with recall, then code the anchor problems before opening the guided cards.'
  };
}
