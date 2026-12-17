// Pantallas de la app: menú, configurar partida, skins y partida. Solo navegación; la lógica vive en src/modules.
import { Game } from '../modules/game/game.js';
import { RIVALS, COACH, rivalForLevel } from '../modules/characters/characters.js';
import { adaptiveLevel, getPlayerElo, levelElo } from '../modules/difficulty/difficulty.js';
import { PIECE_SETS, BOARD_THEMES, getSkins, setSkins, pieceUrl } from '../modules/skins/skins.js';
import { mountIcons } from '../modules/ui/icons.js';

const $ = (id) => document.getElementById(id);
let mode = 'normal';
let game = null;

function show(id) {
  document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('hidden', s.id !== id));
  if (id === 'menu') $('menu-elo').textContent = getPlayerElo();
  if (id === 'setup') updateSetup();
  if (id === 'settings') renderSettings();
}

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-go]');
  if (!b) return;
  if (b.dataset.mode) mode = b.dataset.mode;
  show(b.dataset.go);
});

// ---------- Menú: reparto de personajes ----------
$('cast').innerHTML = [COACH, ...RIVALS].map((c) =>
  `<figure><img src="${c.img}" alt="${c.name}"><figcaption>${c.name}<small>${c === COACH ? 'Profesor' : `Nivel ${c.minLevel}-${c.maxLevel}`}</small></figcaption></figure>`).join('');

// ---------- Configurar partida ----------
const diff = () => document.querySelector('input[name=diff]:checked').value;
const chosenLevel = () => (diff() === 'adaptive' ? adaptiveLevel() : +$('level').value);

function updateSetup() {
  $('setup-title').textContent = mode === 'entreno' ? 'Modo entrenamiento' : 'Jugar contra el bot';
  const a = adaptiveLevel();
  $('adaptive-pick').textContent = `Tu Elo ${getPlayerElo()} → nivel ${a}: ${rivalForLevel(a).name}`;
  const m = +$('level').value;
  $('manual-pick').textContent = `Nivel ${m} (≈${levelElo(m)} Elo): ${rivalForLevel(m).name}`;
  const r = rivalForLevel(chosenLevel());
  $('rival-img').src = r.img;
  $('rival-name').textContent = `${r.name} · ${r.animal}`;
  $('rival-hello').textContent = `"${r.hello}"`;
}
$('level').addEventListener('input', () => { document.querySelector('input[name=diff][value=manual]').checked = true; updateSetup(); });
document.querySelectorAll('input[name=diff]').forEach((i) => i.addEventListener('change', updateSetup));

const gameUi = {
  board: $('board'), rivalImg: $('g-rival-img'), rivalName: $('g-rival-name'), rivalLevel: $('g-rival-level'),
  modeTag: $('g-mode'), opening: $('g-opening'), training: $('g-training'), trainingList: $('g-training-list'),
  coachImg: $('g-coach-img'), feed: $('g-feed'), moves: $('g-moves'), evalBar: $('eval-bar'), evalFill: $('eval-fill'),
  evalText: $('eval-text'), hintBtn: $('g-hint'), undoBtn: $('g-undo'), resignBtn: $('g-resign'), exitBtn: $('g-exit'), result: $('g-result'),
};

function startGame() {
  game?.destroy();
  gameUi.result.classList.add('hidden');
  gameUi.opening.textContent = 'Apertura: —';
  show('game');
  const opts = { mode, level: chosenLevel(), adaptive: diff() === 'adaptive', color: document.querySelector('input[name=color]:checked').value };
  game = new Game(gameUi, opts, () => { game.destroy(); show('menu'); });
}
$('start-btn').onclick = startGame;
$('g-again').onclick = startGame;
$('g-menu').onclick = () => { game?.destroy(); gameUi.result.classList.add('hidden'); show('menu'); };

// ---------- Skins ----------
function renderSettings() {
  const s = getSkins();
  $('piece-options').innerHTML = PIECE_SETS.map((p) => `<button class="opt ${s.pieces === p.id ? 'on' : ''}" data-pieces="${p.id}">
    <span class="pv">${['k', 'q', 'n'].map((t) => `<img src="${pieceUrl('w', t, p.id)}" alt="">`).join('')}${['k', 'q', 'n'].map((t) => `<img src="${pieceUrl('b', t, p.id)}" alt="">`).join('')}</span>${p.name}</button>`).join('');
  $('board-options').innerHTML = BOARD_THEMES.map((t) => `<button class="opt ${s.board === t.id ? 'on' : ''}" data-board="${t.id}">
    <span class="mini" style="--light:${t.light};--dark:${t.dark}">${'<i></i>'.repeat(16)}</span>${t.name}</button>`).join('');
}
$('settings').addEventListener('click', (e) => {
  const b = e.target.closest('.opt');
  if (!b) return;
  setSkins(b.dataset.pieces ? { pieces: b.dataset.pieces } : { board: b.dataset.board });
  renderSettings();
});

mountIcons();
show('menu');
