"""Ironhold relief kit. Run Blender in background mode from the repo root.

Each piece has one origin, one material and one draw call. Coordinates match
capital.ts and the masonry in architecture.ts. Y is up, +Z faces the avenue.
"""
import bpy
import math
from pathlib import Path
from mathutils import Vector

bpy.ops.wm.read_factory_settings(use_empty=True)
root = Path(__file__).resolve().parents[1]
vertices, polygons, colours = [], [], []
oak, cedar, pine, brass, shadow = 0x4B2D23, 0x98542F, 0xD29857, 0xF5BD58, 0x261B1D
steel, slate, blue, silk, cut, lime = 0x505664, 0x243450, 0x345382, 0xF9DDA9, 0xAE9481, 0xE2CAB1
wine, patina, flame = 0x9E3833, 0x34877B, 0xFFAB32
tau = math.tau
sides = (-1, 1)


def face(colour, points):
    start = len(vertices)
    vertices.extend((x, -z, y) for x, y, z in points)
    polygons.append(tuple(range(start, start + len(points))))
    colours.append(colour)


def beam(colour, a, b, radius, end=None, n=8, phase=0):
    a, b = Vector(a), Vector(b)
    axis = (b-a).normalized()
    u = axis.cross(Vector((0, 0, 1) if abs(axis.z)<.98 else (1, 0, 0))).normalized()
    v = axis.cross(u)
    rings = []
    for p,r in ((a,radius), (b,radius if end is None else end)):
        ring = []
        for i in range(n):
            angle = tau*i/n + phase
            ring.append(p + r*(math.cos(angle)*u+math.sin(angle)*v))
        rings.append(ring)
    lo, hi = rings
    face(colour, lo[::-1])
    face(colour, hi)
    for i in range(n):
        face(colour, [lo[i-1],lo[i],hi[i],hi[i-1]])


def box(c,x,y,z,w,h,d,angle=0):
    def point(a,b,k):
        return (x + (a*w*math.cos(angle)-b*h*math.sin(angle))/2,
                y + (b*h*math.cos(angle)+a*w*math.sin(angle))/2, z+k*d/2)
    lo, hi = [[point(a,b,k) for a,b in ((-1,-1),(1,-1),(1,1),(-1,1))] for k in sides]
    face(c,lo[::-1])
    face(c,hi)
    for i in range(4):
        face(c,[lo[i-1],lo[i],hi[i],hi[i-1]])


def finish(name):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], polygons)
    mesh.update()
    assert not mesh.validate(), name
    color = mesh.color_attributes.new(name="Color", type='BYTE_COLOR', domain='CORNER')
    for poly, c in zip(mesh.polygons, colours):
        # Bake a little contact shading under cornices and down at street level.
        for i in poly.loop_indices:
            h = mesh.vertices[mesh.loops[i].vertex_index].co.z
            value = min(1, .7 + .7*max(0,h)) * (.82 if poly.normal.z<-.4 else 1)
            color.data[i].color_srgb = [value*((c>>shift)&255)/255 for shift in (16,8,0)]+[1]
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    vertices.clear()
    polygons.clear()
    colours.clear()


def band(x, y, z, r, h, c, top=None):
    beam(c,(x,y,z),(x,y+h,z),r,top,12)


def turret(x,y,z,r,h):
    band(x,y,z,r,h,cut)
    for i in range(8):
        a = i*tau/8
        dx, dz = math.sin(a), math.cos(a)
        beam(lime,(x+r*dx,y,z+r*dz),(x+r*dx,y+h,z+r*dz),r*.13,n=5)
        dx, dz = math.sin(a+tau/16)*r, math.cos(a+tau/16)*r
        beam(shadow,(x+dx,y+h*.26,z+dz),(x+dx,y+h*.83,z+dz),r*.15,n=5)
    band(x,y+h-.17,z,r,.14,lime,r*1.23)
    band(x,y+h-.03,z,r*1.25,.06,brass)
    for i in range(4):
        band(x,y+h+i*r*.6,z,r*(1.34-.31*i),r*.61,slate if i%2 else blue,r*(.96-.3*i))
    band(x,y+h+r*2.35,z,.05,.31,brass,.009)


