// Módulo PARTIDA: une tablero + motor + tutor + aperturas + dificultad. Controla el turno del jugador y el del bot.
import { Chess } from '../../../node_modules/chess.js/dist/esm/chess.js';
import { Engine, winPercent } from '../engine/engine.js';
import { Board } from '../board/board.js';
import { classifyMove, explainMistake, tacticHint, describeMove, accuracy } from '../tutor/tutor.js';
import { detectOpening, isBook, bookMoves, trapsAhead } from '../openings/openings.js';
import { engineParams, updateElo, levelElo } from '../difficulty/difficulty.js';
import { COACH, rivalForLevel } from '../characters/characters.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const COLORS = ['#b9dc5c', '#d9c45a', '#c46a3a']; // 1ª, 2ª, 3ª mejor jugada (verde nuclear → ámbar → óxido)

let bot, coach; // dos motores: uno juega con fuerza limitada, el otro analiza a tope para enseñar
function engines() { if (!bot) { bot = new Engine(); coach = new Engine(); } return { bot, coach }; }

export class Game {
  /** ui: elementos del DOM de la pantalla de partida (ver renderer/index.html). opts: {mode, level, adaptive, color} */
  constructor(ui, opts, onExit) {
    Object.assign(this, { ui, opts, onExit });
    this.chess = new Chess();
    this.rival = rivalForLevel(opts.level);
    this.player = opts.color === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : opts.color;
    this.cls = {}; // clasificación de cada jugada tuya, por número de jugada (ply)
    this.openingName = null;
    this.warnedTraps = new Set();
    this.token = 0; // invalida análisis viejos tras deshacer
    this.board = new Board(ui.board, { onMove: (f, t, p) => this.onPlayerMove(f, t, p) });
    this.board.setOrientation(this.player);
    this.#setupPanel();
    this.start();
  }

