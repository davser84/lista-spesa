// Run with: node --test tests/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanName, itemId, changed, sections, search, parseLines, shopOf, newShop, askedBy, unsigned, whoIsWho } from '../js/logic.js';

const item = (name, needed = false, since = 0) => ({ id: itemId(name), name, note: '', needed, since });
const names = (list) => list.map((i) => i.name);

test('names are tidied up', () => {
  assert.equal(cleanName('  latte di   soia '), 'Latte di soia');
  assert.equal(cleanName('èclair'), 'Èclair');
  assert.equal(cleanName('   '), '');
  assert.equal(cleanName('a'.repeat(200)).length, 80);
});

test('the same thing written differently has the same id', () => {
  for (const same of [['Caffè', "caffe'", 'CAFFÈ', ' caffé '], ['Weißbrot', 'weissbrot'], ['Käse', 'kase'], ['Latte 1,5%', 'latte 1.5 %']]) {
    assert.equal(new Set(same.map(itemId)).size, 1, same.join(' / '));
  }
  assert.notEqual(itemId('Latte'), itemId('Latte di soia'));
  assert.notEqual(itemId('Pesce'), itemId('Pesca'));
});

test('an id is always a valid document name', () => {
  assert.equal(itemId('!!!'), '');
  assert.equal(itemId('..'), '');
  assert.equal(itemId('__x__'), 'x');
  assert.equal(itemId('olio/aceto'), 'olio-aceto');
});

test('an edit saves only what has changed', () => {
  const milk = { ...item('Latte', true), note: '2 litri', dept: '' };
  assert.deepEqual(changed(milk, { name: 'Latte', note: '3 litri', dept: '' }), { note: '3 litri' });
  assert.deepEqual(changed(milk, { name: 'LATTE', note: '', dept: 'altro' }), { name: 'LATTE', note: '', dept: 'altro' });
  assert.deepEqual(changed(milk, { name: 'Latte', note: '2 litri', dept: '' }), {});
});

test('to buy: latest first; bought: by name', () => {
  const list = [item('Zucchine'), item('Aceto'), item('Latte', true, 10), item('Pane', true, 20), item('Èclair')];
  const { toBuy, bought } = sections(list);
  assert.deepEqual(names(toBuy), ['Pane', 'Latte']);
  assert.deepEqual(names(bought), ['Aceto', 'Èclair', 'Zucchine']);
});

test('a just-ticked item stays where it was while held', () => {
  const { toBuy, bought } = sections([item('Latte', false, 10)], { latte: item('Latte', true, 10) });
  assert.deepEqual(names(toBuy), ['Latte']);
  assert.deepEqual(names(bought), []);
});

test('search finds the exact item and the similar ones', () => {
  const list = [item('Latte'), item('Latte di soia', true), item('Cioccolato al latte'), item('Mela'), item('Uova'), item('Pane')];
  assert.equal(search(list, 'LATTE').exact.name, 'Latte');
  assert.deepEqual(names(search(list, 'latte').similar), ['Latte di soia', 'Cioccolato al latte']);
  assert.equal(search(list, 'lat').exact, null);
  assert.deepEqual(names(search(list, 'soia').similar), ['Latte di soia']);
  assert.deepEqual(names(search(list, 'mele').similar), ['Mela']);
  assert.deepEqual(names(search(list, 'uovo').similar), ['Uova']);
  assert.deepEqual(names(search(list, 'latte 2 litri').similar), ['Latte']);
  assert.deepEqual(search(list, 'burro'), { exact: null, similar: [] });
  assert.deepEqual(search(list, ' '), { exact: null, similar: [] });
});

test('a pasted list loses bullets, boxes and doubles', () => {
  const text = '- [ ] Latte\r\n- [x] pane\n• Mele\n☐ Uova\n\nlatte\n*  Caffè  ';
  assert.deepEqual(names(parseLines(text)), ['Latte', 'Pane', 'Mele', 'Uova', 'Caffè']);
  assert.equal(parseLines('Latte').length, 1);
});

const SHOPS = [{ id: 'lidl', name: 'Lidl' }, { id: 'dm', name: 'dm' }];

test('an item is in its shop; without one, or in a shop that is gone, in the main one', () => {
  assert.equal(shopOf({ shop: 'dm' }, SHOPS).name, 'dm');
  assert.equal(shopOf({ shop: '' }, SHOPS).name, 'Lidl');
  assert.equal(shopOf({}, SHOPS).name, 'Lidl');
  assert.equal(shopOf({ shop: 'rewe' }, SHOPS).name, 'Lidl');
  assert.equal(shopOf({ shop: 'dm' }, []), undefined);
});

test('a new shop keeps its name as written, and there cannot be two alike', () => {
  assert.deepEqual(newShop('  Me.Ta. ', SHOPS), { id: 'me-ta', name: 'Me.Ta.' });
  assert.deepEqual(newShop('dm', [SHOPS[0]]), { id: 'dm', name: 'dm' });
  assert.equal(newShop('LIDL', SHOPS), null);
  assert.equal(newShop(' . ', SHOPS), null);
  // dm has another name now, so its id is taken but its name is free
  assert.deepEqual(newShop('dm', [{ id: 'dm', name: 'Drogerie' }]), { id: 'dm-2', name: 'dm' });
});

test('an item is from whoever puts it on the list, unless it had just been ticked by mistake', () => {
  const now = Date.now();
  const minutes = (n) => now - n * 60 * 1000;
  assert.equal(askedBy({ isNew: true }, 'me', now), 'me');
  assert.equal(askedBy({ by: 'you', boughtAt: minutes(7 * 24 * 60) }, 'me', now), 'me');
  assert.equal(askedBy({ by: 'you', boughtAt: minutes(61) }, 'me', now), 'me');
  assert.equal(askedBy({ by: 'you', boughtAt: minutes(59) }, 'me', now), 'you');
  assert.equal(askedBy({ by: 'you', boughtAt: minutes(-2) }, 'me', now), 'you', 'the clock of the other phone is two minutes ahead');
  assert.equal(askedBy({ by: '', boughtAt: minutes(1) }, 'me', now), 'me', 'it was nobody’s: nothing to keep');
  assert.equal(askedBy({ by: '', boughtAt: 0 }, 'me', now), 'me', 'saved before the initials');
});

test('what version 0.5.0 left without an initial is of who had ticked it', () => {
  const hour = 60 * 60 * 1000;
  const left = { id: 'latte', needed: true, by: '', boughtBy: 'me', boughtAt: 1000, since: 1000 + hour / 60 };
  assert.deepEqual(unsigned([left], 'me'), [left]);
  for (const other of [{ by: 'you' }, { boughtBy: 'you' }, { boughtBy: '', boughtAt: 0 }, { needed: false }, { since: 1000 + 2 * hour }]) {
    assert.deepEqual(unsigned([{ ...left, ...other }], 'me'), [], JSON.stringify(other));
  }
});

test('the first to give a name has the first colour, on both phones', () => {
  assert.deepEqual(whoIsWho({}), {});
  assert.deepEqual(whoIsWho({ b: { name: 'Èlia', at: 2 }, a: { name: 'zoe', at: 1 } }), {
    a: { name: 'zoe', initial: 'Z', tone: 'first' }, b: { name: 'Èlia', initial: 'È', tone: 'second' }
  });
});
