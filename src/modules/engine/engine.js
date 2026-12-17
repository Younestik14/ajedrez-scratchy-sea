// Módulo MOTOR: envuelve Stockfish (WebAssembly en un Web Worker). Todo lo demás habla con el motor solo por aquí.
const STOCKFISH_URL = '/node_modules/stockfish/bin/stockfish-19-lite-single.js';

export class Engine {
  constructor() {
    this.worker = new Worker(STOCKFISH_URL);
    this.queue = Promise.resolve();
    this.listener = null;
    this.worker.onmessage = (e) => this.listener && this.listener(String(e.data));
    this.ready = this.#cmd(['uci', 'isready'], (l) => l === 'readyok');
  }

  #send(c) { this.worker.postMessage(c); }

  // Ejecuta comandos en serie y resuelve cuando `done(line)` devuelve true.
  #cmd(cmds, done, onLine) {
    const run = () => new Promise((resolve) => {
      this.listener = (line) => { onLine && onLine(line); if (done(line)) { this.listener = null; resolve(line); } };
      cmds.forEach((c) => this.#send(c));
    });
    this.queue = this.queue.then(run, run);
    return this.queue;
  }

  setOption(name, value) { return this.#cmd([`setoption name ${name} value ${value}`, 'isready'], (l) => l === 'readyok'); }

  newGame() { return this.#cmd(['ucinewgame', 'isready'], (l) => l === 'readyok'); }

  /** Analiza `fen`. Devuelve líneas [{move, cp, mate, pv}] ordenadas (mejor primero), con la evaluación desde el bando que mueve. */
  async analyse(fen, { depth = 12, multipv = 1 } = {}) {
    await this.ready;
    await this.setOption('MultiPV', multipv);
    const lines = new Map();
    await this.#cmd([`position fen ${fen}`, `go depth ${depth}`], (l) => l.startsWith('bestmove'), (l) => {
      if (!l.startsWith('info') || !l.includes(' pv ')) return;
      const n = +(l.match(/ multipv (\d+)/)?.[1] ?? 1);
      const cp = l.match(/ score cp (-?\d+)/);
      const mate = l.match(/ score mate (-?\d+)/);
      const pv = l.split(' pv ')[1].trim().split(' ');
      lines.set(n, { move: pv[0], pv, cp: cp ? +cp[1] : null, mate: mate ? +mate[1] : null });
    });
    return [...lines.keys()].sort((a, b) => a - b).map((k) => lines.get(k));
  }

  /** Jugada del bot con fuerza limitada. */
  async bestMove(fen, { skill = 20, depth = 12, movetime = 1000 }) {
    await this.ready;
    await this.setOption('MultiPV', 1);
    await this.setOption('Skill Level', skill);
    const line = await this.#cmd([`position fen ${fen}`, `go depth ${depth} movetime ${movetime}`], (l) => l.startsWith('bestmove'));
    return line.split(' ')[1];
  }
}

/** Probabilidad de ganar (0-100) para el bando que mueve, misma curva que usan lichess/chess.com. */
export function winPercent({ cp, mate }) {
  if (mate != null) return mate > 0 ? 100 : 0;
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);
}
