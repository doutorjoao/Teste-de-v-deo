// Exportação em MP4 direto do navegador: cada quadro é renderizado de forma determinística
// e codificado com WebCodecs (H.264; VP9 como alternativa), multiplexado com mp4-muxer.
import { Muxer, ArrayBufferTarget } from 'mp4-muxer';
import { FILM } from './config.js';

const VIDEO_CODECS = [
  { codec: 'avc1.640034', mux: 'avc' },
  { codec: 'avc1.4d0034', mux: 'avc' },
  { codec: 'vp09.00.51.08', mux: 'vp9' },
];

async function pickVideoCodec(base) {
  for (const c of VIDEO_CODECS) {
    const cfg = { ...base, codec: c.codec };
    if ((await VideoEncoder.isConfigSupported(cfg)).supported) return { cfg, mux: c.mux };
  }
  throw new Error('Nenhum codificador de vídeo disponível neste navegador');
}

async function decodeAudio(url) {
  const buf = await (await fetch(url)).arrayBuffer();
  const ctx = new OfflineAudioContext(2, 48000 * FILM.duration, 48000);
  return ctx.decodeAudioData(buf);
}

export async function exportMP4({ film, withAudio, audioUrl, samples = 16, onProgress }) {
  if (!('VideoEncoder' in window)) throw new Error('WebCodecs indisponível (use Chrome ou Edge recentes)');
  const { width, height, fps, frames } = FILM;
  const { cfg, mux } = await pickVideoCodec({ width, height, bitrate: 24_000_000, framerate: fps });

  let audioBuffer = null;
  let audioCfg = null;
  if (withAudio && 'AudioEncoder' in window) {
    audioCfg = { codec: 'mp4a.40.2', sampleRate: 48000, numberOfChannels: 2, bitrate: 256_000 };
    if ((await AudioEncoder.isConfigSupported(audioCfg)).supported) audioBuffer = await decodeAudio(audioUrl);
    else audioCfg = null;
  }

  const muxer = new Muxer({
    target: new ArrayBufferTarget(),
    video: { codec: mux, width, height, frameRate: fps },
    audio: audioBuffer ? { codec: 'aac', sampleRate: 48000, numberOfChannels: 2 } : undefined,
    fastStart: 'in-memory',
  });

  let failure = null;
  const venc = new VideoEncoder({ output: (chunk, meta) => muxer.addVideoChunk(chunk, meta), error: (e) => { failure = e; } });
  venc.configure(cfg);

  for (let i = 0; i < frames; i++) {
    if (failure) throw failure;
    film.renderFrame(i, samples);
    const vf = new VideoFrame(film.canvas, { timestamp: Math.round((i * 1e6) / fps), duration: Math.round(1e6 / fps) });
    venc.encode(vf, { keyFrame: i % fps === 0 });
    vf.close();
    onProgress?.(i + 1, frames);
    // Devolve o controle ao navegador e segura a fila do codificador.
    if (venc.encodeQueueSize > 4 || i % 2 === 0) await new Promise((r) => setTimeout(r, 0));
  }
  await venc.flush();
  venc.close();

  if (audioBuffer) {
    onProgress?.(frames, frames, 'Codificando áudio…');
    const aenc = new AudioEncoder({ output: (chunk, meta) => muxer.addAudioChunk(chunk, meta), error: (e) => { failure = e; } });
    aenc.configure(audioCfg);
    const total = Math.min(audioBuffer.length, 48000 * FILM.duration);
    const block = 4800;
    const ch = [audioBuffer.getChannelData(0), audioBuffer.getChannelData(audioBuffer.numberOfChannels > 1 ? 1 : 0)];
    for (let o = 0; o < total; o += block) {
      const n = Math.min(block, total - o);
      const data = new Float32Array(n * 2);
      data.set(ch[0].subarray(o, o + n), 0);
      data.set(ch[1].subarray(o, o + n), n);
      const ad = new AudioData({ format: 'f32-planar', sampleRate: 48000, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round((o * 1e6) / 48000), data });
      aenc.encode(ad);
      ad.close();
    }
    await aenc.flush();
    aenc.close();
  }
  if (failure) throw failure;

  muxer.finalize();
  const blob = new Blob([muxer.target.buffer], { type: 'video/mp4' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = audioBuffer ? 'jp-cinematic-card.mp4' : 'jp-cinematic-card-sem-som.mp4';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
  return blob;
}