def arch(x,y,z,r,c):
    for i in range(13):
        a = (i+.5)*math.pi/13
        box(brass if i==6 else c,x+math.cos(a)*r,y+math.sin(a)*r,z,
            .29*r if i==6 else .21*r,.212*r,.14,a)


def lamp(x,y,z):
    band(x,y,z,.082,.07,steel,.14)
    band(x,y+.07,z,.113,.2,flame,.106)
    band(x,y+.27,z,.155,.14,brass,.018)
    for d in sides:
        box(oak,x+d*.087,y+.165,z+.067,.018,.23,.022)


def sign(x,y,z,r,c):
    for rr,depth,tint in ((r,0,brass),(.81*r,.023,c)):
        beam(tint,(x,y,z+depth),(x,y,z+.035+depth),rr,n=8,phase=math.pi/8)
    box(brass,x,y,z+.065,r*.67,r*.67,.03,math.pi/4)


# Gatehouse. The same trestles carry the stone arcades and the high crown.
for d in sides:
    x=d*1.93
    for z in (-.03,-.68):
        box(oak,x,.92,z,.15,1.8,.14)
        box(pine,x,.32,z,.21,.23,.22)
    beam(cedar,(x,.78,0),(d*1.29,1.57,0),.068,n=5)
    box(oak,d*1.54,1.61,-.04,1.15,.12,.13)
    lamp(x,1.76,-.03)
    for j in range(6):
        box(cedar if j%2 else pine, d*1.53,1.72+j*.083,-.03-j*.122,1.24,.08,.18)
    box(blue,x,.97,.07,.29,.86,.04)
    sign(x,1.1,.11,.14,blue)
arch(0,1.465,-.258,.543,pine)
finish("Keep1")

for d in sides:
    x=2.39*d
    turret(x,.13,-2.62,.39,2.52)
    for j in range(4):
        box(lime if j%2 else cut,x,.17+j*.29,-.29-j*.07,.51-.04*j,.29,.87)
    for j in range(4):
        box(cut,d*(1.17+j*.29),1.81,-.65,.18,.35,.32)
    sign(d*.85,2.06,-.31,.172,blue)
finish("Keep2")

for d in sides:
    turret(1.37*d,2.92,-3.1,.43,1.97)
    turret(1.09*d,2.96,-2.16,.258,1.49)
    box(lime,1.55*d,2.71,-1.47,.15,1.17,.23)
    box(brass,1.55*d,3.3,-1.47,.24,.14,.29)
turret(.32,3.17,-3.18,.56,2.32)
sign(0,2.47,-.28,.32,blue)
finish("Keep3")


# Market stalls, with striped awnings, flanking the clock tower.
for d in sides:
    x=d*.83
    for j in range(7):
        box(wine if j%2 else silk,x+(j-3)*.116,.97,.94,.115,.06,.57)
        box(wine if j%2 else silk,x+(j-3)*.116,.87,1.2,.115,.17,.036)
        box(pine,x+(j-3)*.112,.2,1.06,.104,.38,.35)
    for k in sides:
        box(oak,x+k*.36,.5,1.14,.043,.96,.043)
    box(cedar,x,.4,1.05,.82,.055,.45)
    for j,c in enumerate((wine,brass,patina)):
        band(x+(j-1)*.21,.43,1.06,.098,.095,c,.054)
finish("Plot0")

# Hall of Vows, the rose window and votive lights.
for i in range(12):
    a=tau*i/12
    box(brass,.311*math.cos(a),1.28+.311*math.sin(a),.943,.046,.16,.056,a)
