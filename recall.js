const recallHour = 3_600_000;
const recallSteps = [168, 336, 720];
const recallChoices = Object.freeze({
  solid: { hours: recallSteps[0], label: 'Recalled it', strength: 0 },
  hard: { hours: 72, label: 'Needed a hint', strength: 1 },
  again: { hours: 24, label: 'Missed it', strength: 2 },
  retry: { hours: 6, label: 'Retry scheduled', strength: 3 }
});

function recallReviewChoice(review) {
  if (!review) return null;
  if (typeof review.choice === 'string' && Object.hasOwn(recallChoices, review.choice) &&
      (review.choice === 'retry' ? review.rating === 'again' : review.choice === review.rating)) {
    return review.choice;
  }
  return review.rating === 'again' && review.due - review.updatedAt === recallChoices.retry.hours * recallHour
    ? 'retry' : review.rating;
}

function buildRecallReview(choice, previous, now, { newAttempt = false } = {}) {
  const updatedAt = Math.max(now, (previous?.updatedAt ?? 0) + 1);
  const solid = choice === 'solid';
  let hours = recallChoices[choice].hours;
  let stage = 0;
  let due = updatedAt + hours * recallHour;
  if (solid && recallReviewChoice(previous) === 'solid') {
    stage = previous.stage ?? Math.max(0, recallSteps.indexOf(previous.days * 24));
    if (now >= previous.due) stage = Math.min(stage + 1, recallSteps.length - 1);
    hours = recallSteps[stage];
    due = !newAttempt && now < previous.due ? previous.due : updatedAt + hours * recallHour;
  }
  return {
    choice, due: Math.min(8_640_000_000_000_000, due), days: Math.ceil(hours / 24), solid,
    rating: choice === 'retry' ? 'again' : choice, updatedAt, ...(solid && { stage })
  };
}

function startRecall(title, review, now = Date.now()) {
  return { title, choice: review?.due > now ? recallReviewChoice(review) : null, aid: null };
}

function recallGradeEscalates(previous, next) {
  return recallChoices[next].strength > (recallChoices[previous]?.strength ?? -1);
}

function transitionRecall(state, action) {
  if (action === 'restart') {
    return state.choice ? { title: state.title, choice: null, aid: null, newAttempt: true } : state;
  }
  if (action === 'solid') return state.choice ? state : { ...state, choice: action };
  if (action === 'retry') return state.choice === 'retry' ? state : { ...state, choice: action };
  if (action !== 'hint' && action !== 'answer') return state;
  if (state.aid === action) return { ...state, aid: null };

  const evidence = action === 'hint' ? 'hard' : 'again';
  const choice = recallGradeEscalates(state.choice, evidence) ? evidence : state.choice;
  return { ...state, choice, aid: action };
}

function recallActionChangesGrade(state, action) {
  return transitionRecall({ ...state, aid: null }, action).choice !== state.choice;
}

function recallNeedsAttention(schedule, now) {
  return Boolean(schedule && (schedule.due <= now || (schedule.source === 'recall' && schedule.choice !== 'solid')));
}
