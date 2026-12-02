import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { gzipSync, gunzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

const root = path.resolve(import.meta.dirname, '..');
const DEFAULT_TARGET = '正文前端V1.99';
export function getEventInputs(target = DEFAULT_TARGET) {
  const data = path.join(root, 'src', target, 'phone/terminal/性斗学园脚本/momotalk/data');
  return ['events-source.json', 'event-overrides.ts', 'eventCatalog.ts'].map(f => path.join(data, f));
}
export const eventInputs = getEventInputs(DEFAULT_TARGET);
const require = createRequire(import.meta.url);
const ranks = ['', 'D', 'C', 'B', 'A', 'S', 'SS', 'SSS'];
const numberFields = ['minAffection', 'maxAffection', 'minDay'];
const keywordFields = ['timeKeywords', 'locationKeywords', 'relationIncludes'];
const branchKeys = ['A', 'B', 'C'];

function encodeIndex(events, characters) {
  const ids = new Map(events.map((event, row) => [event.id, row]));
  const words = new Set();
  for (const { conditions, locationLabel } of events) {
    for (const field of keywordFields) for (const keyword of conditions[field] ?? []) words.add(keyword);
    if (conditions.prereq?.branch) words.add(conditions.prereq.branch);
    if (locationLabel) words.add(locationLabel);
  }
  const dictionary = [...words].sort();
  const wordIds = new Map(dictionary.map((word, i) => [word, i]));
  const bytes = [1];
  function uint(n) {
    while (n >= 128) {
      bytes.push(128 | (n & 127));
      n = Math.floor(n / 128);
    }
    bytes.push(n);
  }
  function text(value) {
    uint(value.length);
    for (const byte of Buffer.from(value, 'utf16le')) bytes.push(byte);
  }
  uint(characters.length);
  characters.forEach(text);
  uint(dictionary.length);
  let previous = '';
  for (const word of dictionary) {
    let prefix = 0;
    while (prefix < word.length && previous[prefix] === word[prefix]) prefix++;
    uint(prefix);
    text(word.slice(prefix));
    previous = word;
  }
  uint(events.length);
  for (const event of events) {
    const c = event.conditions;
    const fields = [...numberFields, 'minRank', 'prereq', ...keywordFields];
    let flags = Number(event.kind === 'rumor') | ((c.gender === 'female' ? 1 : c.gender === 'male' ? 2 : 0) << 1);
    fields.forEach((field, i) => {
      if (c[field] !== undefined) flags |= 1 << (3 + i);
    });
    if (event.locationLabel) flags |= 1 << 11;
    for (const branch of event.branches) flags |= 1 << (12 + branchKeys.indexOf(branch.key));
    uint(characters.indexOf(event.character));
    uint(event.seq);
    bytes.push(flags & 255, flags >> 8);
    text(event.title);
    text(event.openingMessages[0]);
    for (const field of numberFields) {
      const n = c[field];
      if (n !== undefined) uint(n >= 0 ? 2 * n : -2 * n - 1);
    }
    if (c.minRank) uint(ranks.indexOf(c.minRank));
    if (c.prereq) {
      uint(ids.get(c.prereq.id));
      uint(c.prereq.branch === undefined ? 0 : wordIds.get(c.prereq.branch) + 1);
    }
    for (const field of keywordFields) {
      if (c[field] === undefined) continue;
      uint(c[field].length);
      for (const word of c[field]) uint(wordIds.get(word));
    }
    if (event.locationLabel) uint(wordIds.get(event.locationLabel));
  }
  return Buffer.from(bytes);
}

export function buildMomoEventChunks(target = DEFAULT_TARGET) {
  const inputs = getEventInputs(target);
  require('ts-node').register({
    transpileOnly: true,
    compilerOptions: { module: 'CommonJS', moduleResolution: 'Node' },
  });
  // Watch builds re-read the hand-authored overrides along with the source JSON.
  for (const file of inputs.slice(1)) delete require.cache[file];
  const { applyMomoEventOverrides, decodeMomoEventIndex } = require(inputs[2]);
  const source = JSON.parse(fs.readFileSync(inputs[0], 'utf8'));
  const events = applyMomoEventOverrides(source.events);
  const byCharacter = Map.groupBy(events, event => event.character);
  const characters = [...byCharacter.keys()];
  const index = encodeIndex(events, characters);
  const headers = decodeMomoEventIndex(index);
  const assets = new Map([['events.idx', index]]);
  const recovered = new Map();
  for (const [role, character] of characters.entries()) {
    const bytes = gzipSync(JSON.stringify(byCharacter.get(character)), { level: 9 });
    assets.set('roles/' + role + '.bin', bytes);
    for (const event of JSON.parse(gunzipSync(bytes))) recovered.set(event.id, event);
  }
  assert.equal(headers.length, events.length);
  assert.deepEqual(
    headers.map(row => recovered.get(row.id)),
    events,
  );
  headers.forEach((row, i) => {
    const { conditions, branches, openingMessages, character, seq, title, kind, locationLabel } = events[i];
    const { softConditionNote, ...indexedConditions } = conditions;
    assert.deepEqual(row, {
      id: events[i].id,
      character,
      seq,
      title,
      kind,
      locationLabel,
      conditions: indexedConditions,
      firstMessage: openingMessages[0],
      branchKeys: branches.map(branch => branch.key),
    });
    assert.equal(events[i].replyOptions.length, 4, row.id);
    assert.ok(
      events[i].replyOptions.some(option => option.intent === 'decline'),
      row.id,
    );
  });
  assert.ok(index.length <= 40000, 'MomoTalk index exceeds 40,000 bytes: ' + index.length);
  const hash = createHash('sha256');
  for (const bytes of assets.values()) hash.update(bytes);
  const directory = 'events/' + hash.digest('hex').slice(0, 12);
  console.info(
    `[MomoTalk] ${index.length} B index, ${characters.length} roles, ${events.length}/${events.length} verified`,
  );
  return { assets, directory, stats: source.stats };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const target = process.argv.find(arg => arg.startsWith('--frontend='))?.slice('--frontend='.length) ?? DEFAULT_TARGET;
  const { assets, directory } = buildMomoEventChunks(target);
  const destination = path.join(root, 'dist', target, 'phone', directory);
  fs.mkdirSync(path.join(destination, 'roles'), { recursive: true });
  for (const [file, bytes] of assets) fs.writeFileSync(path.join(destination, file), bytes);
}

export function localEventSource(target = DEFAULT_TARGET) {
  const { assets, directory } = buildMomoEventChunks(target);
  const published = path.join(root, 'dist', target, 'phone', directory);
  const read = fs.existsSync(path.join(published, 'events.idx'))
    ? name => fs.readFileSync(path.join(published, name))
    : name => assets.get(name);
  return {
    index: async () => read('events.idx'),
    role: async id => JSON.parse(gunzipSync(read('roles/' + id + '.bin'))),
  };
}
