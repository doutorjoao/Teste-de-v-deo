# JP | Cinematic 3D Business Card

Filme publicitário tridimensional do cartão de visitas de João Pedro Gomes dos Santos
(Direito Digital | Crimes Cibernéticos). 1080 × 1920, 9:16, 15 s, 60 fps.

Renderização 3D real em WebGL (Three.js + GLSL), timeline determinística em GSAP, as duas
páginas do PDF original usadas diretamente como texturas das faces do cartão.

## Entregas

| Arquivo | O que é |
| --- | --- |
| `output/jp-cinematic-card.mp4` | Filme final com trilha sonora (H.264 + AAC) |
| `output/jp-cinematic-card-sem-som.mp4` | Versão sem trilha sonora |
| `public/textures/` | Texturas extraídas do PDF + mapas PBR (albedo, ORM, normal) |
| `public/audio/jp-sound.wav` | Sound design sintetizado (48 kHz estéreo) |
| `reference/cartao-jp.pdf` | PDF original do cartão |

## Segundo filme: "Escritório virtual" (cartão + site)

`output/jp-escritorio-virtual.mp4` (e `-sem-som.mp4`) — 17 s, mesmo formato. O cartão dourado
faz o convite e o site aparece num celular 3D, com legendas sincronizadas.

| Tempo | Cena | Legenda |
| --- | --- | --- |
| 0 – 3 s | 01 O convite | "Já conhece o nosso escritório virtual?" |
| 3 – 5,6 s | 02 O contato direto | "No cartão, o contato direto." (verso: nome, contatos, QR Code) |
| 5,6 – 8,6 s | 03 O escritório inteiro | "No site, o escritório inteiro." (o celular emerge da superfície e a tela acende) |
| 8,6 – 13,2 s | 04 Por dentro do site | Golpes do momento · Teste rápido · Triagem do caso |
| 13,2 – 17 s | 05 Assinatura | "Seu escritório virtual está a um toque." + endereço do site |

- O QR Code do cartão abre o WhatsApp, não o site — por isso o roteiro separa "contato direto"
  (cartão) de "escritório inteiro" (site).
- As telas do site são capturas reais da versão para celular (`npm run capture-site` refaz
  `public/textures/site_strip.jpg` quando o site mudar).
- Legendas e tempos: `ESCRITORIO_CUES` em `src/timeline/escritorio.js`.
- Render: `npm run render -- --film escritorio`. Trilha: `npm run audio -- escritorio`.
- No preview, o seletor "Filme" alterna entre os dois.
- Capa do vídeo: `npm run cover` gera `output/capa-escritorio-virtual.png` e `.jpg`
  (texto e enquadramento em `ESCRITORIO_COVER`, no mesmo arquivo das legendas).

## Rodar

```bash
npm install
npm run dev        # preview interativo em http://localhost:5173
```

No preview: reproduzir/pausar (espaço), reiniciar (R), linha do tempo com as seis cenas,
setas ← → para avançar quadro a quadro, qualidade do preview, trilha sonora e
**Exportar MP4** (WebCodecs, direto do navegador — Chrome ou Edge).

```bash
npm run textures   # refaz as texturas a partir do PDF (precisa do pdftoppm / poppler)
npm run audio      # refaz a trilha sonora
npm run render     # render offline: quadros PNG -> MP4 com e sem som (precisa de ffmpeg e Playwright)
npm run still -- 2.7 6.5 11.8 --samples 12   # quadros avulsos para revisão em output/stills
```

`npm run render` aceita `--samples` (padrão 16), `--workers` (padrão 4) e reaproveita os
quadros já prontos em `output/frames`. Os MP4 deste repositório foram gerados com 12 amostras.

## Roteiro

