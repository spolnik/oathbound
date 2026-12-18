"""Run in Blender background mode with factory settings."""
from math import sin, cos, pi
from pathlib import Path
import bpy

base = Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)

def mat(name, rgb, metal=.75, rough=.35):
    m = bpy.data.materials.new(name)

    p = m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value = (*rgb,1)
    p.inputs['Metallic'].default_value = metal
    p.inputs['Roughness'].default_value = rough
    return m

steel = mat('Tempered steel', (.11,.145,.21))
gold = mat('Engraved brass', (.95,.50,.13),.82,.31)
black = mat('Dark lining', (.006,.004,.003),.1,.9)
red = mat('Garnet', (.52,.009,.014),.2,.19)

def finish(obj,m,edge=0):
    obj.data.materials.append(m)
    if edge:
        bevel=obj.modifiers.new('Rolled edge','BEVEL')
        bevel.width=edge
        bevel.segments=2
        obj.modifiers.new('Surface normals','WEIGHTED_NORMAL')

def band(name, rings, m, start=-pi, end=pi, n=64):
    pts=[]; faces=[]
    for row,(z,r) in enumerate(rings):
        for j in range(n+1):
            t=start+(end-start)*j/n
            pts.append((.88*r*sin(t),-r*cos(t),z))
            i=len(pts)-1
            if row and j: faces.append((i-n-2,i-n-1,i,i-1))
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(pts,[],faces)
    obj=bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(obj)
    obj.modifiers.new('Forged plate','SOLIDIFY').thickness=.024
    finish(obj,m,.009)
    bpy.context.view_layer.objects.active=obj
    for modifier in list(obj.modifiers):
        bpy.ops.object.modifier_apply(modifier=modifier.name)

spheres={}
def rivet(t,z,r,size,m):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=8,radius=size,
        location=(.88*r*sin(t),-r*cos(t),z))
    obj=bpy.context.object
    obj.scale.y=.35
    obj.rotation_euler.z=t
    if m in spheres:
        obj.data=spheres[m]
        obj.scale=(size,.35*size,size)
    else:
        for v in obj.data.vertices: v.co/=size
        obj.scale=(size,.35*size,size)
        finish(obj,m)
        spheres[m]=obj.data

# Distinct meshes are retained so the pieces can scatter at the reveal.
fire = mat('Embers', (.98,.11,.015),0,.41)
ivory = mat('Silver trim', (.62,.72,.92),.78,.24)
bronze = mat('Antique gold', (.29,.12,.028),.7,.39)

def flared(name, rings, m, n=16):
    pts=[]; faces=[]
    for row,(z,r,width) in enumerate(rings):
        for j in range(n+1):
            t=width*(2*j/n-1)
            pts.append((.88*r*sin(t),-r*cos(t),z))
            i=len(pts)-1
            if row and j: faces.append((i-n-2,i-n-1,i,i-1))
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(pts,[],faces)
    obj=bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(obj)
    obj.modifiers.new('Raised gold','SOLIDIFY').thickness=.021
    finish(obj,m,.009)
    bpy.context.view_layer.objects.active=obj
    for modifier in list(obj.modifiers):
        bpy.ops.object.modifier_apply(modifier=modifier.name)

band('Lining',[(-1.04,.80),(.82,.92)],black)
band('Eye slit',[(.155,.945),(.362,.956)],fire,-.97,.97)
band('Temple',[(.18,1),(.48,1)],steel,.96,2*pi-.96)
for j in range(8):
    a=j*pi/4
    band('Visor',[(-1.10,.81),(-.74,.90),(-.19,1.005),(.20,1.01)],steel,a,a+pi/4,14)
    band('Crown',[(.344,1.01),(.69,1.005),(.94,.92),(1.05,.84),(1.11,.48),(1.13,.001)],steel,a,a+pi/4,14)

for z,r,h in [(-1.1,.838,.068),(-.98,.866,.02),(.155,1.025,.045),(.345,1.032,.085),(.652,1.02,.024),(.87,.968,.032),(1.01,.898,.063)]:
    band('Gilt trim',[(z,r),(z+h,r)],gold)
band('Brow',[(.46,1.021),(.625,1.018)],bronze)
band('Crest',[(.488,1.032),(.596,1.032)],gold)
band('Enamel',[(.516,1.043),(.569,1.043)],red)
for side in [-1,1]:
    for j in range(1,16):
        for z,r,size in [(.75,.998,.032),(-.88,.89,.033),(.54,1.05,.043)]:
            rivet(side*j*.20,z,r,size,gold)
    for row,count in enumerate([4,4,3,2]):
        z=-.062-.181*row
        for col in range(count):
            a=side*(.29+col*.15+.063*(row%2))
            r=1.018-max(0,-z-.19)*.19
            rivet(a,z,r,.054,bronze)
            rivet(a,z,r+.012,.045,black)
            rivet(a,z,r+.022,.026,fire)
    for j in range(6):
        rivet(side*.955,.031-j*.16,1.021-max(0,j-1)*.031,.026,gold)
    for radius,size,material in [(1.028,.208,bronze),(1.071,.177,gold),(1.12,.128,steel),(1.17,.085,red)]:
        rivet(side*1.35,.245,radius,size,material)
    # Swept gilt feathers mounted behind the temple bosses.
    for j in range(6):
        x=.84+j*.012
        z=.31-.095*j
        length=1.04-.105*j
        points=[(x,z), (x+.13,z-.13), (x+.24+length*.29,z+length*.34),
                (x+.29+length*.38,z+length*.79),(x+.19,z+length*.345)]
        verts=[(side*u,-.08+j*.008,v) for u,v in points]+[(side*(x+.205),-.21,z+.12)]
        mesh=bpy.data.meshes.new('Feather')
        faces=[(i,(i+1)%5,5) for i in range(5)]
        mesh.from_pydata(verts,[],faces if side==1 else [tuple(reversed(f)) for f in faces])
        obj=bpy.data.objects.new('Golden pinion',mesh)
        bpy.context.collection.objects.link(obj)
        obj.modifiers.new('Forged','SOLIDIFY').thickness=.034
        finish(obj,gold if j%2==0 else ivory,.012)
        bpy.context.view_layer.objects.active=obj
        for modifier in list(obj.modifiers):
            bpy.ops.object.modifier_apply(modifier=modifier.name)

flared('Cross',[(-1.088,.87,.29),(-.84,.93,.143),(-.15,1.047,.098),(.25,1.065,.105),(.76,1.05,.118),(1.055,.928,.27)],gold)
flared('Crimson inlay',[(-1.03,.899,.182),(-.83,.953,.074),(-.15,1.073,.046),(.25,1.091,.055),(.76,1.076,.054),(1.015,.973,.148)],red)
for z,r,s,m in [(.54,1.114,.149,bronze),(.54,1.158,.122,gold),(.54,1.19,.087,red)]:
    rivet(0,z,r,s,m)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=str(base/'public'/'helm.glb'),export_apply=False,export_format='GLB')
