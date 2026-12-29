// Run with: node --test tests/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { itemId } from '../js/logic.js';
import { DEPTS, recognise } from '../js/departments.js';
import { WORDS, emojiOf } from '../js/emoji.js';

const emoji = (name, dept = '') => emojiOf({ name, dept });

const EXAMPLES = {
  '🥛': 'Latte, Latte di soia, Milch 1,5%, Hafermilch',
  '🥥': 'Latte di cocco, Kokosmilch',
  '🍎': 'Mele, Mela Golden, Äpfel',
  '🧃': 'Succo di mela, Apfelsaft',
  '🍞': 'Pane alle olive, Vollkornbrot, Broetchen',
  '🍪': 'Biscotti al cioccolato, Butterkekse',
  '🫛': 'Piselli surgelati, Piselli in scatola, Erbsen',
  '🍕': 'Pizza surgelata, Tiefkühlpizza, Pasta per la pizza',
  '🎁': 'Regalo per Anna, Carta da regalo, Geschenkpapier'
};
for (const [expected, names] of Object.entries(EXAMPLES)) {
  test(`${expected} ${names}`, () => {
    for (const name of names.split(', ')) assert.equal(emoji(name), expected, name);
  });
}

test('a cut, a shape or a bag takes the emoji of what is in it', () => {
  assert.equal(emoji('Filetto di salmone'), '🐟');
  assert.equal(emoji('Lachsfilet'), '🐟');
  assert.equal(emoji('Bistecca di pollo'), '🍗');
  assert.equal(emoji('Schweinefilet'), '🥩');
  assert.equal(emoji('Tomatensoße'), '🍅');
  assert.equal(emoji('Müllbeutel'), '🗑️');
  assert.equal(emoji('Carta igienica'), '🧻');
});

test('food for the body or for the dishwasher is no longer food', () => {
  assert.equal(emoji('Olio per capelli'), '🧴');
  assert.equal(emoji('Latte corpo'), '🧴');
  assert.equal(emoji('Sale per lavastoviglie'), '🍽️');
  assert.equal(emoji('Cibo per gatti'), '🐱');
});

test('without an emoji of its own, that of the department; for an unknown name, none', () => {
  assert.equal(emoji('Finocchi'), '🥬');
  assert.equal(emoji('Spinaci surgelati'), '🥬');
  assert.equal(emoji('Xyz'), '');
  assert.equal(emoji('Xyz', 'drinks'), '🥤');
  assert.equal(emoji('Latte', 'home'), '🥛');
});

test('an emoji written in the name is the only one', () => {
  for (const name of ['Latte 🥛', '🎂 Torta', 'Vino ❤️']) assert.equal(emoji(name), '', name);
  assert.equal(itemId('Latte 🥛'), itemId('Latte'));
});

test('every word in the table is one that the app recognises, and is there only once', () => {
  assert.ok(WORDS.length > 800);
  for (const [word] of WORDS) {
    const { sign, found } = recognise(word);
    assert.ok(sign === word || found.some((f) => f.word === word), `${word}: not in departments.js`);
  }
  assert.deepEqual(WORDS.map(([word]) => word).filter((word, i, all) => all.indexOf(word) !== i), []);
});

test('every line of the table begins with an emoji, and every department but the last has one', () => {
  for (const [word, sign] of WORDS) assert.match(sign, /^\p{Extended_Pictographic}/u, word);
  for (const [dept, { emoji: sign }] of Object.entries(DEPTS)) assert.equal(sign !== '', dept !== 'other', dept);
});
