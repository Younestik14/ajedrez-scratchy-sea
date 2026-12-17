// Módulo DIFICULTAD: niveles 1-20 (manual) y modo adaptativo con un Elo que se guarda entre partidas.
const KEY = 'ajedrez.playerElo';

/** Elo aproximado de cada nivel: 1 ≈ 400, 20 ≈ 2800. */
export const levelElo = (level) => Math.round(400 + (level - 1) * (2400 / 19));

/** Parámetros de Stockfish para un nivel. */
export function engineParams(level) {
  return {
    skill: Math.round((level - 1) * 20 / 19),      // Skill Level 0..20
    depth: 1 + Math.round((level - 1) * 14 / 19),  // 1..15
    movetime: 200 + level * 60,
    randomness: level <= 4 ? 0.35 - level * 0.07 : 0, // en los niveles más bajos, a veces juega al azar entre buenas jugadas
  };
}

export const getPlayerElo = () => +(localStorage.getItem(KEY) ?? 800);

/** Nivel que se adapta al jugador: el más cercano a su Elo. */
export function adaptiveLevel() {
  const elo = getPlayerElo();
  let best = 1;
  for (let l = 1; l <= 20; l++) if (Math.abs(levelElo(l) - elo) < Math.abs(levelElo(best) - elo)) best = l;
  return best;
}

/**
 * Actualiza el Elo tras una partida. score: 1 gana, 0.5 tablas, 0 pierde. accuracy 0-100 suaviza el cambio:
 * jugar bien y perder resta menos; ganar con mala precisión suma menos.
 */
export function updateElo(level, score, accuracy) {
  const elo = getPlayerElo();
  const expected = 1 / (1 + 10 ** ((levelElo(level) - elo) / 400));
  const perf = 0.75 * score + 0.25 * (accuracy / 100);
  const next = Math.max(100, Math.min(3000, Math.round(elo + 48 * (perf - expected))));
  localStorage.setItem(KEY, next);
  return { before: elo, after: next };
}
