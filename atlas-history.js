function deckProblemKey(titleOrSlug) {
  if (typeof titleOrSlug !== 'string') return '';
  const text = titleOrSlug.trim();
  const problemUrl = text.match(/^https?:\/\/(?:www\.)?leetcode\.com\/problems\/([^/?#]+)/i);
  return (problemUrl?.[1] ?? text)
    .replace(/^\d+\.\s+/, '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '');
}

function atlasDate(value) {
  if (typeof value !== 'string' || !value.trim()) return '';
  const milliseconds = Date.parse(value);
  return Number.isFinite(milliseconds) ? new Date(milliseconds).toISOString().slice(0, 10) : '';
}

function normalizeAtlasHistoryRow(record) {
  if (!record || typeof record !== 'object' || Array.isArray(record)) return null;
  const title = [record.title, record.name, record.titleSlug, record.slug]
    .find(value => typeof value === 'string' && deckProblemKey(value))?.trim();
  if (!title || title.length > 300) return null;

  const levels = ['Easy', 'Medium', 'Hard'];
  const difficulty = levels.find(level => level.toLowerCase() === String(record.difficulty ?? '').trim().toLowerCase()) ?? 'Unknown';
  const rawTopics = record.topics ?? record.topic;
  const topics = Array.isArray(rawTopics) ? rawTopics : typeof rawTopics === 'string' ? rawTopics.split(/[;,|]/) : [];
  const validTopics = [...new Set(topics.filter(topic => typeof topic === 'string').map(topic => topic.trim()).filter(Boolean))];
  const attempts = Number(record.attempts ?? 1);
  return {
    title,
    difficulty,
    topics: validTopics,
    solvedAt: atlasDate(record.solvedAt ?? record.date),
    reviewedAt: atlasDate(record.reviewedAt ?? record.lastReviewedAt),
    attempts: Number.isSafeInteger(attempts) && attempts > 0 ? attempts : 1
  };
}

function parseAtlasCsv(text) {
  const rows = [];
  let row = [];
  let value = '';
  let inQuotes = false;

  function finishRow() {
    row.push(value);
    if (row.some(field => field.trim() !== '')) rows.push(row);
    row = [];
    value = '';
  }

  for (let index = 0; index < text.length; index++) {
    const character = text[index];
    if (inQuotes) {
      if (character !== '"') value += character;
      else if (text[index + 1] === '"') {
        value += '"';
        index++;
      } else inQuotes = false;
    } else if (character === '"' && value.trim() === '') {
      value = '';
      inQuotes = true;
    } else if (character === ',') {
      row.push(value);
      value = '';
    } else if (character === '\r' || character === '\n') {
      finishRow();
      if (character === '\r' && text[index + 1] === '\n') index++;
    } else value += character;
  }

  if (inQuotes) throw new Error('A quoted value in the history CSV is missing its closing quote.');
  finishRow();

  const columns = new Map([
    ['title', 'title'], ['name', 'name'], ['problem', 'title'], ['slug', 'slug'],
    ['titleslug', 'titleSlug'], ['difficulty', 'difficulty'], ['topics', 'topics'],
    ['topic', 'topic'], ['solvedat', 'solvedAt'], ['date', 'date'],
    ['reviewedat', 'reviewedAt'], ['lastreviewedat', 'lastReviewedAt'], ['attempts', 'attempts']
  ]);
  const headers = rows.shift()?.map(header => columns.get(deckProblemKey(header))) ?? [];
  if (!headers.some(header => ['title', 'name', 'slug', 'titleSlug'].includes(header))) {
    throw new Error('Add a title, name, or slug column to your history CSV.');
  }

  return rows.map(fields => Object.fromEntries(
    headers.flatMap((header, index) => header ? [[header, fields[index] ?? '']] : [])
  ));
}

function parseAtlasHistory(text) {
  const input = text.trim();
  if (!input) throw new Error('Paste or select a JSON or CSV history file.');
  let records;
  let reviews;
  if (input.startsWith('[') || input.startsWith('{')) {
    let data;
    try {
      data = JSON.parse(input);
    } catch {
      throw new Error('Choose a valid Atlas history JSON file.');
    }
    records = Array.isArray(data) ? data : data?.records;
    reviews = data?.problemReviews;
  } else records = parseAtlasCsv(input);

  if (!Array.isArray(records)) throw new Error('Use a JSON list of solved problems or an Atlas export with records.');
  const history = records.map(record => {
    const normalized = normalizeAtlasHistoryRow(record);
    if (!normalized || !reviews || typeof reviews !== 'object') return normalized;
    const reviewKey = [record.title, record.difficulty, record.solvedAt]
      .map(value => String(value || '').trim().toLowerCase()).join('|');
    const reviewedAt = atlasDate(reviews[reviewKey]);
    if (reviewedAt > normalized.reviewedAt) normalized.reviewedAt = reviewedAt;
    return normalized;
  }).filter(Boolean);
  if (!history.length) throw new Error('No titled problems were found in this history.');
  return history;
}
