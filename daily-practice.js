const dailyReviewLimit = 3;
const dailyReviewLeadDays = { solid: 0, hard: 1, again: 2, retry: 2, solo: 0, hinted: 1, stuck: 2 };
const dailyReviewReasons = {
  hard: 'You needed a hint last time.',
  again: 'You missed the last recall.',
  retry: 'Your short retry is due.',
  hinted: 'You needed help writing the Go solution.',
  stuck: 'You got stuck writing the Go solution.'
};

function buildDailyPractice(progress, now = Date.now()) {
  const date = new Date(now);
  const startOfDay = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const today = at => at >= startOfDay && at <= now;
  const reviewedToday = new Set();
  for (const { title, at } of progress.recallEvents) {
    if (progress.deckTitles.has(title) && today(at)) reviewedToday.add(title);
  }
  for (const [title, review] of Object.entries(progress.reviews)) {
    if (progress.deckTitles.has(title) && today(review.updatedAt)) reviewedToday.add(title);
  }
  const completedReviews = reviewedToday.size;
  const completedDrill = progress.attempts.some(({ title, at }) => progress.deckTitles.has(title) && today(at));
  const evidence = sprintEvidence(progress, now);
  const schedules = progress.recallSchedules();
  const due = [];
  let nextDue = null;
  for (const problem of progress.problems) {
    const schedule = schedules.get(problem.title);
    if (!schedule) continue;
    if (schedule.due > now) {
      nextDue = nextDue === null ? schedule.due : Math.min(nextDue, schedule.due);
      continue;
    }
    const result = schedule.source === 'recall' ? schedule.choice : evidence.latestAttempts.get(problem.title)?.outcome;
    due.push({
      problem,
      schedule,
      reason: dailyReviewReasons[result] ?? 'Spaced recall is due.',
      priorityDate: schedule.due - (dailyReviewLeadDays[result] ?? 0) * sprintDayMillis
    });
  }
  due.sort((a, b) => a.priorityDate - b.priorityDate || a.schedule.due - b.schedule.due ||
    a.problem.title.localeCompare(b.problem.title));
  const remaining = Math.max(0, dailyReviewLimit - completedReviews);
  const reviews = due.slice(0, remaining).map(({ problem, schedule, reason }) => ({ problem, schedule, reason }));
  const excluded = new Set([...reviewedToday, ...reviews.map(({ problem }) => problem.title)]);
  const drill = completedDrill || due.length > reviews.length ? null
    : chooseDailyDrill(progress.problems, evidence, excluded);
  return { dueCount: due.length, reviews, drill, nextDue, completedReviews, completedDrill };
}

function chooseDailyDrill(deck, { latestAttempts, codingGaps, recallGaps }, excluded) {
  const difficulty = { Easy: 0, Medium: 1, Hard: 2 };
  const available = deck.filter(({ title }) => !excluded.has(title) && latestAttempts.get(title)?.outcome !== 'solo')
    .sort((a, b) => Number(latestAttempts.has(a.title)) - Number(latestAttempts.has(b.title)) ||
      difficulty[a.difficulty] - difficulty[b.difficulty]);
  const gaps = [
    ...codingGaps.map(gap => ({ ...gap, source: 'go' })),
    ...recallGaps.map(gap => ({ ...gap, source: 'recall' }))
  ].sort((a, b) => b.weight - a.weight || b.at - a.at || a.pattern.localeCompare(b.pattern));
  for (const gap of gaps) {
    const sourceTitle = gap.problem.title;
    const original = available.find(problem => problem.title === sourceTitle);
    if (gap.source === 'go' && original) {
      const reason = latestAttempts.get(sourceTitle).outcome === 'stuck'
        ? 'Retry this from a blank Go file after getting stuck.'
        : 'Retry this from a blank Go file after needing help.';
      return { problem: original, reason };
    }
    const related = available.find(problem => problem.pattern === gap.pattern && problem.title !== sourceTitle);
    if (related) {
      const reason = gap.source === 'go' ? 'Practise the same pattern as ' + sourceTitle + ', where you needed help.'
        : 'Use the pattern you struggled to recall on ' + sourceTitle + '.';
      return { problem: related, reason };
    }
    if (original) return { problem: original, reason: 'Write Go for the pattern you struggled to recall.' };
  }
  const problem = available[0];
  if (!problem) return null;
  const reason = latestAttempts.has(problem.title) ? 'Revisit a Go problem you found difficult.'
    : 'Build fluency with a fresh Go problem.';
  return { problem, reason };
}
