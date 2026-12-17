// Módulo TABLERO: dibuja el tablero, mueve piezas (clic o arrastrar), flechas y resaltados. No sabe nada del motor.
import { pieceUrl, boardTheme } from '../skins/skins.js';

const FILES = 'abcdefgh';

export class Board {
  /** onMove(from, to, promotion) se llama con una jugada legal del jugador. */
  constructor(el, { onMove }) {
    this.el = el;
    this.onMove = onMove;
    this.orientation = 'w';
    this.interactive = false;
    this.selected = null;
    this.arrows = [];
    this.marks = {};
    el.classList.add('board');
    el.innerHTML = '<div class="squares"></div><svg class="arrows" viewBox="0 0 800 800"></svg><div class="promo hidden"></div>';
    this.sqEl = el.querySelector('.squares');
    this.svg = el.querySelector('.arrows');
    this.promoEl = el.querySelector('.promo');
    el.addEventListener('pointerdown', (e) => this.#down(e));
    window.addEventListener('pointermove', (e) => this.#move(e));
    window.addEventListener('pointerup', (e) => this.#up(e));
  }

  setOrientation(c) { this.orientation = c; }
  setInteractive(v) { this.interactive = v; if (!v) this.#select(null); }

  render(chess, lastMove) {
    this.chess = chess;
    this.lastMove = lastMove;
    const theme = boardTheme();
    this.el.style.setProperty('--light', theme.light);
    this.el.style.setProperty('--dark', theme.dark);
    const ranks = this.orientation === 'w' ? [8, 7, 6, 5, 4, 3, 2, 1] : [1, 2, 3, 4, 5, 6, 7, 8];
    const files = this.orientation === 'w' ? [...FILES] : [...FILES].reverse();
    const checkSq = chess.isCheck() ? this.#kingSquare(chess.turn()) : null;
    let html = '';
    ranks.forEach((r, ri) => files.forEach((f, fi) => {
      const sq = f + r;
      const p = chess.get(sq);
      const cls = ['sq', (FILES.indexOf(f) + r) % 2 ? 'light' : 'dark'];
      if (lastMove && (sq === lastMove.from || sq === lastMove.to)) cls.push('last');
      if (sq === checkSq) cls.push('check');
      if (sq === this.selected) cls.push('sel');
      if (this.targets?.includes(sq)) cls.push(p ? 'capture' : 'target');
      const coordR = fi === 0 ? `<span class="cr">${r}</span>` : '';
      const coordF = ri === 7 ? `<span class="cf">${f}</span>` : '';
      const mk = this.marks[sq];
      const mark = mk ? `<span class="mark" style="--mk:${mk.color}">${mk.label ?? ''}</span>` : '';
      if (mk) cls.push('marked');
      const img = p ? `<img draggable="false" src="${pieceUrl(p.color, p.type)}" alt="">` : '';
      html += `<div class="${cls.join(' ')}" data-sq="${sq}">${coordR}${coordF}${mark}${img}</div>`;
    }));
    this.sqEl.innerHTML = html;
    this.#drawArrows();
    if (lastMove && lastMove !== this.animated) {
      this.animated = lastMove;
      if (!this.dragged) this.#animate(lastMove.from, lastMove.to);
      if (lastMove.flags?.includes('k') || lastMove.flags?.includes('q')) {   // enroque: también se mueve la torre
        const r = lastMove.to[1], king = lastMove.flags.includes('k');
        this.#animate((king ? 'h' : 'a') + r, (king ? 'f' : 'd') + r);
      }
      this.dragged = false;
    }
  }

  /** Desliza la pieza de su casilla de origen a la de destino (animación FLIP). */
  #animate(from, to) {
    const a = this.el.querySelector(`[data-sq="${from}"]`), b = this.el.querySelector(`[data-sq="${to}"]`);
    const img = b?.querySelector('img');
    if (!a || !img || !img.animate) return;
    const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
    img.style.zIndex = 6;
    img.animate([{ transform: `translate(${ra.left - rb.left}px, ${ra.top - rb.top}px)` }, { transform: 'none' }],
      { duration: 220, easing: 'cubic-bezier(.2,.8,.3,1)' }).onfinish = () => { img.style.zIndex = ''; };
  }

  /** arrows: [{from, to, color, label}] */
  setArrows(arrows) { this.arrows = arrows; this.#drawArrows(); }

  /** marks: {sq: {color, label}} — colorea casillas (p.ej. % de victoria en modo entrenamiento). */
  setSquareMarks(marks) { this.marks = marks ?? {}; if (this.chess) this.render(this.chess, this.lastMove); }

  #kingSquare(color) {
    for (const row of this.chess.board()) for (const p of row) if (p && p.type === 'k' && p.color === color) return p.square;
  }

  #center(sq) {
    let f = FILES.indexOf(sq[0]), r = +sq[1] - 1;
    if (this.orientation === 'w') r = 7 - r; else f = 7 - f;
    return [f * 100 + 50, r * 100 + 50];
  }

  #drawArrows() {
    this.svg.innerHTML = this.arrows.map((a, i) => {
      const [x1, y1] = this.#center(a.from), [x2, y2] = this.#center(a.to);
      const len = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / len, uy = (y2 - y1) / len;
      const ex = x2 - ux * 28, ey = y2 - uy * 28;
      const w = 18 - i * 4;
      const head = `${x2 - ux * 8},${y2 - uy * 8} ${ex - uy * w * 1.3},${ey + ux * w * 1.3} ${ex + uy * w * 1.3},${ey - ux * w * 1.3}`;
      const label = a.label ? `<g><circle cx="${x2}" cy="${y2 - 34}" r="26" fill="${a.color}"/><text x="${x2}" y="${y2 - 27}" text-anchor="middle" font-size="22" font-weight="700" fill="#fff">${a.label}</text></g>` : '';
      return `<g opacity="${0.85 - i * 0.15}"><line x1="${x1}" y1="${y1}" x2="${ex}" y2="${ey}" stroke="${a.color}" stroke-width="${w}" stroke-linecap="round"/><polygon points="${head}" fill="${a.color}"/>${label}</g>`;
    }).join('');
  }

  #sqAt(e) { return document.elementFromPoint(e.clientX, e.clientY)?.closest('.sq')?.dataset.sq; }

  #select(sq) {
    this.selected = sq;
    const moves = sq ? this.chess.moves({ square: sq, verbose: true }) : [];
    this.targets = sq ? moves.map((m) => m.to) : null;
    // Como en chess.com: con el rey elegido, tocar (o soltar sobre) la torre también enroca.
    this.castle = {};
    for (const m of moves) if (m.flags.includes('k') || m.flags.includes('q')) {
      const rook = (m.flags.includes('k') ? 'h' : 'a') + m.to[1];
      this.castle[rook] = m.to; this.targets.push(rook);
    }
    if (this.chess) this.render(this.chess, this.lastMove);
  }