| Tempo | Cena | O que acontece |
| --- | --- | --- |
| 0 – 2,5 s | 01 A origem da identidade | Preto absoluto, macro; uma linha de luz percorre a microtextura; pulsos nos circuitos |
| 2,5 – 5 s | 02 Revelação do monograma | Impacto no JP; **colorização**: o prateado vira dourado a partir do monograma; a câmera se afasta |
| 5 – 8 s | 03 Hero shot | O cartão flutua sobre a superfície polida; órbita de câmera, espessura e chanfro |
| 8 – 10,5 s | 04 Do físico ao digital | Giro contínuo até o verso; hexágono e trilhas da marca se expandem em 3D e se recolhem |
| 10,5 – 13 s | 05 Identidade profissional | Verso frontal, rack focus, push-in lento; nome, especialidade e QR Code |
| 13 – 15 s | 06 Assinatura | Retorno à frente, segunda instância com o verso, assinatura tipográfica, fade para preto |

## Como é feito

- **Fidelidade à arte.** `scripts/build-textures.mjs` rasteriza as duas páginas do PDF na
  resolução nativa das imagens embutidas (1559 × 1009) e as reamostra em Lanczos. Nenhum
  elemento é redesenhado: os efeitos de luz e a colorização atuam sobre os próprios pixels
  da arte. O QR Code fica fora da máscara metálica — não recebe reflexo, colorização,
  varredura de luz nem bloom.
- **Modelo.** Corpo extrudado com cantos e chanfro lapidado, espessura real e as duas
  faces mapeadas de ponta a ponta (`src/systems/card.js`).
- **Materiais PBR.** `MeshPhysicalMaterial` com mapas independentes de albedo, roughness,
  metallic e normal (relevo sutil do metal + grão do papel), reflexo anisotrópico
  (`src/systems/materials.js`).
- **Colorização prata → dourado.** No shader da face: uma frente circular nasce no monograma
  e troca o tom do metal pelo dourado da referência (#D4AF6A), preservando a luminância da
  arte. Canal `gold` da timeline (0 = preto e branco, 1 = dourado).
- **Iluminação.** Estúdio virtual convertido em environment map (key ampla, strip lights,
  rims, topo difuso, fill) + luzes diretas; o estúdio gira ao longo do filme
  (`src/systems/lighting.js`).
- **Palco.** Superfície preta polida com reflexo real e sombra de contato
  (`src/systems/stage.js`).
- **Câmera.** Rig orbital com lente longa (20°), foco e abertura animados
  (`src/systems/camera.js`).
- **Pós-processamento.** Cada quadro é a média de N subamostras, cada uma com um instante
  dentro do obturador de 180° (motion blur), um ponto da abertura da lente (profundidade de
  campo real) e um deslocamento subpixel (antialiasing). Depois: bloom, curva de filme,
  vinheta, grão e fade (`src/systems/post.js`).
- **Timeline.** `src/timeline/timeline.js` — uma timeline GSAP pausada, posicionada por tempo
  absoluto, com curvas `CustomEase` próprias. O quadro N é sempre idêntico, em qualquer máquina.
- **Som.** `scripts/build-audio.mjs` sintetiza a trilha (grave atmosférico, pulsos, texturas
  metálicas, whooshes, impacto na revelação, assinatura final), sincronizada com a timeline.

## Estrutura

```
src/
  config.js            especificações do filme, medidas do cartão, posição dos elementos da arte
  film.js              monta a cena e expõe renderAt(t)
  main.js / ui.css     preview interativo
  export.js            exportação MP4 no navegador (WebCodecs + mp4-muxer)
  timeline/core.js     estado inicial e construtor de timelines (GSAP)
  timeline/timeline.js roteiro do filme do cartão
  timeline/escritorio.js roteiro e legendas do filme do escritório virtual
  systems/             card, materials, lighting, stage, camera, circuits, titles, captions, phone, post
scripts/
  build-textures.mjs   PDF -> texturas PBR
  build-audio.mjs      sound design (uma trilha por filme)
  capture-site.mjs     capturas do site para a tela do celular
  render.mjs           render offline paralelo + ffmpeg
  still.mjs            quadros de revisão
```

## Ajustes rápidos

- Sem dourado (cartão prateado do PDF do início ao fim): remova a linha `key('gold', …)` em
  `src/timeline/timeline.js`.
- Momento ou duração da colorização: os dois tempos dessa mesma linha.
- Tom do dourado: `GOLD_TINT` e `GOLD` em `src/systems/materials.js`.
