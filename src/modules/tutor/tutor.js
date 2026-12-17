// Módulo TUTOR: clasifica tus jugadas (como chess.com: mejor, buena, imprecisión, error, blunder),
// explica por qué y detecta trucos tácticos (horquillas, jaques, capturas). Funciones puras: no tocan la UI.
import { Chess } from '../../../node_modules/chess.js/dist/esm/chess.js';
import { winPercent } from '../engine/engine.js';

const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
const NAME = { p: 'peón', n: 'caballo', b: 'alfil', r: 'torre', q: 'dama', k: 'rey' };
const A_NAME = { p: 'un peón', n: 'un caballo', b: 'un alfil', r: 'una torre', q: 'la dama', k: 'el rey' };

export const CLASSES = {
  libro:       { label: 'Teoría',      icon: '📖', color: '#a88865' },
  mejor:       { label: 'Mejor',       icon: '★',  color: '#81b64c' },
  excelente:   { label: 'Excelente',   icon: '👍', color: '#81b64c' },
  buena:       { label: 'Buena',       icon: '✓',  color: '#95b776' },
  imprecision: { label: 'Imprecisión', icon: '?!', color: '#f7c631' },
  error:       { label: 'Error',       icon: '?',  color: '#ffa459' },
  blunder:     { label: 'Blunder',     icon: '??', color: '#fa412d' },
};

/** UCI ("e2e4", "e7e8q") → objeto de jugada de chess.js en la posición `fen` (o null). */
export function uciToMove(fen, uci) {
  try { return new Chess(fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }); } catch { return null; }
}

/**
 * Clasifica la jugada del jugador.
 * before: líneas del motor antes de mover (desde el jugador). after: mejor línea después (desde el rival).
 */
export function classifyMove({ before, after, playedUci, inBook }) {
  const bestWin = winPercent(before[0]);
  const playedWin = after ? 100 - winPercent(after) : bestWin; // sin `after` = fin de partida (mate dado)
  const loss = Math.max(0, bestWin - playedWin);
  let key;
  if (inBook && loss < 5) key = 'libro';
  else if (playedUci === before[0].move || loss < 0.5) key = 'mejor';
  else if (loss < 2) key = 'excelente';
  else if (loss < 5) key = 'buena';
  else if (loss < 10) key = 'imprecision';
  else if (loss < 20) key = 'error';
  else key = 'blunder';
  return { key, loss, winBefore: bestWin, winAfter: playedWin, ...CLASSES[key] };
}

/** Piezas enemigas que ataca la pieza que acaba de mover a `to` y que valen más que ella (o el rey). */
function forkTargets(chess, to) {
  const piece = chess.get(to);
  if (!piece) return [];
  const targets = [];
  for (const row of chess.board()) for (const sq of row) {
    if (!sq || sq.color === piece.color) continue;
    if (chess.attackers(sq.square, piece.color).includes(to) && (VALUE[sq.type] > VALUE[piece.type] || sq.type === 'k')) targets.push(sq);
  }
  return targets;
}

/** Describe qué tiene de especial una jugada: jaque, captura, horquilla, mate. */
export function describeMove(fen, uci) {
  const chess = new Chess(fen);
  let m;
  try { m = chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }); } catch { return null; }
  const fork = forkTargets(chess, m.to);
  return {
    san: m.san, piece: NAME[m.piece], mate: chess.isCheckmate(), check: chess.isCheck(),
    capture: m.captured ? A_NAME[m.captured] : null, fork: fork.length >= 2 ? fork.map((t) => A_NAME[t.type]) : null,
    promotion: m.promotion ? NAME[m.promotion] : null,
  };
}

/** Pista sin revelar la jugada si hay un truco táctico claro (una sola jugada muy superior). */
export function tacticHint(fen, lines) {
  if (!lines.length) return null;
  const w0 = winPercent(lines[0]);
  const w1 = lines[1] ? winPercent(lines[1]) : 0;
  if (w0 - w1 < 15 || w0 < 55) return null;
  const d = describeMove(fen, lines[0].move);
  if (!d) return null;
  if (d.mate) return '¡Hay jaque mate en una! Mira todos los jaques.';
  if (lines[0].mate > 0) return `¡Hay un mate forzado en ${lines[0].mate}! Busca jaques.`;
  if (d.fork) return `¡Truco! Tu ${d.piece} puede hacer una horquilla: atacar a la vez ${d.fork.join(' y ')}.`;
  if (d.check) return `Hay una jugada fuerte con jaque usando tu ${d.piece}.`;
  if (d.capture) return `Hay material gratis: tu ${d.piece} puede capturar ${d.capture}.`;
  return 'Hay una jugada mucho mejor que las demás. ¡Piensa bien antes de mover!';
}

/** Texto del tutor tras una jugada mala: qué se debió jugar y qué amenaza ahora el rival. */
export function explainMistake({ fenBefore, fenAfter, before, after, cls }) {
  const best = describeMove(fenBefore, before[0].move);
  const parts = [];
  if (cls.key === 'blunder') parts.push('¡Blunder! Esa jugada regala mucho.');
  else if (cls.key === 'error') parts.push('Error: había algo bastante mejor.');
  else parts.push('Imprecisión: no es grave, pero se podía mejorar.');
  if (after?.move) {
    const reply = describeMove(fenAfter, after.move);
    if (reply?.mate || after.mate > 0) parts.push(`Ahora el rival tiene mate con ${reply.san}.`);
    else if (reply?.fork) parts.push(`El rival puede responder ${reply.san}, una horquilla a ${reply.fork.join(' y ')}.`);
    else if (reply?.capture) parts.push(`El rival puede jugar ${reply.san} y ganarte ${reply.capture}.`);
  }
  if (best) parts.push(`Lo mejor era ${best.san}${best.capture ? ` (captura ${best.capture})` : ''}${best.check ? ' con jaque' : ''}.`);
  return parts.join(' ');
}

/** Precisión de la partida (0-100) a partir de las pérdidas de % de victoria, fórmula estilo lichess. */
export function accuracy(losses) {
  if (!losses.length) return 100;
  const acc = losses.map((l) => Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * l) - 3.1669)));
  return Math.round(acc.reduce((a, b) => a + b, 0) / acc.length);
}
