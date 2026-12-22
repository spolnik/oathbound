"""Ironhold relief kit. Run Blender in background mode from the repo root.

Each piece has one origin, one material and one draw call. Coordinates match
capital.ts and the masonry in architecture.ts. Y is up, +Z faces the avenue.
"""
import bpy
import math
import sys
from pathlib import Path
from mathutils import Vector

bpy.ops.wm.read_factory_settings(use_empty=True)
root = Path(__file__).resolve().parents[1]
vertices, polygons, colours = [], [], []
oak, cedar, pine, brass, shadow = 0x4B2D23, 0x98542F, 0xD29857, 0xF5BD58, 0x261B1D
steel, slate, blue, silk, cut, lime = 0x505664, 0x243450, 0x345382, 0xF9DDA9, 0xAE9481, 0xE2CAB1
wine, patina, flame = 0x9E3833, 0x34877B, 0xFFAB32
# Pass -- <city> to build a regional relief kit. Ironhold remains the default.
city = sys.argv[sys.argv.index("--")+1] if "--" in sys.argv else "ironhold"
palettes = {
    # Slate roof, banner, masonry, trim, metalwork, glass, canvas.
    "briarwatch": (0x12302E,0x23665A,0x80745F,0xC7B79A,0xDEA554,0x44877D,0xD5CF94),
    "frosthaven": (0x1C3951,0x426F9E,0x6E86A7,0xEFFAFF,0xE2B077,0x65BACB,0xF5F6ED),
    "starfall": (0x17574E,0x299D88,0xBCB795,0xFFF9CC,0xF8CC63,0x81F9C6,0xE9FFE0),
    "copperhall": (0x482B28,0x8E3922,0x5D5151,0xB0784D,0xEB9C44,0xDA4628,0xE8BB6A),
    "emberfen": (0x3B2326,0x7E2520,0x715351,0xFCD2A4,0xE67B31,0xEB421F,0xC16645),
    "nightfall": (0x24172A,0x473362,0x514761,0xB9B0BB,0xC5986A,0xBD79FA,0xECD3FF),
    "redmarch": (0x241F2C,0xA01929,0x534F57,0xBDB5A1,0xF5AE42,0xFF692E,0xCF3540),
    "aether": (0x163D61,0x2674A5,0x72A9C3,0xDBF6FF,0xF6D581,0x8BFAFF,0xD5FAFF),
}
if city!="ironhold":
    slate,blue,cut,lime,brass,patina,silk=palettes[city]
    if city=="copperhall": cedar=0xB35127
    if city=="emberfen": wine=0x9E2818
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
    if city!="ironhold": regional_detail(name)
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



# Each silhouette has a structural feature visible from the world map, a
# smaller repeat on the secondary roofs and a relief on the market avenue.
def arc(x,y,z,r,lo,hi,colour,width,steps=12):
    def at(j):
        a = lo+(hi-lo)*j/steps
        return (x+math.cos(a)*r,y+math.sin(a)*r,z)
    for j in range(steps):
        beam(colour,at(j),at(j+1),width,n=5)


def bell(x,y,z,r):
    for offset,a,b,h,c in [(0,.75,.72,.24,brass),(.24,.72,.82,.6,patina),
                           (.84,.82,1.1,.23,brass),(1.07,1.12,1.12,.13,brass)]:
        band(x,y-r*(offset+h),z,r*b,r*h,c,r*a)
    band(x,y-1.42*r,z,.16*r,.4*r,steel)
    band(x,y-1.56*r,z,.24*r,.21*r,brass,.14*r)


def tusk(x,y,z,d,r):
    a=(x,y,z)
    for j,(dx,dy,dz) in enumerate(((.43,.66,.06),(.73,1.44,.15),(.81,2.25,.25),(.69,2.73,.34))):
        b=(x+d*r*dx,y+r*dy,z+r*dz)
        beam(lime if j else cut,a,b,r*(.39-.095*j),r*(.3-.099*j),n=7)
        if j<2:
            mid=Vector(a).lerp(Vector(b),.66)
            beam(brass,mid,mid.lerp(Vector(b),.38),r*(.38-.093*j),n=7)
        a=b