  #setupPanel() {
    const { ui, rival, opts } = this;
    ui.rivalImg.src = rival.img;
    ui.rivalName.textContent = `${rival.name} · ${rival.animal}`;
    ui.rivalLevel.textContent = `Nivel ${opts.level} (≈${levelElo(opts.level)} Elo)${opts.adaptive ? ' · adaptativo' : ''}`;
    ui.coachImg.src = COACH.img;
    ui.moves.innerHTML = '';
    ui.feed.innerHTML = '';
    ui.training.classList.toggle('hidden', opts.mode !== 'entreno');
    ui.evalBar.classList.toggle('hidden', opts.mode !== 'entreno');
    ui.modeTag.textContent = opts.mode === 'entreno' ? 'Modo entrenamiento' : 'Partida contra el bot';
    ui.hintBtn.onclick = () => this.say(this.hint ?? 'Ahora no veo ningún truco claro: desarrolla piezas y controla el centro.', 'hint');
    ui.undoBtn.onclick = () => this.undo();
    ui.resignBtn.onclick = () => this.finish(0, 'Te has rendido.');
    ui.exitBtn.onclick = () => this.onExit();
  }

  async start() {
    const { bot, coach } = engines();
    this.say(COACH.hello);
    this.say(`${this.rival.name}: "${this.rival.hello}"`, 'rival');
    this.say(`Juegas con ${this.player === 'w' ? 'blancas' : 'negras'}.`);
    await Promise.all([bot.newGame(), coach.newGame()]);
    this.render();
    this.nextTurn();
  }

  render(lastMove) {
    this.board.render(this.chess, lastMove);
  }

  say(text, kind = 'tip') {
    const div = document.createElement('div');
    div.className = `msg ${kind}`;
    div.textContent = text;
    this.ui.feed.prepend(div);
  }

  nextTurn() {
    if (this.chess.isGameOver()) return this.#gameOver();
    if (this.chess.turn() === this.player) this.playerTurn(); else this.botTurn();
  }

  // ---------- Turno del jugador ----------
  playerTurn() {
    const token = ++this.token;
    const fen = this.chess.fen();
    this.hint = null;
    this.board.setInteractive(true);
    const book = bookMoves(this.chess.history());
    if (book.length) {
      const b = book.slice(0, 3).map((x) => `${x.san} (${x.opening.name})`).join(', ');
      this.say(`📖 Teoría: aquí se suele jugar ${b}.`, 'book');
    }
    const depth = this.opts.mode === 'entreno' ? 14 : 12;
    this.before = engines().coach.analyse(fen, { depth, multipv: 3 }).then((lines) => {
      if (token !== this.token) return lines;
      this.hint = tacticHint(fen, lines);
      if (this.opts.mode === 'entreno') this.#showTraining(fen, lines);
      else if (this.hint) this.say('💡 Hay un truco en esta posición. Pulsa "Pista" si quieres ayuda.', 'hint');
      return lines;
    });
  }

  #showTraining(fen, lines) {
    const rows = lines.map((l, i) => {
      const d = describeMove(fen, l.move);
      return { san: d?.san ?? l.move, win: Math.round(winPercent(l)), from: l.move.slice(0, 2), to: l.move.slice(2, 4), color: COLORS[i] };
    });
    // Porcentajes coloreando casillas: la pieza a mover y su destino se tiñen con el color de la jugada.
    const marks = {};
    [...rows].reverse().forEach((r) => { marks[r.from] = { color: r.color }; marks[r.to] = { color: r.color, label: `${r.win}%` }; });
    this.board.setSquareMarks(marks);
    this.ui.trainingList.innerHTML = rows.map((r, i) =>
      `<li><span class="dot" style="background:${r.color}"></span><b>${i + 1}. ${r.san}</b><span class="bar"><i style="width:${r.win}%;background:${r.color}"></i></span><span>${r.win}%</span></li>`).join('');
    if (this.hint) this.say(`💡 ${this.hint}`, 'hint');
    this.#evalBar(this.player === 'w' ? winPercent(lines[0]) : 100 - winPercent(lines[0]));
  }

  #evalBar(whiteWin) {
    this.ui.evalFill.style.height = `${whiteWin}%`;
    this.ui.evalText.textContent = `${Math.round(whiteWin)}%`;
  }

  async onPlayerMove(from, to, promotion) {
    this.board.setInteractive(false);
    this.board.setArrows([]);
    this.board.setSquareMarks({});
    const token = this.token;
    const fenBefore = this.chess.fen();
    const move = this.chess.move({ from, to, promotion });
    this.render(move);
    const before = await this.before;
    if (token !== this.token) return;
    const fenAfter = this.chess.fen();
    const after = this.chess.isGameOver() ? null : (await engines().coach.analyse(fenAfter, { depth: 12 }))[0];
    if (token !== this.token) return;
    const cls = classifyMove({ before, after, playedUci: from + to + (promotion ?? ''), inBook: isBook(this.chess.history()) });
    this.cls[this.chess.history().length] = cls;
    this.#addMove(move.san, cls);
    if (['imprecision', 'error', 'blunder'].includes(cls.key)) {
      this.say(explainMistake({ fenBefore, fenAfter, before, after, cls }), cls.key);
      if (cls.key === 'blunder') this.say('Puedes pulsar "Deshacer" y probar otra vez.', 'hint');
    } else if (cls.key === 'mejor' && cls.winAfter - winPercent(before[1] ?? before[0]) > 15) {
      this.say(`¡Muy bien visto! ${move.san} era la jugada clave.`, 'good');
    }
    this.#checkOpening();
    if (this.opts.mode === 'entreno' && after) this.#evalBar(this.player === 'w' ? cls.winAfter : 100 - cls.winAfter);
    this.nextTurn();
  }

  // ---------- Turno del bot ----------
  async botTurn() {
    const token = ++this.token;
    this.board.setInteractive(false);
    const p = engineParams(this.opts.level);
    const started = Date.now();
    let uci;
    if (Math.random() < p.randomness) {
      const ms = this.chess.moves({ verbose: true });
      const m = ms[Math.floor(Math.random() * ms.length)];
      uci = m.from + m.to + (m.promotion ?? '');
    } else {
      uci = await engines().bot.bestMove(this.chess.fen(), p);
    }
    await sleep(Math.max(0, 500 - (Date.now() - started)));
    if (token !== this.token) return;
    const move = this.chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    this.render(move);
    this.#addMove(move.san);
    this.#checkOpening();
    this.nextTurn();
  }

  // ---------- Aperturas, gambitos y trampas ----------
  #checkOpening() {
    const hist = this.chess.history();
    const o = detectOpening(hist);
    if (o && o.name !== this.openingName && hist.length === o.list.length) {
      this.openingName = o.name;
      this.ui.opening.textContent = o.name;
      const tag = { apertura: '📖', gambito: '♟️ ¡Gambito!', trampa: '⚠️ ¡Trampa!' }[o.type];
      this.say(`${tag} ${o.name}: ${o.idea}`, o.type === 'trampa' ? 'trap' : 'book');
    }
    for (const t of trapsAhead(hist)) {
      if (this.warnedTraps.has(t.name)) continue;
      this.warnedTraps.add(t.name);
      this.say(`⚠️ Ojo: esta posición puede acabar en la ${t.name}. ${t.idea}`, 'trap');
    }
  }

  #addMove(san, cls) {
    const ply = this.chess.history().length;
    const li = document.createElement('span');
    li.className = 'mv';
    li.innerHTML = (ply % 2 === 1 ? `<b>${Math.ceil(ply / 2)}.</b> ` : '') + san;
    if (cls) {
      const badge = document.createElement('i');
      badge.textContent = cls.icon;
      badge.title = cls.label;
      badge.style.background = cls.color;
      li.append(badge);
    }
    this.ui.moves.append(li);
    this.ui.moves.scrollTop = this.ui.moves.scrollHeight;
  }

  undo() {
    if (this.over) return;
    // deshace hasta que vuelva a ser tu turno con al menos una jugada tuya quitada
    let undone = 0;
    while (this.chess.history().length && (undone === 0 || this.chess.turn() !== this.player)) {
      this.chess.undo(); undone++;
      this.ui.moves.lastElementChild?.remove();
    }
    if (!undone) return;
    for (const k of Object.keys(this.cls)) if (+k > this.chess.history().length) delete this.cls[k];
    this.board.setArrows([]);
    this.board.setSquareMarks({});
    this.render();
    this.say('Jugada deshecha. ¡Prueba otra idea!', 'hint');
    this.nextTurn();
  }

  // ---------- Fin de partida ----------
  #gameOver() {
    const c = this.chess;
    if (c.isCheckmate()) return this.finish(c.turn() === this.player ? 0 : 1, 'Jaque mate.');
    const why = c.isStalemate() ? 'Rey ahogado.' : c.isThreefoldRepetition() ? 'Triple repetición.' : c.isInsufficientMaterial() ? 'Material insuficiente.' : 'Regla de los 50 movimientos.';
    this.finish(0.5, `Tablas: ${why}`);
  }

  finish(score, reason) {
    if (this.over) return;
    this.over = true;
    this.token++;
    this.board.setInteractive(false);
    const all = Object.values(this.cls);
    const acc = accuracy(all.map((c) => c.loss));
    const elo = updateElo(this.opts.level, score, acc);
    const title = score === 1 ? '¡Has ganado!' : score === 0 ? 'Has perdido' : 'Tablas';
    const quote = score === 1 ? this.rival.lose : score === 0 ? this.rival.win : '';
    const n = (k) => all.filter((c) => c.key === k).length;
    this.ui.result.querySelector('.res-title').textContent = title;
    this.ui.result.querySelector('.res-body').innerHTML = `
      <p>${reason}</p>
      ${quote ? `<p class="quote"><img src="${this.rival.img}" alt=""> "${quote}"</p>` : ''}
      <div class="stats">
        <div><b>${acc}%</b><span>Precisión</span></div>
        <div><b style="color:#fa412d">${n('blunder')}</b><span>Blunders</span></div>
        <div><b style="color:#ffa459">${n('error')}</b><span>Errores</span></div>
        <div><b style="color:#f7c631">${n('imprecision')}</b><span>Imprecisiones</span></div>
        <div><b style="color:#81b64c">${n('mejor') + n('excelente')}</b><span>Mejores / excelentes</span></div>
      </div>
      <p>Tu Elo: ${elo.before} → <b>${elo.after}</b> (${elo.after >= elo.before ? '+' : ''}${elo.after - elo.before})</p>`;
    this.ui.result.classList.remove('hidden');
  }

  destroy() { this.token++; this.over = true; }
}

