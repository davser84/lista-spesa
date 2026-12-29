// Run with: node --test tests/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEPTS, DEFAULT_ORDER, fullOrder, guessDept, deptOf, byDept } from '../js/departments.js';

const EXAMPLES = {
  produce: 'Mele, Patate dolci, Pomodorini, Funghi champignon, Äpfel, Süßkartoffeln, Rote Paprika',
  bakery: 'Pane integrale, Panini per hamburger, Piadine, Vollkornbrot, Brötchen, Broetchen',
  meat: 'Bistecche, Petto di pollo, Salmone affumicato, Prosciutto crudo, Hackfleisch, Hähnchenbrust, Leberkäse',
  dairy: 'Latte, Latte di soia, Uova, Yogurt alla fragola, Parmigiano, Frischkäse, Naturjoghurt Kirsche, Bio-Eier',
  pantry: 'Pasta, Pomodori pelati, Passata di pomodoro, Latte di cocco, Tonno in scatola, Olio d’oliva, Basmatireis',
  sweets: 'Caffè, Crema di nocciole, Fette biscottate, Kräutertee, Butterkekse, Käsekuchen, Kartoffelchips',
  frozen: 'Gelato alla vaniglia, Piselli surgelati, Tiefkühlpizza, TK Spinat, Vanilleeis',
  drinks: 'Acqua frizzante, Succo di mela, Vino bianco secco, Apfelsaft, Mineralwasser, Eistee',
  home: 'Carta igienica, Sale per lavastoviglie, Detersivo piatti, Toilettenpapier, Müllbeutel, Glühbirne',
  care: 'Dentifricio, Crema mani, Olio per capelli, Zahnpasta, Mundwasser, Taschentücher',
  other: 'Regalo per Anna, Xyz, !!!'
};

for (const [dept, names] of Object.entries(EXAMPLES)) {
  test(`${DEPTS[dept].name}: ${names}`, () => {
    for (const name of names.split(', ')) assert.equal(guessDept(name), dept, name);
  });
}

test('every word leads to the list it is in, and to no other', () => {
  for (const [dept, { it, de }] of Object.entries(DEPTS)) {
    for (const word of `${it} ${de}`.split(/\s+/).filter(Boolean)) assert.equal(guessDept(word), dept, word);
  }
});

test('a department chosen by hand wins, one that no longer exists does not', () => {
  assert.equal(deptOf({ name: 'Latte', dept: 'home' }), 'home');
  assert.equal(deptOf({ name: 'Latte', dept: '' }), 'dairy');
  assert.equal(deptOf({ name: 'Latte', dept: 'garden' }), 'dairy');
});

test('the saved order is completed, never trusted blindly', () => {
  assert.deepEqual(fullOrder(undefined), DEFAULT_ORDER);
  const order = fullOrder(['drinks', 'drinks', 'garden', 'produce']);
  assert.deepEqual(order.slice(0, 3), ['drinks', 'produce', 'bakery']);
  assert.equal(order.length, DEFAULT_ORDER.length);
});

test('items are grouped in the order of the departments', () => {
  const items = ['Pane', 'Mele', 'Latte', 'Banane'].map((name) => ({ name, dept: '' }));
  const groups = byDept(items, ['dairy', 'produce', 'bakery', 'other']);
  assert.deepEqual(groups.map((g) => [g.dept, g.items.map((i) => i.name)]),
    [['dairy', ['Latte']], ['produce', ['Mele', 'Banane']], ['bakery', ['Pane']]]);
});