for d in sides:
    lamp(.48*d,0,1.12)
    box(lime,.42*d,.79,.885,.107,1.56,.117)
arch(0,.61,.955,.278,lime)
finish("Plot1")

# Barracks. Trophies stand above the ridge.
for d in sides:
    beam(steel,(-.58*d,1.24,.037),(.58*d,2.38,.037),.048,n=5)
    beam(lime,(.58*d,2.38,.037),(.73*d,2.54,.037),.113,.009,n=4)
    box(oak,d*.43,.5,.75,.054,1,.054)
    sign(d*.43,.6,.77,.245,wine)
sign(0,1.89,.081,.32,wine)
finish("Plot2")

# Blacksmith. Cast bands, arched firebox and the bellows wheel.
arch(-.74,.56,.594,.333,cut)
for j in range(4):
    box(steel,-.74,1.41+.34*j,0,.49,.074,.53)
for i in range(8):
    a=tau*i/8
    box(oak,.94,.426,.918,.35,.047,.097,a)
    box(cedar,.94+.37*math.cos(a),.426+.37*math.sin(a),.918,.083,.32,.107,a)
sign(.94,.426,.966,.113,steel)
finish("Plot3")

# Academy. An equatorial gallery and a brass sighting tube.
for j in range(16):
    a=tau*j/16
    band(1.122*math.sin(a),1.49,1.122*math.cos(a),.026,.34,brass)
    beam(brass,(1.122*math.sin(a),1.84,1.122*math.cos(a)),
         (1.122*math.sin(a+tau/16),1.84,1.122*math.cos(a+tau/16)),.026,n=5)
beam(brass,(.37,2.12,.07),(1.39,2.96,.14),.12,.189)
beam(steel,(1.3,2.89,.134),(1.41,2.98,.14),.217)
finish("Plot4")

# Infirmary. Herb beds and a green canvas apothecary porch.
for d in sides:
    for j in range(4):
        x=d*(.55+j*.15)
        band(x,.36,.91,.074,.24,patina,.032)
        band(x,.6,.91,.052,.082,wine if j%2 else silk,.03)
    box(oak,d*.37,.52,1.09,.069,1.04,.069)
    box(patina,d*.21,1.03,.86,.46,.075,.63,-.31*d)
finish("Plot5")

# Ramparts and watchtower.
arch(0,1.02,.304,.681,lime)
for d in sides:
    box(cut,d*.654,.505,.304,.121,1.016,.138)
    lamp(d*1.72,1.07,.08)
sign(0,1.68,.388,.197,blue)
finish("Plot6")
for i in range(8):
    a=tau*i/8
    x,z = math.sin(a), math.cos(a)
    beam(oak,(.56*x,1.26,.56*z),(.88*x,1.92,.88*z),.041)
    band(.87*x,1.95,.87*z,.034,.38,oak)
    beam(cedar,(.87*x,2.32,.87*z),(.87*math.sin(a+tau/8),2.32,.87*math.cos(a+tau/8)),.048)
band(0,1.89,0,.916,.08,cedar)
lamp(0,1.98,.85)
finish("Plot7")

# Stable loft and hay wagon.
for d in sides:
    box(oak,d*1.02,.81,.41,.068,1.62,.078)
    beam(cedar,(d*1.02,.97,.41),(d*.34,1.59,.41),.051)
    beam(oak,(.17+d*.29,.19,.81),(.17+d*.29,.19,.92),.182,n=10)
    band(.17+d*.13,.43,.85,.153,.17,pine)
box(cedar,.17,.29,.85,.56,.26,.38)
finish("Plot8")

bpy.ops.wm.save_as_mainfile(filepath=str(root/".cache"/"ironhold.blend"), compress=True)
bpy.ops.export_scene.gltf(
    filepath=str(root/"public"/"atlas"/"ironhold.glb"), export_format='GLB',
    export_vertex_color='ACTIVE', export_materials='NONE', export_normals=True)
