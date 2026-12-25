const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const test = require('node:test');
const { runInNewContext } = require('node:vm');

const root = join(__dirname, '..');
const catalog = readFileSync(join(root, 'catalog.js'), 'utf8');
const cards = readFileSync(join(root, 'flashcards.js'), 'utf8');
const { problems, flashcardDetails } = runInNewContext(catalog + '\n' + cards + '\n({ problems, flashcardDetails })');

test('every catalog question has its own Go solution and explanation', () => {
  assert.equal(problems.length, 150);
  assert.deepEqual(Object.keys(flashcardDetails).sort(), Array.from(problems, ({ slug }) => slug).sort());

  const solutions = new Set();
  for (const { slug } of problems) {
    const card = flashcardDetails[slug];
    assert.ok(card.cue?.trim(), `Missing clue for ${slug}`);
    assert.ok(card.walkthrough?.trim(), `Missing walkthrough for ${slug}`);
    assert.ok(card.idea?.trim(), `Missing solution explanation for ${slug}`);
    assert.match(card.go, /^func\s/m, `Missing Go implementation for ${slug}`);
    solutions.add(card.go);
  }

  assert.equal(solutions.size, problems.length, 'Separate questions should not share a Go snippet');
});

test('two-pointer cards identify the algorithm for the selected question', () => {
  assert.match(flashcardDetails['two-sum-ii-input-array-is-sorted'].go, /\bfunc twoSum\(/);
  assert.match(flashcardDetails['container-with-most-water'].go, /\bfunc maxArea\(/);
  assert.match(flashcardDetails['trapping-rain-water'].go, /\bfunc trap\(/);
});
