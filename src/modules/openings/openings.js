// Módulo APERTURAS: reconoce en qué apertura/gambito/trampa está la partida y qué jugadas son "de libro".
import { OPENINGS } from './openings-data.js';

const BOOK = OPENINGS.map((o) => ({ ...o, list: o.moves.split(' ') }));
const isPrefix = (a, b) => a.length <= b.length && a.every((m, i) => m === b[i]);

/** La entrada más larga cuyas jugadas coinciden con el inicio de `history` (array SAN). */
export function detectOpening(history) {
  let best = null;
  for (const o of BOOK) if (isPrefix(o.list, history) && (!best || o.list.length > best.list.length)) best = o;
  return best;
}

/** ¿Siguen las jugadas en la teoría de alguna entrada? */
export function isBook(history) {
  return history.length > 0 && BOOK.some((o) => isPrefix(history, o.list));
}

/** Jugadas de teoría posibles ahora: [{san, opening}] (sin repetir). */
export function bookMoves(history) {
  const seen = new Map();
  for (const o of BOOK) {
    if (o.type === 'trampa') continue; // no recomendar caer en trampas
    if (o.list.length > history.length && isPrefix(history, o.list)) {
      const san = o.list[history.length];
      if (!seen.has(san) || o.list.length < seen.get(san).list.length) seen.set(san, o);
    }
  }
  return [...seen].map(([san, opening]) => ({ san, opening }));
}

/** Trampas hacia las que puede ir la partida (coinciden al menos 4 jugadas y aún no se completaron). */
export function trapsAhead(history) {
  return BOOK.filter((o) => o.type === 'trampa' && history.length >= 4 && history.length < o.list.length && isPrefix(history, o.list));
}

export const ALL_OPENINGS = BOOK;
