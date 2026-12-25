const leetCodeApi = 'https://alfa-leetcode-api.onrender.com/';
const leetCodeDifficulties = ['All', 'Easy', 'Medium', 'Hard'];
const leetCodeUsernamePattern = /^[A-Za-z0-9_-]{1,50}$/;
const leetCodeCooldownKey = 'recall-lab-alfa-retry-at';
const leetCodeRateLimitWindow = 60 * 60 * 1000;
let leetCodeRetryAt = 0;

function leetCodeProfileError(code, message) {
  return Object.assign(new Error(message), { code });
}

function leetCodeCooldown() {
  try {
    const saved = Number(localStorage.getItem(leetCodeCooldownKey));
    if (Number.isSafeInteger(saved) && saved <= 8_640_000_000_000_000) {
      leetCodeRetryAt = Math.max(leetCodeRetryAt, saved);
    }
  } catch {
    // In-memory backoff also works when browser storage is unavailable.
  }
  return leetCodeRetryAt;
}

function pauseLeetCodeRequests(retryAfter, now = Date.now()) {
  const value = retryAfter?.trim() ?? '';
  const requested = /^\d{1,9}$/.test(value) ? now + Number(value) * 1000 : Date.parse(value);
  const retryAt = Number.isFinite(requested) ? Math.max(now + 1000, requested) : now + leetCodeRateLimitWindow;
  leetCodeRetryAt = Math.max(leetCodeCooldown(), retryAt);
  try {
    localStorage.setItem(leetCodeCooldownKey, String(leetCodeRetryAt));
  } catch {
    // The current page will still honor the delay.
  }
  return leetCodeRetryAt;
}

