const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const test = require('node:test');
const { runInNewContext } = require('node:vm');

const source = readFileSync(join(__dirname, '..', 'leetcode-profile.js'), 'utf8');
const start = Date.UTC(2026, 0, 1, 12);
const submissions = { submission: [{ title: 'Binary Search', titleSlug: 'binary-search', timestamp: '1767268800' }] };

function fixture() {
  let now = start;
  let calls = 0;
  let response;
  const storage = new Map();
  class Clock extends Date {
    static now() { return now; }
  }

  return {
    page: () => runInNewContext(source + '\n({ lookupLeetCodeSolves, lookupPublicLeetCodeProfile })', {
      AbortSignal,
      Date: Clock,
      localStorage: { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) },
      fetch: async () => { calls++; return response(); }
    }),
    use: fn => { response = fn; },
    time: value => { now = value; },
    calls: () => calls
  };
}

const limitedUntil = expected => error => error.code === 'RATE_LIMITED' && error.retryAt === expected;

function limitedResponse(retryAfter) {
  return new Response(null, { status: 429, headers: retryAfter ? { 'Retry-After': retryAfter } : {} });
}

test('a server-supplied delay blocks solve and profile calls across reloads', async () => {
  const { page, use, time, calls } = fixture();
  use(() => limitedResponse('120'));
  const resume = start + 120_000;
  await assert.rejects(page().lookupLeetCodeSolves('sample_user'), limitedUntil(resume));
  time(resume - 1);
  const reloaded = page();
  await assert.rejects(reloaded.lookupLeetCodeSolves('sample_user'), limitedUntil(resume));
  await assert.rejects(reloaded.lookupPublicLeetCodeProfile('sample_user'), limitedUntil(resume));
  assert.equal(calls(), 1);

  time(resume);
  use(() => Response.json(submissions));
  const [solve] = await reloaded.lookupLeetCodeSolves('sample_user');
  assert.equal(solve.titleSlug, 'binary-search');
  assert.equal(calls(), 2);
});

test('a 429 without exposed retry headers uses Alfa’s one-hour window', async () => {
  const { page, use, time, calls } = fixture();
  use(() => limitedResponse());
  const resume = start + 3_600_000;
  await assert.rejects(page().lookupLeetCodeSolves('sample_user'), limitedUntil(resume));
  time(start + 300_000);
  await assert.rejects(page().lookupLeetCodeSolves('sample_user'), limitedUntil(resume));
  assert.equal(calls(), 1);
});

test('Retry-After can give a date', async () => {
  const { page, use } = fixture();
  const resume = start + 7 * 60_000;
  use(() => limitedResponse(new Date(resume).toUTCString()));
  await assert.rejects(page().lookupLeetCodeSolves('sample_user'), limitedUntil(resume));
});
