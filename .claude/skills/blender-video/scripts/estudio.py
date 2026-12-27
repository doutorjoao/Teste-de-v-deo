"""Estudio 3D no Blender sem abrir janela (pip install bpy). Cada funcao e um passo do metodo da SKILL.md.
Teste:  python estudio.py teste <pasta>   -> pote num prato giratorio, quadros 1, 90 e 180, e confere se o loop fecha
Medidas em decimetros (1 unidade = 10 cm): escala boa para luz, foco e fisica."""
import bpy, math, os, sys, time
from mathutils import Vector

def nova(w=1080, h=1350, quadros=180, fps=30, amostras=32):
    "cena vazia, formato do video e motor Cycles (roda so com processador; o Eevee precisa de placa de video)"
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; r = s.render
    r.engine = "CYCLES"; s.cycles.device = "CPU"; s.cycles.samples = amostras; s.cycles.use_denoising = True
    s.cycles.max_bounces = 6; s.cycles.caustics_reflective = s.cycles.caustics_refractive = False; s.cycles.sample_clamp_indirect = 4
    r.resolution_x, r.resolution_y, r.resolution_percentage = w, h, 100; r.fps = fps; s.frame_start, s.frame_end = 1, quadros
    r.image_settings.file_format = "PNG"; r.use_persistent_data = True; r.use_motion_blur = True; r.motion_blur_shutter = .4
    s.view_settings.view_transform = "AgX"; s.view_settings.look = "AgX - Medium High Contrast"
    s.world = bpy.data.worlds.new("mundo"); return s

def mundo(cor=(1, 1, 1), forca=.3):
    s = bpy.context.scene; s.world.use_nodes = True; n = s.world.node_tree.nodes.get("Background") or s.world.node_tree.nodes.new("ShaderNodeBackground")
    n.inputs[0].default_value = (*cor, 1); n.inputs[1].default_value = forca

def material(nome, cor, aspero=.5, metal=0, textura=.15, escala=8, relevo=.05, cor2=None, imagem=None, **extra):
    """aspereza e relevo irregulares: e isso que tira a cara de plastico. extra usa o nome da entrada do
    Principled com _ no lugar do espaco: Subsurface_Weight=.3, Coat_Weight=.5, Transmission_Weight=1..."""
    m = bpy.data.materials.new(nome); m.use_nodes = True; t = m.node_tree; p = next(n for n in t.nodes if n.type == "BSDF_PRINCIPLED"); L = t.links.new
    p.inputs["Base Color"].default_value = (*cor, 1); p.inputs["Metallic"].default_value = metal; p.inputs["Roughness"].default_value = aspero
    for k, v in extra.items(): p.inputs[k.replace("_", " ")].default_value = v
    co = t.nodes.new("ShaderNodeTexCoord"); no = t.nodes.new("ShaderNodeTexNoise"); no.inputs["Scale"].default_value = escala; no.inputs["Detail"].default_value = 8
    L(co.outputs["Object"], no.inputs["Vector"])
    if textura:
        f = t.nodes.new("ShaderNodeMapRange"); f.inputs["To Min"].default_value = max(.02, aspero - textura); f.inputs["To Max"].default_value = min(1, aspero + textura)
        L(no.outputs[0], f.inputs["Value"]); L(f.outputs[0], p.inputs["Roughness"])
    if relevo:
        b = t.nodes.new("ShaderNodeBump"); b.inputs["Strength"].default_value = min(1, relevo * 4); b.inputs["Distance"].default_value = relevo
        L(no.outputs[0], b.inputs["Height"]); L(b.outputs[0], p.inputs["Normal"])
    if cor2:
        r = t.nodes.new("ShaderNodeValToRGB"); r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = .35, .65
        r.color_ramp.elements[0].color, r.color_ramp.elements[1].color = (*cor, 1), (*cor2, 1); L(no.outputs[0], r.inputs[0]); L(r.outputs[0], p.inputs["Base Color"])
    if imagem:
        i = t.nodes.new("ShaderNodeTexImage"); i.image = bpy.data.images.load(os.path.abspath(imagem)); L(co.outputs["UV"], i.inputs[0]); L(i.outputs[0], p.inputs["Base Color"])
    return m

