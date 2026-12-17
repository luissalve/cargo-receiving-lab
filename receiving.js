'use strict';

const Receiving = (() => {
  const bins = Object.freeze(['A-01', 'A-02', 'B-01', 'B-02', 'C-01', 'C-02']);

  function parseLabel(label) {
    if (typeof label !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9-]{0,23}$/.test(label.trim())) {
      throw new Error('Use 1–24 letters, digits or hyphens. Start with a letter or digit.');
    }
    return label.trim().toUpperCase();
  }

  function parseScan({ id, pieces, kg }) {
    const label = parseLabel(id);
    if (typeof pieces !== 'string' || !/^[1-9]\d{0,5}$/.test(pieces.trim())) {
      throw new Error('Enter a whole piece count between 1 and 999999.');
    }
    const weight = typeof kg === 'string' && /^(\d{1,6})(?:\.(\d{1,3}))?$/.exec(kg.trim());
    if (!weight || Number(kg) === 0) {
      throw new Error('Enter 0.001–999999.999 kg using a decimal point.');
    }
    const grams = Number(weight[1]) * 1000 + Number((weight[2] || '').padEnd(3, '0'));
    return Object.freeze({ id: label, pieces: Number(pieces), grams, bin: '' });
  }

  function createSession() {
    const register = new Map();
    const events = [];

    function record(type, accepted, attempt = null, previousBin = '') {
      const event = Object.freeze({ type, accepted, attempt, previousBin, sequence: events.length + 1 });
      events.push(event);
      return event;
    }

    function scan(input) {
      const attempt = parseScan(input);
      const accepted = register.get(attempt.id);
      if (accepted) {
        const same = accepted.pieces === attempt.pieces && accepted.grams === attempt.grams;
        return record(same ? 'Duplicate' : 'Conflict', accepted, attempt);
      }
      register.set(attempt.id, attempt);
      return record('Received', attempt);
    }

    function assign(label, bin) {
      const id = parseLabel(label);
      const previous = register.get(id);
      if (!previous) throw new Error('Record the pallet before assigning a bin.');
      if (!bins.includes(bin)) throw new Error('Choose a storage bin from the list.');
      if (previous.bin === bin) return null;
      const next = Object.freeze({ ...previous, bin });
      register.set(id, next);
      return record('Assigned', next, null, previous.bin);
    }

    return Object.freeze({
      scan, assign,
      get pallets() { return [...register.values()]; },
      get history() { return events.slice(); },
      get totals() {
        let pieces = 0;
        let grams = 0;
        let pending = 0;
        for (const pallet of register.values()) {
          pieces += pallet.pieces;
          grams += pallet.grams;
          if (!pallet.bin) pending++;
        }
        return { pieces, grams, pending };
      }
    });
  }

  return Object.freeze({ bins, createSession, formatKg: grams => String(grams / 1000) });
})();

if (typeof module !== 'undefined') module.exports = Receiving;