  #down(e) {
    if (!this.interactive || e.button !== 0) return;
    const sq = this.#sqAt(e);
    if (!sq) return;
    if (this.selected && this.targets?.includes(sq)) return this.#tryMove(this.selected, sq);
    const p = this.chess.get(sq);
    if (p && p.color === this.chess.turn()) {
      this.#select(sq);
      const img = this.el.querySelector(`[data-sq="${sq}"] img`);
      if (img) { this.drag = { from: sq, img, x: e.clientX, y: e.clientY }; img.classList.add('dragging'); }
    } else this.#select(null);
  }

  #move(e) {
    if (!this.drag) return;
    this.drag.img.style.transform = `translate(${e.clientX - this.drag.x}px, ${e.clientY - this.drag.y}px)`;
  }

  #up(e) {
    if (!this.drag) return;
    const { from, img } = this.drag;
    this.drag = null;
    img.style.transform = '';
    img.classList.remove('dragging');
    const to = this.#sqAt(e);
    if (to && to !== from && this.targets?.includes(to)) { this.dragged = true; this.#tryMove(from, to); }
  }

  #tryMove(from, to) {
    to = this.castle?.[to] ?? to;
    const moves = this.chess.moves({ square: from, verbose: true }).filter((m) => m.to === to);
    this.#select(null);
    if (!moves.length) return;
    if (moves[0].promotion) return this.#askPromotion(from, to);
    this.onMove(from, to);
  }

  #askPromotion(from, to) {
    const c = this.chess.turn();
    this.promoEl.innerHTML = ['q', 'r', 'b', 'n'].map((t) => `<button data-p="${t}"><img src="${pieceUrl(c, t)}" alt="${t}"></button>`).join('');
    this.promoEl.classList.remove('hidden');
    this.promoEl.onclick = (e) => {
      const p = e.target.closest('button')?.dataset.p;
      if (!p) return;
      this.promoEl.classList.add('hidden');
      this.onMove(from, to, p);
    };
  }
}
