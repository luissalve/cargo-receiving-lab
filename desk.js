'use strict';

const byId = id => document.getElementById(id);
const form = document.querySelector('form');
const rows = document.querySelector('tbody');
const log = document.querySelector('ol');
const format = number => number.toLocaleString('en-US');
const { createSession, formatKg, bins } = Receiving;
let session;
let nextId;

function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function describe({ pieces, grams }) {
  return format(pieces) + (pieces === 1 ? ' piece' : ' pieces') + ' · ' + formatKg(grams) + ' kg';
}

function message({ type, accepted, attempt, previousBin }) {
  switch (type) {
    case 'Received': return describe(accepted) + ' received. Awaiting a bin.';
    case 'Duplicate': return 'Identical scan. Totals unchanged.';
    case 'Conflict': return 'Scanned ' + describe(attempt) + '. Kept ' + describe(accepted) + '.';
    case 'Assigned': return previousBin
      ? 'Moved from ' + previousBin + ' to ' + accepted.bin + '.'
      : 'Placed in bin ' + accepted.bin + '.';
  }
}

function feedback(text, type) {
  byId('feedback').textContent = text;
  byId('feedback').dataset.type = type;
}

function updateSummary() {
  const { pieces, grams, pending } = session.totals;
  byId('count').textContent = format(session.pallets.length);
  byId('pieces').textContent = format(pieces);
  byId('weight').textContent = format(grams / 1000);
  byId('pending').textContent = pending ? pending + ' awaiting a bin' : 'All assigned';
  byId('pending').dataset.ready = String(!pending);
}

function appendPallet({ id, pieces, grams }) {
  const row = document.createElement('tr');
  const cell = document.createElement('td');
  const picker = document.createElement('select');
  picker.setAttribute('aria-label', 'Storage bin for ' + id);
  const pending = new Option('Assign', '', true, true);
  pending.disabled = true;
  picker.add(pending);
  bins.forEach(bin => picker.add(new Option(bin, bin)));
  picker.addEventListener('change', () => {
    const event = session.assign(id, picker.value);
    if (event) render(event);
  });
  cell.append(picker);
  row.append(element('th', id), element('td', format(pieces)), element('td', format(grams / 1000)), cell);
  rows.prepend(row);
  return picker;
}

function render(event) {
  const { accepted, type, sequence } = event;
  const picker = type === 'Received' ? appendPallet(accepted) : null;
  const entry = document.createElement('li');
  const description = message(event);
  entry.dataset.type = type;
  entry.append(element('span', '#' + String(sequence).padStart(2, '0')),
    element('strong', type), element('b', accepted.id), element('span', description));
  log.prepend(entry);
  feedback('#' + sequence + ' · ' + type + ' · ' + accepted.id + '. ' + description, type);
  updateSummary();
  return picker;
}

function fill({ id, pieces, kg }) {
  form.elements.pallet.value = id;
  form.elements.pieces.value = pieces;
  form.elements.kg.value = kg;
}

function submitScan(input) {
  let event;
  try {
    event = session.scan(input);
  } catch (error) {
    feedback(error.message, 'Error');
    return;
  }
  render(event);
}

form.addEventListener('submit', event => {
  event.preventDefault();
  submitScan({
    id: form.elements.pallet.value,
    pieces: form.elements.pieces.value,
    kg: form.elements.kg.value
  });
});

function sample(mode) {
  const pallets = session.pallets;
  const last = pallets.at(-1);
  if (mode === 'new') {
    let id;
    do {
      id = 'PLT-' + String(nextId++).padStart(4, '0');
    } while (pallets.some(pallet => pallet.id === id));
    return { id, pieces: String(8 + nextId % 17), kg: String(75 + nextId % 24 + 0.5) };
  }
  const altered = last.pieces === 999999 ? 999998 : last.pieces + 1;
  return {
    id: last.id,
    pieces: String(mode === 'conflict' ? altered : last.pieces),
    kg: formatKg(last.grams)
  };
}

for (const mode of ['new', 'replay', 'conflict']) {
  byId(mode).addEventListener('click', () => {
    const input = sample(mode);
    fill(input);
    submitScan(input);
  });
}

function reset() {
  rows.replaceChildren();
  log.replaceChildren();
  session = createSession();
  nextId = 1043;
  const first = render(session.scan({ id: 'PLT-1041', pieces: '24', kg: '186.5' }));
  first.value = 'A-01';
  render(session.assign('PLT-1041', first.value));
  render(session.scan({ id: 'PLT-1042', pieces: '16', kg: '124.75' }));
  fill({ id: 'PLT-1043', pieces: '20', kg: '145.5' });
  feedback('Two pallets received. Record the next scan or assign a storage bin.', 'Ready');
}

byId('reset').addEventListener('click', reset);
reset();