def brilho(nome, cor, forca):
    m = material(nome, (0, 0, 0), textura=0, relevo=0); p = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    p.inputs["Emission Color"].default_value = (*cor, 1); p.inputs["Emission Strength"].default_value = forca; return m

def objeto(nome, verts, faces, mat=None, liso=True, borda=0, uvs=None):
    "malha -> objeto. borda = raio do arredondamento das quinas (quina viva denuncia o 3D)"
    me = bpy.data.meshes.new(nome); me.from_pydata(verts, [], faces); me.update(); o = bpy.data.objects.new(nome, me); bpy.context.scene.collection.objects.link(o)
    if uvs:
        u = me.uv_layers.new()
        for l in me.loops: u.data[l.index].uv = uvs[l.vertex_index]
    if mat: me.materials.append(mat)
    if liso: me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(40))
    if borda: b = o.modifiers.new("borda", "BEVEL"); b.width = borda; b.segments = 3; b.limit_method = "ANGLE"; b.harden_normals = False; me.shade_smooth()
    return o

def torno(nome, perfil, mat=None, lados=96, **k):
    "objeto redondo a partir do contorno [(raio, altura), ...]: garrafa, pote, lata, caneca, vela"
    v = [(r * math.cos(a), r * math.sin(a), z) for r, z in perfil for a in (2 * math.pi * i / lados for i in range(lados))]
    f = [(j * lados + i, j * lados + (i + 1) % lados, (j + 1) * lados + (i + 1) % lados, (j + 1) * lados + i) for j in range(len(perfil) - 1) for i in range(lados)]
    return objeto(nome, v, f, mat, uvs=[(i / lados, j / (len(perfil) - 1)) for j in range(len(perfil)) for i in range(lados)], **k)

def rotulo(raio, altura, z, imagem=None, proporcao=1, folga=.004):
    "rotulo colado na curva do objeto redondo, virado para a camera (-y). A largura sai da proporcao da imagem: nunca estica"
    if imagem: proporcao = (lambda i: i.size[0] / i.size[1])(bpy.data.images.load(os.path.abspath(imagem)))
    n, r, ang = 48, raio + folga, altura * proporcao / raio; assert ang < 2 * math.pi, "rotulo mais largo que a volta do objeto"
    v = [(r * math.sin(a), -r * math.cos(a), z + h * altura) for h in (-.5, .5) for a in (ang * (i / n - .5) for i in range(n + 1))]
    return objeto("rotulo", v, [(i, i + 1, i + n + 2, i + n + 1) for i in range(n)], material("papel", (.85, .8, .7), .75, relevo=.002, imagem=imagem), uvs=[(i / n, h) for h in (0, 1) for i in range(n + 1)])

def caixa(nome, x, y, z, mat=None, borda=.03, em=(0, 0, 0)):
    v = [(a * x / 2, b * y / 2, c * z / 2) for a in (-1, 1) for b in (-1, 1) for c in (-1, 1)]
    o = objeto(nome, v, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], mat, borda=borda); o.location = em; return o

def luz(em, alvo, forca, tam=2, cor=(1, 1, 1)):
    d = bpy.data.lights.new("luz", "AREA"); d.energy, d.size, d.color = forca, tam, cor; o = bpy.data.objects.new("luz", d); bpy.context.scene.collection.objects.link(o)
    o.location = em; o.rotation_euler = (Vector(alvo) - Vector(em)).to_track_quat("-Z", "Y").to_euler(); return o

def camera(lente=70, abertura=4):
    c = bpy.data.cameras.new("camera"); c.lens = lente; c.dof.use_dof = abertura is not None; c.dof.aperture_fstop = abertura or 8
    o = bpy.data.objects.new("camera", c); bpy.context.scene.collection.objects.link(o); bpy.context.scene.camera = o; return o

