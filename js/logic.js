// Pure functions: no page, no network. Tested in tests/logic.test.mjs.

const MAX_NAME = 80;

// "  latte di   soia " -> "Latte di soia"
export function cleanName(text) {
  const t = String(text ?? '').normalize('NFC').replace(/\s+/g, ' ').trim().slice(0, MAX_NAME).trim();
  return t.charAt(0).toLocaleUpperCase('it') + t.slice(1);
}

// The id of an item is its name without capitals, accents and punctuation, and it is also the id
// of its document in the database. So "Caffè", "caffe'" and "CAFFÈ" are one and the same item:
// a double cannot exist, not even if both phones add it at the same moment.
export function itemId(name) {
  return cleanName(name)
    .toLocaleLowerCase('it')
    .replace(/ß/g, 'ss')
    .normalize('NFD').replace(/\p{M}/gu, '')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-|-$/g, '');
}

// Every shop has its own list, and an item is in one of them. The first shop is the main one: it also has the
// items that nobody has put elsewhere. Without shops there is one list, and the answer is undefined.
export const shopOf = (item, shops) => shops.find((s) => s.id === item.shop) ?? shops[0];

// The name as it is written (dm stays dm). The id is for good: a shop can change its name and keep its items.
export function newShop(text, shops) {
  const name = shopName(text);
  let id = itemId(name);
  if (!id || shops.some((s) => itemId(s.name) === id)) return null;
  while (shops.some((s) => s.id === id)) id += '-2';
  return { id, name };
}
export const shopName = (text) => String(text ?? '').replace(/\s+/g, ' ').trim();

// Whose request an item is: whoever puts it on the list. But ticked less than an hour before, it was ticked by
// mistake, and it stays with whoever it was with, if with anybody: the items saved before the initials are nobody's.
const MISTAKE = 60 * 60 * 1000;
export const askedBy = (item, me, now) => (now - (item.boughtAt ?? 0) < MISTAKE && item.by) || me;

// Version 0.5.0 left them nobody's also when they were ticked and put back within the hour: they are of who ticked them.
export const unsigned = (items, me) =>
  items.filter((i) => i.needed && !i.by && i.boughtBy === me && i.since - i.boughtAt < MISTAKE);

// The people by their account, with the initial and the colour: the first to give a name has the first one.
export function whoIsWho(saved) {
  const people = Object.entries(saved).sort(([, a], [, b]) => a.at - b.at);
  return Object.fromEntries(people.map(([uid, { name }], i) =>
    [uid, { name, initial: [...name][0].toLocaleUpperCase('it'), tone: i % 2 ? 'second' : 'first' }]));
}

// Of these fields, the ones that differ from the item: only those are saved after an edit, so that
// what the other person has changed in the meantime stays.
export const changed = (item, fields) =>
  Object.fromEntries(Object.entries(fields).filter(([key, value]) => value !== item[key]));

export const byName = (a, b) => a.name.localeCompare(b.name, 'it', { sensitivity: 'base', numeric: true });

// The two parts of the list: to buy (latest added first) and already bought (by name).
// `held` keeps a just-ticked item where it was for a moment: { id: the item before the tick }.
export function sections(items, held = {}) {
  const inList = (i) => (held[i.id] ?? i).needed;
  return {
    toBuy: items.filter(inList).sort((a, b) => b.since - a.since || byName(a, b)),
    bought: items.filter((i) => !inList(i)).sort(byName)
  };
}

// "mele" and "mela", "uova" and "uovo": the same word but for its last vowels.
const stem = (word) => (word.length > 3 ? word.replace(/[aeiou]+$/, '') : word);

function closeness(id, typed) {
  if (id.startsWith(typed)) return 1;
  const words = id.split('-');
  const found = typed.split('-').every((t) => words.some((w) => w.startsWith(t) || stem(w) === stem(t)));
  if (found) return 2;
  return typed.startsWith(id + '-') ? 3 : 0; // "latte 2 litri" -> Latte
}

// While typing: the item with exactly this name, if there is one, and the similar ones.
export function search(items, text) {
  const typed = itemId(text);
  if (!typed) return { exact: null, similar: [] };
  const exact = items.find((i) => i.id === typed) ?? null;
  const similar = items
    .map((item) => ({ item, rank: closeness(item.id, typed) }))
    .filter((x) => x.rank > 0 && x.item !== exact)
    .sort((a, b) => a.rank - b.rank || byName(a.item, b.item))
    .map((x) => x.item);
  return { exact, similar };
}

// A list copied from Notes or Reminders, one item per line, without bullets, boxes and doubles.
export function parseLines(text) {
  const found = new Map();
  for (const line of String(text ?? '').split(/\r?\n/)) {
    const name = cleanName(line.replace(/^[\s\-–—*•◦‣☐☑☒✓✔○●◯]*(\[[ xX]?\])?\s*/u, ''));
    const id = itemId(name);
    if (id && !found.has(id)) found.set(id, { id, name });
  }
  return [...found.values()];
}
