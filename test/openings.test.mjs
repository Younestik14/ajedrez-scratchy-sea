import { Chess } from '../node_modules/chess.js/dist/esm/chess.js';
import { OPENINGS } from '../src/modules/openings/openings-data.js';
import { detectOpening, bookMoves, isBook } from '../src/modules/openings/openings.js';
import assert from 'node:assert';
let bad = 0;
for (const o of OPENINGS) {
  const c = new Chess();
  for (const m of o.moves.split(' ')) { try { const r = c.move(m); if (r.san !== m) { console.log('SAN differs', o.name, m, r.san); bad++; } } catch { console.log('ILLEGAL', o.name, m); bad++; break; } }
}
assert.equal(detectOpening(['e4','e5','Nf3','Nc6','Bc4','Bc5','b4']).name, 'Gambito Evans');
assert.ok(isBook(['d4','d5']));
assert.ok(bookMoves(['e4','e5','Nf3','Nc6']).some(b => b.san === 'Bb5'));
console.log(bad ? `${bad} problemas` : 'todas las líneas son legales');