def mira(cam, quadro, em, alvo, foco=None):
    "posicao da camera num quadro; o foco fica no alvo (ou no ponto `foco`), o resto desfoca"
    cam.location = em; cam.rotation_mode = "QUATERNION"; cam.rotation_quaternion = (Vector(alvo) - Vector(em)).to_track_quat("-Z", "Y")
    cam.data.dof.focus_distance = (Vector(foco or alvo) - Vector(em)).length
    for d, p in ((cam, "location"), (cam, "rotation_quaternion"), (cam.data.dof, "focus_distance")): d.keyframe_insert(p, frame=quadro)

def fundo_infinito(cor=(.9, .9, .9), z=0):
    "chao que sobe em curva ate a parede, luz principal suave da esquerda e luz fina atras para marcar a borda"
    pts = [(-9, 0)] + [(5, 0)] + [(5 + 3 * math.sin(a), 3 - 3 * math.cos(a)) for a in (math.pi / 2 * i / 16 for i in range(1, 17))] + [(8, 14)]
    objeto("fundo", [(x, y, z + h) for y, h in pts for x in (-16, 16)], [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(pts) - 1)], material("fundo", cor, .6, relevo=.004))
    luz((-5, -3.5, 5), (0, 0, .8), 420, 4, (1, .97, .92)); luz((3.5, 4, 4), (0, 0, 1), 260, .8, (.92, .96, 1)); mundo(forca=.35)

def giro(o, quadros=180):
    "uma volta inteira; o quadro seguinte ao ultimo cai igual ao primeiro, entao o loop nao pula"
    o.driver_add("rotation_euler", 2).driver.expression = f"2*pi*(frame-1)/{quadros}"

def renderiza(pasta, quadros=None):
    "um PNG por quadro. Pula o que ja existe: se cair no meio, e so rodar de novo"
    s = bpy.context.scene; os.makedirs(pasta, exist_ok=True); t0 = time.time(); n = 0
    for q in quadros or range(s.frame_start, s.frame_end + 1):
        f = os.path.join(os.path.abspath(pasta), f"{q:04d}.png")
        if os.path.exists(f): continue
        s.frame_set(q); s.render.filepath = f; bpy.ops.render.render(write_still=True); n += 1; print(f"quadro {q}: {(time.time() - t0) / n:.1f}s por quadro", flush=True)

def teste(pasta):
    s = nova(540, 675, 180, amostras=16); fundo_infinito()
    prato = torno("prato", [(0, 0), (1.3, 0), (1.3, .12), (0, .12)], material("prato", (.8, .8, .8), .35), borda=.03)
    pote = torno("pote", [(0, .13), (.62, .13), (.62, 1.35), (0, 1.35)], material("ceramica", (.33, .14, .09), .55, textura=.2, relevo=.01), borda=.05)
    tampa = torno("tampa", [(0, 1.36), (.65, 1.36), (.65, 1.58), (0, 1.58)], material("madeira", (.35, .17, .07), .5, cor2=(.5, .28, .13), escala=3), borda=.04)
    rot = rotulo(.62, .55, .75, proporcao=1.2)
    for o in (pote, tampa, rot): o.parent = prato
    giro(prato); c = camera(70, 5.6); 
    for q, y in ((1, -7.2), (91, -6.3), (181, -7.2)): mira(c, q, (0, y, 1.7), (0, 0, .82), (0, -.62, .8))
    renderiza(pasta, [1, 90, 180, 181])
    im = [list(bpy.data.images.load(os.path.join(os.path.abspath(pasta), f"{q:04d}.png")).pixels) for q in (1, 90, 181)]
    dif = lambda a, b: sum(abs(x - y) for x, y in zip(a[::7], b[::7])) / len(a[::7])
    print("diferenca do quadro 1 para o 181 (loop):", round(dif(im[0], im[2]), 4), "| para o 90:", round(dif(im[0], im[1]), 4)); assert dif(im[0], im[2]) < .012 < dif(im[0], im[1]), "o loop nao fecha"

if __name__ == "__main__" and sys.argv[1:2] == ["teste"]: teste(sys.argv[2])
