import assert from 'node:assert';
import { test } from 'node:test';
import { classifyMove, describeMove, tacticHint, accuracy } from '../src/modules/tutor/tutor.js';
import { levelElo, engineParams } from '../src/modules/difficulty/difficulty.js';

test('clasifica blunder y mejor jugada', () => {
  const before = [{ move: 'e2e4', cp: 30 }];
  assert.equal(classifyMove({ before, after: { cp: -25 }, playedUci: 'e2e4' }).key, 'mejor');
  assert.equal(classifyMove({ before, after: { cp: 600 }, playedUci: 'g2g4' }).key, 'blunder');
  assert.equal(classifyMove({ before, after: { mate: 1 }, playedUci: 'f2f3' }).key, 'blunder');
});

test('detecta horquilla de caballo', () => {
  // Caballo blanco en d5 salta a c7 atacando rey e8 y torre a8
  const fen = 'r3k3/8/8/3N4/8/8/8/4K3 w - - 0 1';
  const d = describeMove(fen, 'd5c7');
  assert.ok(d.check && d.fork, JSON.stringify(d));
  assert.match(tacticHint(fen, [{ move: 'd5c7', cp: 500 }, { move: 'e1e2', cp: 0 }]), /horquilla/);
});

test('precisión y niveles', () => {
  assert.equal(accuracy([0, 0]), 100);
  assert.ok(accuracy([40, 40]) < 30);
  assert.equal(levelElo(1), 400);
  assert.equal(levelElo(20), 2800);
  assert.equal(engineParams(20).skill, 20);
});
