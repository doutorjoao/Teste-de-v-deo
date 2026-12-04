// Preview interativo: reprodução, pausa, timeline, reinício, som e exportação em MP4.
import { FILM, FILMS, selectFilm } from './config.js';
import { createFilm } from './film.js';
import { exportMP4 } from './export.js';
import './ui.css';

const params = new URLSearchParams(location.search);
const renderMode = params.has('render');
selectFilm(params.get('film'));
if (renderMode) document.body.classList.add('render');

const $ = (id) => document.getElementById(id);
const canvas = $('film');
const audio = new Audio();
if (!renderMode) { audio.src = import.meta.env.BASE_URL + 'audio/' + FILM.audio; audio.preload = 'auto'; }

const film = await createFilm(canvas);
$('loading').remove();

// API usada pelo renderizador offline (scripts/render.mjs).
window.__film = {
  frames: FILM.frames,
  renderFrame: (i, samples) => film.renderFrame(i, samples),
  png: () => canvas.toDataURL('image/png'),
  renderCover: (samples) => film.renderCover(samples),
};

let frame = 0;
let playing = false;
let exporting = false;
let startClock = 0;
let startFrame = 0;

const fmt = (t) => t.toFixed(2).padStart(5, '0');

function show(i, samples) {
  frame = Math.max(0, Math.min(FILM.frames - 1, i));
  film.renderFrame(frame, samples ?? Number($('quality').value));
  const t = frame / FILM.fps;
  $('scrub').value = frame;
  $('time').textContent = `${fmt(t)} / ${fmt(FILM.duration)}`;
  $('scene').textContent = 'Cena ' + [...FILM.scenes].reverse().find((s) => t >= s.t).name;
}

function setPlaying(p) {
  playing = p;
  $('play').textContent = p ? '❚❚ Pausar' : '▶ Reproduzir';
  if (p) {
    if (frame >= FILM.frames - 1) frame = 0;
    startClock = performance.now();
    startFrame = frame;
    if ($('sound').checked) {
      audio.currentTime = frame / FILM.fps;
      audio.play().catch(() => {});
    }
    requestAnimationFrame(tick);
  } else {
    audio.pause();
    show(frame); // quadro parado na qualidade escolhida
  }
}

// A reprodução segue o relógio (pula quadros se o dispositivo for lento): o tempo do filme
// nunca depende da taxa de quadros da máquina.
function tick(now) {
  if (!playing || exporting) return;
  const i = startFrame + Math.floor(((now - startClock) / 1000) * FILM.fps);
  if (i >= FILM.frames) { show(FILM.frames - 1, 1); setPlaying(false); return; }
  show(i, Math.min(4, Number($('quality').value)));
  requestAnimationFrame(tick);
}

if (!renderMode) {
  $('scrub').max = FILM.frames - 1;
  for (const [id, f] of Object.entries(FILMS)) $('filmSelect').add(new Option(f.label, id, false, id === FILM.id));
  $('filmSelect').onchange = (e) => { location.search = '?film=' + e.target.value; };
  $('hint').textContent = `1080 × 1920 · 60 fps · ${FILM.duration} s. A exportação renderiza quadro a quadro (16 amostras por quadro: motion blur, profundidade de campo e antialiasing) — não depende da velocidade do dispositivo.`;
  for (const s of FILM.scenes) {
    const x = (s.t / FILM.duration) * 100;
    $('marks').insertAdjacentHTML('beforeend', `<i style="left:${x}%"></i><b style="left:${x + 8}%">${s.name.slice(0, 2)}</b>`);
  }
  $('play').onclick = () => setPlaying(!playing);
  $('restart').onclick = () => { setPlaying(false); show(0); setPlaying(true); };
  $('scrub').oninput = (e) => { if (playing) setPlaying(false); show(Number(e.target.value), 1); };
  $('scrub').onchange = (e) => show(Number(e.target.value));
  $('quality').onchange = () => { if (!playing) show(frame); };
  $('sound').onchange = () => { if (!$('sound').checked) audio.pause(); else if (playing) { audio.currentTime = frame / FILM.fps; audio.play().catch(() => {}); } };
  addEventListener('keydown', (e) => {
    if (e.target.tagName === 'SELECT') return;
    if (e.code === 'Space') { e.preventDefault(); setPlaying(!playing); }
    if (e.code === 'KeyR') $('restart').click();
    if (e.code === 'ArrowRight') { setPlaying(false); show(frame + 1); }
    if (e.code === 'ArrowLeft') { setPlaying(false); show(frame - 1); }
  });
  $('export').onclick = async () => {
    if (exporting) return;
    setPlaying(false);
    exporting = true;
    $('export').disabled = true;
    try {
      await exportMP4({
        film,
        withAudio: $('exportSound').checked,
        audioUrl: import.meta.env.BASE_URL + 'audio/' + FILM.audio,
        onProgress: (i, n, note) => { $('exportStatus').textContent = note ?? `Renderizando ${i}/${n}`; },
      });
      $('exportStatus').textContent = 'MP4 exportado.';
    } catch (err) {
      console.error(err);
      $('exportStatus').textContent = 'Falha: ' + err.message;
    }
    exporting = false;
    $('export').disabled = false;
    show(frame);
  };
  show(Number(params.get('f') ?? 0));
}
window.__film.ready = true;
