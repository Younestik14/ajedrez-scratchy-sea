// Módulo SKINS: juegos de piezas y colores de tablero. Para añadir una skin, añade una entrada y su carpeta en assets/pieces.
const KEY = 'ajedrez.skins';

export const PIECE_SETS = [
  { id: 'pixel3d',  name: 'Pixel HD Nuclear 3D' },
  { id: 'cburnett', name: 'Clásica' },
  { id: 'merida',   name: 'Mérida' },
  { id: 'pixel',    name: 'Pixel SEA' },
];

export const BOARD_THEMES = [
  { id: 'nuclear', name: 'Nuclear',        light: '#b5c296', dark: '#2a3324' },
  { id: 'verde',  name: 'Verde',          light: '#ebecd0', dark: '#739552' },
  { id: 'madera', name: 'Madera',         light: '#f0d9b5', dark: '#b58863' },
  { id: 'mar',    name: 'Mar de Cartagena', light: '#dbe9f4', dark: '#4f7da6' },
  { id: 'cerdo',  name: 'Rosa Dani',      light: '#fbe3e8', dark: '#d77a92' },
];

export function getSkins() {
  const s = JSON.parse(localStorage.getItem(KEY) ?? '{}');
  return { pieces: s.pieces ?? 'pixel3d', board: s.board ?? 'nuclear' };
}

export function setSkins(s) { localStorage.setItem(KEY, JSON.stringify({ ...getSkins(), ...s })); }

/** URL de la imagen de una pieza: color 'w'|'b', type 'p','n',... */
export const pieceUrl = (color, type, set = getSkins().pieces) => `/assets/pieces/${set}/${color}${type.toUpperCase()}.svg`;

export const boardTheme = (id = getSkins().board) => BOARD_THEMES.find((t) => t.id === id) ?? BOARD_THEMES[0];
