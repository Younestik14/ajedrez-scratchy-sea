// Módulo PERSONAJES: el reparto de Scratchy SEA. Dani es el profesor; el resto son rivales ordenados por nivel.
const IMG = (id) => `/assets/characters/chibi/${id}.svg`; // chibis pixel HD con relieve (tools/chibi.py, subidos a Figma). Siguen disponibles 3d/ y las fotos .png

export const COACH = {
  id: 'dani', name: 'Dani', animal: 'Cerdo', img: IMG('dani'),
  hello: '¡Buenas! Soy Dani. Te iré comentando las jugadas, las aperturas y los trucos. ¡A por ellos!',
};

// minLevel..maxLevel: niveles de dificultad (1-20) en los que juega este personaje.
export const RIVALS = [
  { id: 'antonio',   name: 'Antonio',    animal: 'Perezoso', minLevel: 1,  maxLevel: 2,  img: IMG('antonio'),
    hello: 'Uff, qué calor... Echamos una partidita tranquila, ¿no?', win: 'Anda, he ganado sin querer.', lose: 'Bien jugado. Me voy a echar la siesta.' },
  { id: 'pedro',     name: 'Pedro',      animal: 'Tejón',    minLevel: 3,  maxLevel: 4,  img: IMG('pedro'),
    hello: 'Pregunta de examen: ¿sabes defender f7?', win: 'Suspenso, pero hay recuperación.', lose: 'Aprobado con nota.' },
  { id: 'roberto',   name: 'Roberto',    animal: 'Cobaya',   minLevel: 5,  maxLevel: 6,  img: IMG('roberto'),
    hello: 'Esta obra la dirijo yo. Casco puesto y a jugar.', win: 'Obra terminada en plazo.', lose: 'Me has parado la obra.' },
  { id: 'quintans',  name: 'Quintans',   animal: 'Oso',      minLevel: 7,  maxLevel: 8,  img: IMG('quintans'),
    hello: 'Siempre listo, como buen scout.', win: 'Insignia de ajedrez para mí.', lose: 'Te ganaste la insignia.' },
  { id: 'younes',    name: 'Younes',     animal: 'Camello',  minLevel: 9,  maxLevel: 10, img: IMG('younes'),
    hello: 'Duelo de ajedrez. Que gane el mejor.', win: 'Duelo ganado.', lose: 'Buen duelo, me la apunto.' },
  { id: 'carlos',    name: 'Carlos',     animal: 'Lobo',     minLevel: 11, maxLevel: 12, img: IMG('carlos'),
    hello: '¡Che! Preparo el mate y jugamos.', win: 'Mate y matecito, boludo.', lose: 'Qué grande, che.' },
  { id: 'danilargo', name: 'Dani Largo', animal: 'Jirafa',   minLevel: 13, maxLevel: 15, img: IMG('danilargo'),
    hello: 'Con el 10 a la espalda. Tanda de penaltis... digo, de jugadas.', win: '¡Golazo!', lose: 'Me has parado el penalti.' },
  { id: 'paredes',   name: 'Paredes',    animal: 'Mapache',  minLevel: 16, maxLevel: 18, img: IMG('paredes'),
    hello: '¿Qué cable cortas? Dos son buenos y uno hace PUM.', win: 'PUM. Cable equivocado.', lose: 'Has cortado el cable bueno.' },
  { id: 'laureano',  name: 'Laureano',   animal: 'La Parca', minLevel: 19, maxLevel: 20, img: IMG('laureano'),
    hello: 'Todas las partidas terminan conmigo...', win: 'Fin de la run.', lose: '¿Me has ganado? Imposible... volveré.' },
];

export const rivalForLevel = (level) => RIVALS.find((r) => level >= r.minLevel && level <= r.maxLevel) ?? RIVALS.at(-1);
