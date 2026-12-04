import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createApp} from './server.js';
import {processTurn} from './order.js';

const sample = 'I need two chicken biryanis and one lime juice. Make the biryani less spicy.';
const expected = {
  intent: 'create_order',
  items: [
    {name: 'Chicken Biryani', quantity: 2, spice_level: 'low'},
    {name: 'Lime Juice', quantity: 1}
  ],
  status: 'pending_confirmation'
};

test('assessment sample matches exactly', () => {
  assert.deepEqual(processTurn(sample).order, expected);
});

test('natural confirmation replies confirm the existing order', () => {
  const {state} = processTurn(sample);
  for (const text of ['yes confirm', 'Yes, please confirm my order.', 'Okay, place the order', 'yes confirm cheyyu', 'ശരി, ഓർഡർ ഉറപ്പിക്കൂ']) {
    const result = processTurn(text, state);
    assert.deepEqual(result.order, {...expected, intent: 'confirm_order', status: 'confirmed'}, text);
  }
  assert.deepEqual(processTurn('no not yet', state).state, state);
  assert.deepEqual(processTurn("don't confirm the order", state).state, state);
  assert.equal(processTurn('yes confirm').order.intent, 'clarify_order');
  const pending = processTurn('change chicken biryani quantity', state).state;
  assert.equal(processTurn('yes confirm', pending).order.intent, 'clarify_order');
  assert.equal(processTurn('three', processTurn('yes confirm', pending).state).order.items[0].quantity, 3);
  assert.equal(processTurn('yes confirm pizza', state).order.status, 'pending_confirmation');
});

test('Malayalam and Manglish share conversational memory', () => {
  const first = processTurn('എനിക്ക് രണ്ട് ചിക്കൻ ബിരിയാണി വേണം');
  assert.equal(first.order.items[0].quantity, 2);
  const second = processTurn('oru lime juice koodi', first.state, 'mixed');
  assert.equal(second.order.items[1].quantity, 1);
  const third = processTurn('lime juice venda', second.state, 'mixed');
  assert.equal(third.order.items.length, 1);
  const fourth = processTurn('biryani eriv kurachu', third.state, 'mixed');
  assert.equal(fourth.order.items[0].spice_level, 'low');
  assert.equal(processTurn('ശരി', fourth.state).order.status, 'confirmed');
});

test('clarification restores the requested edit and keeps other lines', () => {
  const first = processTurn(sample);
  const question = processTurn('change the chicken biryani quantity', first.state);
  assert.equal(question.order.intent, 'clarify_order');
  assert.deepEqual(question.order.items, first.order.items);
  const answer = processTurn('three', question.state);
  assert.equal(answer.order.items[0].quantity, 3);
  assert.equal(answer.order.items[1].quantity, 1);
});

test('invalid item rolls back a mixed turn and ambiguous references prompt', () => {
  const first = processTurn('one chicken biryani and one veg biryani');
  assert.equal(processTurn('make the biryani less spicy', first.state).order.intent, 'clarify_order');
  const invalid = processTurn('add a lime juice and a pizza', first.state);
  assert.equal(invalid.order.intent, 'clarify_order');
  assert.deepEqual(invalid.order.items, first.order.items);
});

test('serves the UI and keeps API sessions isolated', async t => {
  const app = createApp();
  await new Promise((resolve, reject) => app.once('error', reject).listen(0, '127.0.0.1', resolve));
  t.after(() => app.close());
  const base = `http://127.0.0.1:${app.address().port}`;
  const page = await fetch(base);
  assert.match(await page.text(), /Voice Order Agent/);
  assert.equal((await fetch(base + '/app.js')).status, 200);
  assert.equal((await fetch(base + '/style.css')).status, 200);
  const menu = await fetch(base + '/api/menu').then(response => response.json());
  assert.ok(menu.items.includes('Chicken Biryani'));
  const call = input => fetch(base + '/api/order', {
    method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(input)
  });
  const first = await call({text: sample}).then(response => response.json());
  assert.deepEqual(first.order, expected);
  const second = await call({text: 'remove lime juice', session_id: first.session_id}).then(response => response.json());
  assert.equal(second.order.items.length, 1);
  assert.equal(second.order.intent, 'remove_items');
  const fresh = await call({text: 'show order'}).then(response => response.json());
  assert.equal(fresh.order.status, 'empty');
  assert.equal((await call({text: ''})).status, 400);
  assert.equal((await call({text: sample, session_id: 'expired'})).status, 404);
});