def shard(x,y,z,r,h):
    beam(blue,(x,y,z),(x,y+.32*h,z),r*.46,r,n=5)
    beam(patina,(x,y+.32*h,z),(x,y+h,z),r,.008,n=5)
    for d in sides:
        beam(silk,(x+d*.62*r,y+.32*h,z+.74*r),(x,y+h,z),r*.089,.003,n=4)


def crest(x,y,z,r):
    if city=="redmarch":
        # The three lances on every district echo the crown of the great gate.
        box(blue,x,y,z,r*1.35,r*1.35,.067,math.pi/4)
        for i in (-1,0,1):
            u=x+i*r*.38
            peak=y+r*(1.12-.43*abs(i))
            beam(brass,(u,y-r*.51,z+.05),(u,peak,z+.05),r*.078)
            beam(lime,(u,peak,z+.05),(u,peak+r*.32,z+.05),r*.186,.001,n=4)
        box(brass,x,y-.12*r,z+.071,1.3*r,.14*r,.026)
    elif city=="briarwatch":
        arch(x,y,z,r,cut)
        bell(x,y+.67*r,z,.57*r)
    elif city in ("emberfen","frosthaven"):
        for d in sides:
            tusk(x+d*.48*r,y-r*.46,z,d,r*.68)
        sign(x,y,z,r*.7,blue)
    elif city=="starfall":
        arc(x,y,z,r,-.09*tau,.59*tau,brass,r*.095)
        arc(x,y+.43*r,z,r*.77,.48*tau,1.02*tau,brass,r*.14)
        shard(x,y-.07*r,z+.05,.19*r,.88*r)
    elif city=="copperhall":
        for j in range(12):
            a=tau*j/12
            box(cedar,x+r*math.cos(a),y+r*math.sin(a),z,.43*r,.26*r,.15,a)
        arc(x,y,z,.82*r,0,tau,brass,.18*r)
        sign(x,y,z,r*.5,steel)
    else:
        for d in sides:
            arc(x,y,z,r,(.3 if d>0 else -.2)*tau,(.70 if d>0 else .2)*tau,brass,r*.12)
        shard(x,y-.7*r,z,r*.5,r*1.65)


