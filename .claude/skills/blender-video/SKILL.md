---
name: blender-video
description: Fazer planos 3D realistas para vídeo com o Blender rodando sem janela (pip install bpy), só com processador. Use para vídeo de produto, prato giratório em loop, produto numa cena que vende, objeto ou comida em close, queda com física real, ou quando pedirem 3D com cara de real, Blender ou render. Também quando um 3D pronto está com cara de falso.
---

# Vídeo 3D com Blender

O Blender roda como módulo de Python, sem programa aberto, conector ou placa de vídeo:

```bash
python3 -m venv venv && venv/bin/pip install bpy   # ~1 GB
venv/bin/python .claude/skills/blender-video/scripts/estudio.py teste saida   # ~20 s; confere se o loop fecha
```

`scripts/estudio.py` tem as peças: `nova` (formato), `fundo_infinito`, `luz`, `camera` e `mira` (posição + foco), `material`, `torno` (objeto redondo pelo contorno), `caixa`, `rotulo`, `giro`, `renderiza`. 1 unidade = 10 cm.

## Antes de começar

Vídeo de um produto real precisa de: **foto, altura em cm e arte do rótulo**. Sem isso, peça. Não invente detalhe que não aparece na foto, e avise que o verso é suposição.

## Passos

1. **Estúdio.** `nova(1080, 1350)` para feed ou `nova(1080, 1920)` para reels, 30 fps. Luz grande e suave da esquerda, luz fina atrás para marcar a borda, câmera na altura do produto.
2. **Forma.** Tamanho real. Renderize frente e três quartos, compare com a foto e diga o que ainda está diferente.
3. **Cara de real.** Aspereza irregular (`textura`), relevo leve, quina arredondada (`borda`), sombra de contato no chão. Pele de comida, cera e folha pedem `Subsurface_Weight`.
4. **Movimento.** Giro: 180 quadros, última volta emenda na primeira. Cena: câmera chega devagar, produto nítido, fundo desfocado (`abertura` 1.5 a 4).
5. **Conferir antes de render longo.** Três quadros (começo, meio, fim) com 8 amostras e 45% do tamanho. Olhe as imagens.
6. **Render.** 16 amostras com redução de ruído, 80% do tamanho e ampliação no ffmpeg. `renderiza` pula quadro pronto, então pode parar e continuar.
7. **Consertar só o que está falso** e manter o resto.

## O que denuncia o 3D

| Parece falso | Conserto |
|---|---|
| Plástico | mais `aspero`, `textura` .15 ou mais, `relevo` |
| Flutua | encostar no chão; luz principal menor para a sombra firmar |
| Quina de faca | `borda` |
| Rótulo esticado | `rotulo` com a imagem (usa a proporção dela) |
| Papel com cara de pedra | faceta reta (`shade_flat`), não ruído macio |
| Nota ou rótulo estourado | baixar a luz até dar para ler |
| Peça atravessa outra | modificador `SHRINKWRAP` com folga, depois congelar a malha |

## Física (queda, pilha)

- Corpo simples e invisível para a física, malha detalhada presa nele para a câmera.
- Asse uma vez (`bpy.ops.ptcache.bake_all(bake=True)`) e salve o `.blend`. Depois mude luz e câmera sem recalcular.
- Deixe assentar uns 60 quadros antes de filmar.

## Tempo medido (4 núcleos, sem placa, 864x800, 16 amostras)

De 10 a 28 s por quadro. Comida é a mais lenta. Dois segundos de vídeo levam de 10 a 28 min: planos curtos, em segundo plano. O Eevee, mais rápido, não abre sem placa de vídeo.

## Entrega

MP4 H.264, `yuv420p`, `-crf 18`, `+faststart`. Confira: tamanho real, sombras, borda do rótulo, loop sem pulo, arquivo leve. Dinheiro em cena: cédula inventada, com "sem valor".