function leetCodeRateLimitError(retryAt) {
  const when = new Date(retryAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
  return Object.assign(leetCodeProfileError('RATE_LIMITED', 'The LeetCode feed is rate-limited. Next check after ' + when + '.'), { retryAt });
}

function validateLeetCodeUsername(value) {
  const username = typeof value === 'string' ? value.trim() : '';
  if (!leetCodeUsernamePattern.test(username)) {
    throw leetCodeProfileError('INVALID_USERNAME', 'Enter a LeetCode username using letters, numbers, hyphens, or underscores.');
  }
  return username;
}

function leetCodeCount(value) {
  if (typeof value !== 'number' && (typeof value !== 'string' || !/^\d+$/.test(value))) return null;
  const count = Number(value);
  return Number.isSafeInteger(count) && count >= 0 ? count : null;
}

function normalizeLeetCodeProfile({ username, ranking, stats, skills, source, analyzedAt }) {
  const counts = new Map();
  for (const stat of Array.isArray(stats) ? stats : []) {
    const count = leetCodeCount(stat?.count);
    if (leetCodeDifficulties.includes(stat?.difficulty) && count !== null) counts.set(stat.difficulty, count);
  }
  if (counts.size !== leetCodeDifficulties.length) {
    throw leetCodeProfileError('UNAVAILABLE', 'Public LeetCode solve counts are unavailable right now. Try again later.');
  }
  const tags = new Map();
  for (const skill of Array.isArray(skills) ? skills : []) {
    const tagName = typeof skill?.tagName === 'string' ? skill.tagName.trim() : '';
    const tagSlug = typeof skill?.tagSlug === 'string' ? skill.tagSlug.trim() : '';
    const problemsSolved = leetCodeCount(skill?.problemsSolved);
    if (!tagName || problemsSolved === null) continue;
    const key = (tagSlug || tagName).toLowerCase();
    if (problemsSolved >= (tags.get(key)?.problemsSolved ?? 0)) {
      tags.set(key, { tagName, tagSlug, problemsSolved });
    }
  }
  return {
    username,
    ranking: leetCodeCount(ranking) || null,
    stats: leetCodeDifficulties.map(difficulty => ({ difficulty, count: counts.get(difficulty) })),
    skills: [...tags.values()].sort((a, b) => b.problemsSolved - a.problemsSolved || a.tagName.localeCompare(b.tagName)),
    source,
    analyzedAt: analyzedAt ?? new Date().toISOString()
  };
}

async function fetchAlfaLeetCodeData(url, signal) {
  const retryAt = leetCodeCooldown();
  if (retryAt > Date.now()) throw leetCodeRateLimitError(retryAt);

  let response;
  try {
    response = await fetch(url, { signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
  } catch {
    const message = signal.aborted ? 'The LeetCode lookup timed out. Try again.'
      : 'Could not reach the public LeetCode lookup. Check your connection and try again.';
    throw leetCodeProfileError('UNAVAILABLE', message);
  }
  if (response.status === 429) {
    throw leetCodeRateLimitError(pauseLeetCodeRequests(response.headers.get('Retry-After')));
  }
  if (response.status === 404) {
    throw leetCodeProfileError('NOT_FOUND', 'No public LeetCode profile was found for that username.');
  }
  if (!response.ok) {
    throw leetCodeProfileError('UNAVAILABLE', 'The public LeetCode lookup is unavailable right now. Try again later.');
  }

  const payload = await response.json().catch(() => null);
  if (Array.isArray(payload?.errors)) {
    const missing = payload.errors.some(error => /(?:user|profile).*(?:not found|does not exist)|no such user/i.test(error?.message ?? ''));
    if (missing) throw leetCodeProfileError('NOT_FOUND', 'No public LeetCode profile was found for that username.');
    throw leetCodeProfileError('UNAVAILABLE', 'LeetCode did not return public stats. Try again later.');
  }
  if (!payload || typeof payload !== 'object') {
    throw leetCodeProfileError('UNAVAILABLE', 'LeetCode did not return public stats. Try again later.');
  }
  return payload.data ?? payload;
}

async function lookupPublicLeetCodeProfile(username) {
  const base = leetCodeApi + encodeURIComponent(username);
  const signal = AbortSignal.timeout(25_000);
  const [profile, skills] = await Promise.all([
    fetchAlfaLeetCodeData(base + '/profile', signal),
    fetchAlfaLeetCodeData(base + '/skill', signal).catch(() => null)
  ]);
  return normalizeLeetCodeProfile({
    username,
    ranking: profile.ranking,
    stats: [
      { difficulty: 'All', count: profile.totalSolved },
      { difficulty: 'Easy', count: profile.easySolved },
      { difficulty: 'Medium', count: profile.mediumSolved },
      { difficulty: 'Hard', count: profile.hardSolved }
    ],
    skills: ['fundamental', 'intermediate', 'advanced'].flatMap(group =>
      Array.isArray(skills?.[group]) ? skills[group] : []),
    source: 'Alfa LeetCode API'
  });
}

async function lookupLeetCodeProfile(value) {
  const username = validateLeetCodeUsername(value);
  if (['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) {
    const endpoint = './api/leetcode?username=' + encodeURIComponent(username);
    let response;
    try {
      response = await fetch(endpoint, { credentials: 'omit', signal: AbortSignal.timeout(38_000) });
    } catch {
      throw leetCodeProfileError('UNAVAILABLE', 'Could not reach the local LeetCode lookup. Try again.');
    }
    const payload = await response.json().catch(() => null);
    if (response.ok && payload?.profile) return normalizeLeetCodeProfile(payload.profile);
    if (payload?.code && typeof payload.error === 'string') {
      throw leetCodeProfileError(payload.code, payload.error);
    }
  }
  return lookupPublicLeetCodeProfile(username);
}

async function lookupLeetCodeSolves(value) {
  const username = validateLeetCodeUsername(value);
  const endpoint = leetCodeApi + encodeURIComponent(username) + '/acSubmission';
  const { submission } = await fetchAlfaLeetCodeData(endpoint, AbortSignal.timeout(25_000));
  if (!Array.isArray(submission)) {
    throw leetCodeProfileError('UNAVAILABLE', 'LeetCode did not return recent accepted submissions. Try again later.');
  }

  const solves = [];
  for (const row of submission) {
    const title = typeof row?.title === 'string' ? row.title.trim() : '';
    const titleSlug = typeof row?.titleSlug === 'string' ? row.titleSlug.trim() : '';
    if (!title || title.length > 300 || !/^[a-z0-9_-]{1,300}$/i.test(titleSlug)) continue;
    if (row.statusDisplay != null && String(row.statusDisplay).trim().toLowerCase() !== 'accepted') continue;
    const seconds = leetCodeCount(row.timestamp);
    if (!seconds) continue;
    const solvedAt = new Date(seconds * 1_000);
    if (Number.isFinite(solvedAt.getTime())) solves.push({ title, titleSlug, solvedAt: solvedAt.toISOString() });
  }
  return solves;
}

if (typeof module === 'object' && module.exports) {
  module.exports = {
    validateLeetCodeUsername, normalizeLeetCodeProfile, lookupPublicLeetCodeProfile, lookupLeetCodeSolves, leetCodeProfileError
  };
}
