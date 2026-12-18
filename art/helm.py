"""Run in Blender background mode with factory settings."""
from math import sin, cos, pi
from pathlib import Path
import bpy

base = Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)

def mat(name, rgb, metal=.75, rough=.35):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value = (*rgb,1)
    p.inputs['Metallic'].default_value = metal
    p.inputs['Roughness'].default_value = rough
    return m

steel = mat('Tempered steel', (.27,.34,.44))
gold = mat('Engraved brass', (.85,.45,.10),.8,.29)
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

band('Lining',[(-1.04,.80),(.82,.92)],black)
band('Bevor',[(-1.10,.88),(-.95,.92),(-.18,1.005),(.20,1.01)],steel)
band('Temple',[(.18,1),(.48,1)],steel,1.03,2*pi-1.03)
band('Crown',[(.36,1.01),(.65,1.01),(.93,.90),(1.10,.68),(1.18,.40),(1.20,.001)],steel)
for z,r,h in [(-1.1,.91,.08),(-.96,.94,.025),(.15,1.025,.05),(.36,1.03,.095),(.63,1.025,.028),(.89,.94,.045)]:
    band('Gilt trim',[(z,r),(z+h,r)],gold)
band('Nasal',[(-1.1,.93),(-.7,.99),(.05,1.04),(.65,1.04),(.96,.925),(1.125,.68),(1.205,.39),(1.22,.01)],gold,-.105,.105,6)
for side in [-1,1]:
    for row in range(4):
        z=-.21-.165*row
        for col in range(5-row%2):
            rivet(side*(.24+.17*col+.085*(row%2)),z,1.01-.018*row,.049,black)
    for j in range(1,13):
        for z,r in [(.536,1.018),(-.862,.938)]:
            rivet(side*j*.25,z,r,.038,gold)
    rivet(side*1.25,.25,1.02,.135,gold)
    rivet(side*1.25,.25,1.06,.084,steel)
rivet(0,.52,1.05,.125,gold)
rivet(0,.52,1.1,.087,red)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=str(base/'public'/'helm.glb'),export_apply=False,export_format='GLB')