def beacon(x,y,z,r,h,d):
    # The long gallery under each roof stays open to the light.
    band(x,y,z,r,h*.61,cut,r*.78)
    for j in range(8):
        a=tau*j/8
        dx,dz=r*math.sin(a),r*math.cos(a)
        beam(lime,(x+dx,y,z+dz),(x+.78*dx,y+h*.63,z+.78*dz),r*.1,n=5)
        if j%2==0:
            beam(brass,(x+dx*.79,y+h*.61,z+dz*.79),(x+dx*.79,y+h*.92,z+dz*.79),r*.093,n=6)
    for t in (.23,.59,.9):
        band(x,y+h*t,z,r*1.03,r*.17,brass,r*.99)
    top=y+h*.92
    if city=="briarwatch":
        bell(x,top,z,.72*r)
        for j in range(3):
            band(x,top+j*r*.66,z,(1.39-.36*j)*r,r*.7,blue,(.81-.35*j)*r)
        band(x,top+1.98*r,z,r*.14,1.47*r,brass,.008)
    elif city=="frosthaven":
        band(x,top-h*.3,z,r*.81,h*.3,blue)
        for j in range(3):
            band(x,top+j*r*.43,z,(1.52-.36*j)*r,r*.55,lime,(.83-.36*j)*r)
        for side in sides:
            tusk(x+side*.54*r,top+.68*r,z,side,r*.53)
    elif city=="starfall":
        shard(x,top-h*.3,z,r*.55,2*r)
        for j in range(8):
            a=tau*j/8
            dx,dz=r*math.sin(a),r*math.cos(a)
            beam(blue,(x+dx*1.55,top,z+dz*1.55),(x,top+2.35*r,z),r*.53,.045,n=5)
        arc(x,top+2.98*r,z,.71*r,.41*tau,1.09*tau,brass,r*.108)
    elif city=="copperhall":
        band(x,top-h*.3,z,r*.92,h*.3,steel)
        for j in range(5):
            band(x,top+.2*r*j,z,r*math.sqrt(1.7-j*j*.062),r*.21,
                 cedar if j%2 else brass,r*math.sqrt(1.7-(j+1)**2*.062))
        for k in (-1,0,1):
            band(x+k*r*.49,top+.67*r,z,r*.187,r*(1.9-.45*abs(k)),steel)
            band(x+k*r*.49,top+r*(2.51-.45*abs(k)),z,r*.25,r*.16,brass)
        crest(x,top-.69*r,z+r*.96,.56*r)
    elif city=="redmarch":
        band(x,top-.24*h,z,r*.92,.28*h,slate)
        for i in range(3):
            band(x,top+i*r*.16,z,r*(1.04+i*.17),r*.145,brass if i==1 else cut)
        for j in range(8):
            a=tau*j/8
            u,v=x+r*math.sin(a),z+r*math.cos(a)
            beam(slate,(u,top+r*.39,v),(u,top+r*1.18,v),r*.36,r*.29,n=4)
            beam(brass,(u,top+r*1.13,v),(u,top+r*1.76,v),r*.31,.001,n=4)
        band(x,top+r*.41,z,r*.62,1.75*r,blue,.11*r)
        beam(brass,(x,top+2*r,z),(x,top+3.46*r,z),.075*r)
        for j in range(2):
            box(blue,x+d*.56*r,top+(2.33+j*.58)*r,z,r*(.75+j*.49),r*.41,.04)
        crest(x,top-.51*r,z+1.01*r,.5*r)
    elif city=="emberfen":
        band(x,top-h*.28,z,r*.91,h*.28,steel)
        band(x,top,z,r*1.4,r*1.7,wine,r*.15)
        tusk(x,top,z,d,r*1.27)
        tusk(x-.62*d*r,top-.34*r,z+.4*r,-d,r*.76)
    elif city=="nightfall":
        band(x,top-h*.28,z,.52*r,h*.31,patina)
        band(x,top,z,1.21*r,3.8*r,blue,.01)
        for side in sides:
            beam(steel,(x+side*r,top-r,z),(x+side*r*1.48,top+2.17*r,z),r*.36,.01,n=5)
    else:
        shard(x,top-h*.3,z,.72*r,2.28*r)
        for side in sides:
            shard(x+side*.81*r,top,z,.43*r,2.43*r)



