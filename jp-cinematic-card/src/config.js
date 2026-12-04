// Especificações do filme e medidas compartilhadas por todos os sistemas.
export const FILM = {
  id: 'cartao',
  width: 1080,
  height: 1920,
  fps: 60,
  duration: 15,
  get frames() { return this.fps * this.duration; },
  shutter: 0.5, // fração do intervalo do quadro com o obturador aberto (180°)
  scenes: [],
  audio: '',
  file: '',
  label: '',
};

// Cartão em unidades de mundo. Proporção exata da página do PDF (374.16 x 242.16 pt).
const W = 3.0;
export const CARD = {
  width: W,
  height: W * (242.16 / 374.16),
  thickness: 0.038,
  bevel: 0.009,
  corner: 0.035,
};

// Posição dos elementos da arte em uv (origem embaixo/esquerda, como o three.js lê a textura).
export const ART = {
  front: {
    logo: [0.5, 1 - 0.445],      // centro do hexágono
    hexHalf: [0.1425, 0.222],     // meia largura / meia altura do hexágono
    circuitOuter: 0.318,          // até onde vão os circuitos, medido a partir do centro
    circuitV: [1 - 0.515, 1 - 0.355],
  },
  back: {
    logo: [0.31, 1 - 0.2535],
    hexHalf: [0.0975, 0.151],
    circuitOuter: 0.232,
    circuitV: [1 - 0.31, 1 - 0.2],
  },
};

export const FLOOR_Y = -1.25;

export const SCENES = [
  { t: 0, name: '01 — A origem da identidade' },
  { t: 2.5, name: '02 — Revelação do monograma' },
  { t: 5, name: '03 — Hero shot tridimensional' },
  { t: 8, name: '04 — Do físico ao digital' },
  { t: 10.5, name: '05 — Identidade profissional' },
  { t: 13, name: '06 — Assinatura cinematográfica' },
];

const SCENES_ESCRITORIO = [
  { t: 0, name: '01 — O convite' },
  { t: 3, name: '02 — O contato direto' },
  { t: 5.6, name: '03 — O escritório inteiro' },
  { t: 8.6, name: '04 — Por dentro do site' },
  { t: 13.2, name: '05 — Assinatura' },
];

// Filmes do projeto. `?film=<id>` na URL escolhe qual carregar.
export const FILMS = {
  cartao: { label: 'Cartão de visitas', duration: 15, scenes: SCENES, audio: 'jp-sound.wav', file: 'jp-cinematic-card' },
  escritorio: { label: 'Escritório virtual (cartão + site)', duration: 17, scenes: SCENES_ESCRITORIO, audio: 'jp-escritorio.wav', file: 'jp-escritorio-virtual' },
};

export function selectFilm(id) {
  const key = FILMS[id] ? id : 'cartao';
  Object.assign(FILM, FILMS[key], { id: key });
  return FILM;
}
selectFilm('cartao');

export const PALETTE = {
  black: 0x000000,
  graphite: 0x101010,
  metalGrey: 0x757575,
  silver: 0xc0c0c0,
  coldWhite: 0xf5f5f5,
  gold: 0xd4af6a,
};