def outer_gate():
    # The outer curtain is Plot6, independent of the inner keep. Every
    # ornament stands clear of the drawbridge and travels with that plot.
    for d in sides:
        x=6.11*d
        if city=="briarwatch":
            beacon(x,1.43,0,.49,1.33,d)
            for i in range(5):
                post=d*(1.55+i*.92)
                box(oak,post,.84,.21,.115,1.66,.19)
                if i<4:
                    arch(post+d*.46,1.24,.22,.46,pine)
            box(blue,3.54*d,1.77,0,4.21,.1,.79)
        elif city=="frosthaven":
            # A covered timber fighting gallery with an overhanging snow load.
            for i in range(10):
                post=d*(1.57+i*.44)
                box(oak,post,.99,.26,.092,1.48,.13)
                box(cedar,post,.58,.35,.15,.13,.06)
            for i in range(5):
                for s in sides:
                    box(lime if i>0 else blue,3.6*d,1.53+i*.095,s*(.42-i*.1),4.35,.115,.139)
            for side in sides:
                tusk(side*.32,1.66,.08,side,.49)
            beacon(x,1.4,0,.51,1.06,d)
        elif city=="starfall":
            # Sweeping root buttresses terminate in a hanging lamp.
            beacon(x,1.43,0,.37,1.49,d)
            for i in range(3):
                post=d*(1.42+1.41*i)
                h=1.77+(.31 if i==1 else 0)
                for side in sides:
                    offset=post+d*(.7+side*.65)
                    beam(cut,(offset,.26,.28),(offset,h-.38,.28),.112,.057)
                    beam(brass,(offset,h-.38,.28),(post+d*.7,h+.13,.28),.092,.043)
                shard(post+d*.7,1.24,.31,.11,.52)
            for i in range(2):
                arc(0,1.39+i*.18,.1,1+i*.08,.03*tau,.47*tau,brass,.036)
        elif city=="copperhall":
            for j in range(3):
                box(steel,x,1.5+j*.29,0,1.28-j*.24,.3,1.21-j*.25)
                box(cedar,x,1.65+j*.29,0,1.42-j*.24,.1,1.35-j*.25)
            crest(x,1.33,.68,.43)
            for i in range(6):
                post=d*(1.62+i*.72)
                box(steel,post,.64,.34,.57,1.25,.25)
                box(cedar,post,.66,.48,.41,.88,.064)
                box(brass,post,.68,.53,.2,.2,.06,math.pi/4)
                box(brass,post,1.29,.34,.67,.085,.69)
            box(steel,d*.78,1.93,0,.49,.59,.72)
            box(cedar,d*.78,2.24,0,.61,.094,.84)
        elif city=="redmarch":
            for j in range(6):
                post=d*(1.6+j*.72)
                box(cut,post,.68,.26,.68,1.35,.32)
                box(slate,post,1.26,.28,.74,.15,.46)
                box(brass,post,1.34,.3,.75,.046,.47)
                box(blue,post,.92,.44,.42,.71,.046)
                crest(post,.92,.48,.166)
                beam(slate,(post,1.34,.23),(post,1.81,.23),.24,.19,n=4)
                beam(brass,(post,1.81,.23),(post,2.2,.23),.16,.0,n=4)
            beacon(x,1.27,0,.4,1.57,d)
        elif city=="emberfen":
            for j in range(9):
                post=d*(1.52+j*.48)
                beam(steel,(post,.04,.22),(post,1.25,.42),.175,.107,n=6)
                beam(lime,(post,1.19,.41),(post+d*.14,1.59+(j%3)*.28,.53),.14,.005,n=5)
                band(post,1.03,.39,.2,.103,cedar)
            for side in sides:
                tusk(x+side*.19,1.48,0,side,.55)
            tusk(d*.86,1.96,.29,-d,.81)
        else:
            for j in range(8):
                post=d*(1.49+j*.55)
                h=1.45+(.55 if j%2 else 0)
                beam(blue,(post,.06,.27),(post,h,.26),.17,.03,n=5)
                shard(post,h-.45,.26,.11,.75)
            beacon(x,1.47,0,.41,1.53,d)
            shard(d*.91,1.98,.49,.21,1.12)


def regional_detail(name):
    if name=="Keep1":
        crest(0,2.48,-.17,.38)
        for d in sides:
            beacon(d*2.35,.2,-2.61,.43,3.31,d)
    elif name=="Keep2":
        for d in sides:
            beacon(d*1.39,3,-2.2,.37,2.07,d)
    elif name=="Keep3":
        # A tall bell, an armillary or a clan insignia, facing the approach.
        beacon(.39,3.66,-3.22,.62,2.8,1)
        for d in sides:
            beam(brass,(.39,5.67,-3.22),(d*1.4,4.78,-2.2),.04)
    else:
        if name=="Plot6": outer_gate()
        if name=="Plot0":
            for d in sides:
                beam(oak,(d*1.13,0,1.26),(d*1.13,1.6,1.26),.04)
                box(blue,d*1.13,1.38,1.26,.32,.49,.038)
                sign(d*1.13,1.43,1.29,.11,blue)
        x,y,z,r=[(0,1.46,1,.28),(0,1.91,.79,.34),(0,1.9,.26,.26),
                 (-.74,2.08,.35,.21),(0,1.89,1.21,.23),(0,1.31,.91,.26),
                 (0,1.83,.56,.27),(0,2.31,.96,.29),(0,1.69,.39,.25)][int(name[-1])]
        crest(x,y,z,r)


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
    if city=="ironhold": turret(x,.13,-2.62,.39,2.52)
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
if city=="ironhold": turret(.32,3.17,-3.18,.56,2.32)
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

bpy.ops.wm.save_as_mainfile(filepath=str(root/".cache"/(city+".blend")), compress=True)
bpy.ops.export_scene.gltf(
    filepath=str(root/"public"/"atlas"/(city+".glb")), export_format='GLB',
    export_vertex_color='ACTIVE', export_materials='NONE', export_normals=True)
