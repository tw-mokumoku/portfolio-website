"""Regenerate from the project root with blender -b --factory-startup -P scripts/shadow-theatre/model.py."""
from pathlib import Path
import bpy,bmesh,math
from math import sin,cos,pi
from mathutils import Vector
from mathutils.geometry import interpolate_bezier
bpy.ops.wm.read_factory_settings(use_empty=True)
def make(name,pts,axis):
    vs=[]; fs=[]; n=len(pts)
    for d in [-1.85,1.85]:
        vs.extend([(x,d,z) if axis==0 else (d,x,z) for x,z in pts])
    fs.extend([list(range(n)),list(range(n,n*2))])
    for i in range(n):
        j=(i+1)%n
        fs.append([i,j,j+n,i+n])
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(vs,[],fs)
    bm=bmesh.new();bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bmesh.ops.triangulate(bm,faces=list(bm.faces))
    bm.to_mesh(mesh);bm.free();mesh.update()
    obj=bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(obj)
    return obj
# Sitting cat, cut from a continuous silhouette.
pts=[(-.28,1.0)]
def arc(*args):
    comp=[pts[-1],args[:2],args[2:4],args[4:]]
    pts.extend([tuple(p[:2]) for p in interpolate_bezier(*[Vector((x,y,0)) for x,y in comp],14)[1:]])
arc(-.21,.97,-.13,.89,-.085,.845)
arc(-.01,.865,.12,.86,.175,.84)
arc(.24,.92,.32,.99,.36,.995)
arc(.385,.9,.36,.77,.36,.7)
arc(.48,.42,.29,.32,.227,.26)
arc(.24,.04,.47,-.16,.494,-.39)
arc(.523,-.62,.49,-.8,.385,-.885)
arc(.5,-.9,.69,-.84,.707,-.72)
arc(.72,-.58,.65,-.52,.695,-.415)
arc(.755,-.264,.905,-.26,.927,-.34)
arc(.94,-.41,.86,-.407,.84,-.48)
arc(.81,-.60,.985,-.82,.724,-.957)
arc(.593,-1.018,.1,-.99,-.38,-1)
arc(-.536,-.98,-.532,-.62,-.45,-.36)
arc(-.407,-.084,-.178,.05,-.178,.255)
arc(-.285,.315,-.436,.437,-.312,.701)
arc(-.32,.808,-.32,.96,-.28,1.)
cat=make("Cat",[(x-.14,z) for x,z in pts[:-1]],0)
# A single crescent with two sharp tips, same vertical extent as the cat.
tip=math.acos(.39)
moon=[(cos(tip+(2*pi-2*tip)*i/144),sin(tip+(2*pi-2*tip)*i/144)) for i in range(145)]
offset=.83
r=math.sqrt((.39-offset)**2+sin(tip)**2)
theta=math.acos((.39-offset)/r)
moon.extend([(offset+r*cos(a),r*sin(a)) for a in [2*pi-theta-(2*pi-2*theta)*i/100 for i in range(1,100)]])
cutter=make("Moon",[(x+.305,y) for x,y in moon],1)
bpy.context.view_layer.objects.active=cat
op=cat.modifiers.new('Orthogonal intersection','BOOLEAN');op.operation='INTERSECT';op.solver='EXACT';op.object=cutter
bpy.ops.object.modifier_apply(modifier=op.name)
bpy.data.objects.remove(cutter,do_unlink=True)
bm=bmesh.new();bm.from_mesh(cat.data);bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=0.00003)
for face in bm.faces: face.smooth=True
for edge in bm.edges: edge.smooth=edge.calc_face_angle(0)<0.4
bm.to_mesh(cat.data);bm.free();cat.data.update()

# Set pieces use coordinates (right, up, toward audience), exported as glTF Y-up.
# Batch all static surfaces of each finish into a single mesh.
from mathutils import Euler
surfaces = {}

def add(finish, vertices, faces, smooth=False):
    verts, polygons, normals = surfaces.setdefault(finish, ([], [], []))
    offset = len(verts)
    verts.extend((x, -z, y) for x, y, z in vertices)
    polygons.extend(tuple(i+offset for i in face) for face in faces)
    normals.extend([smooth]*len(faces))

def turn(finish, pos, profile, segments=32, rot=(0,0,0)):
    matrix = Euler(rot).to_matrix()
    def point(a, h, r):
        return Vector(pos) + matrix @ Vector((r*cos(a), h, r*sin(a)))
    vs=[point(i*2*pi/segments, h, r) for h,r in profile for i in range(segments)]
    fs=[]
    for j in range(len(profile)-1):
        for k in range(segments):
            a=j*segments+k
            b=j*segments+(k+1)%segments
            fs.append((a,a+segments,b+segments,b))
    add(finish,vs,fs,True)

def band(finish,x,y,z,r,h,segments=32):
    edge=min(.015,h/5,r/6)
    turn(finish,(x,y,z),[(-h/2,.0001),(-h/2,r-edge),(-h/2+edge,r),(h/2-edge,r),(h/2,r-edge),(h/2,.0001)],segments)

def box(finish, pos, size, yaw=0):
    m=Euler((0,yaw,0)).to_matrix()
    vs=[Vector(pos)+m@Vector([d*s/2 for d,s in zip(size,signs)])
        for signs in [(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1),(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1)]]
    add(finish,vs,[(0,1,2,3),(5,4,7,6),(1,5,6,2),(3,2,6,7),(4,0,3,7),(4,5,1,0)])

# A round standing screen with concentric turned rims and two carved feet.
hub=(0,.66,-1.4)
for finish, radius, width, depth in [
    ("Walnut",2.72,.148,0), ("Brass",2.59,.032,.055), ("Brass",2.82,.033,.098),
    ("Gold",2.70,.009,.15), ("Lacquer",2.75,.035,.145), ("Gold",2.62,.008,.11)]:
    turn(finish,hub,[(depth+width*cos(a*pi/4),radius+width*sin(a*pi/4)) for a in range(9)],128,(pi/2,0,0))
for side in [-1,1]:
    x=1.7*side
    for finish,w,h,y in [('Walnut',1,.15,-2.106),('Brass',.85,.055,-2),('Lacquer',.64,.13,-1.91),('Gold',.51,.035,-1.83)]:
        box(finish,(x,y,-1.38),(w,h,w*.84))

# Long writing desk and a low bronze turntable.
table=-2.18
for i in range(11):
    box('Walnut',(0,table-.11,-2+i*1.31),(15,.22,1.302))
for i in [-1,1]:
    box("Gold",(0,table+.002,5.56+i*.05),(14,.005,.015))
for mat,r,h,b in [('Lacquer',1.28,.078,.04),('Brass',1.24,.055,.101),
                  ('Walnut',1.2,.15,.20),('Gold',1.202,.015,.205),
                  ('Brass',1.183,.04,.29),('Lacquer',1.145,.06,.338)]:
    band(mat,0,table+b,3.42,r,h,64)
for i in range(72):
    a=i*pi/36
    box('Gold',(1.06*sin(a),table+.37,3.42+1.06*cos(a)),(.012,.008,.115 if i%6==0 else .045),a)

# Ribbed paper andon, wooden cage, and ebonised cap.
x,z=3.15,1.45
for name, r,h,b in [('Lacquer',.68,.14,.07),('Gold',.61,.036,.16),
                    ('Walnut',.585,.16,.245),('Lamp',.51,1.55,1.1),
                    ('Walnut',.575,.12,1.925),('Brass',.58,.03,2),
                    ('Lacquer',.62,.078,2.05),('Gold',.34,.026,2.1)]:
    band(name,x,table+b,z,r,h)
for i in range(10):
    a=i*pi/5
    box('Lacquer',(x+.526*cos(a),table+1.1,z+.526*sin(a)),(.052,1.58,.05),-a)
for i in range(15):
    r=.517
    turn('Bamboo',(x,table+.385+.103*i,z),[(-.008,r),(.008,r)],32)
turn('Brass',(x,table+2.09,z),[(0,.15),(.08,.09),(.14,.1),(.24,0)],16)

# Brush pot, three tipped brushes, stitched notebooks and a vermilion bookmark.
x,z=-3.13,1.28
turn('Porcelain',(x,table,z),[(0,.26),(.12,.29),(.77,.345),(.83,.365),(.85,.33),(.80,.307),(.58,.28),(.55,.001)])
for h,r in [(.13,.3),(.69,.346),(.75,.354),(.84,.369)]:
    band('Brass',x,table+h,z,r,.018)
for j,(length,tilt,back) in enumerate([(1.68,.29,-.09),(1.96,.06,.12),(1.46,-.18,.05)]):
    pos=(x-.1+j*.08,table+.35,z)
    axis=(back,0,tilt)
    turn('Bamboo',pos,[(0,.03),(length,.046)],12,axis)
    turn('Gold',pos,[(length-.13,.05),(length-.07,.05)],12,axis)
    turn('Lacquer',pos,[(length-.07,.05),(length+.08,.055)],12,axis)
    turn('Bristles',pos,[(length+.08,.05),(length+.21,.074),(length+.42,0)],12,axis)
for j,a in enumerate([-.16,-.02,-.24]):
    x,y,z=-3.15+j*.04,table+.09+.18*j,3.5
    for dy in [-.076,.076]:
        box('Indigo' if j!=1 else 'Cinnabar',(x,y+dy,z),(2.12,.028,1.22),a)
    box('Paper',(x,y,z),(2.04,.125,1.15),a)
    for i in range(5):
        delta=Euler((0,a,0)).to_matrix() @ Vector((-.86+.18*i,0,.5))
        box('Bamboo',Vector((x,y,z))+delta,(.025,.193,.24),a)
box('Cinnabar',(-2.74,table+.388,4.45),(.125,.016,.96),-.2)

# Two scrolls with collars and pegs sitting in the light.
for j in range(2):
    pos=(3.1,table+.185,3.68+.43*j)
    axis=(0,-.21,pi/2)
    turn('Paper',pos,[(-1.08,.001),(-1.08,.179),(1.08,.179),(1.08,.001)],24,axis)
    for s in [-1,1]:
        turn('Lacquer',pos,[(s*1.07,.083),(s*1.2,.083),(s*1.205,.001)],16,axis)
        turn('Brass',pos,[(s*1.02,.183),(s*1.075,.183)],24,axis)
        turn('Cinnabar',pos,[(s*.26,.181),(s*.32,.181)],24,axis)

for finish,(verts,faces,smooth) in surfaces.items():
    mesh=bpy.data.meshes.new(finish)
    mesh.from_pydata(verts,[],faces)
    mesh.update()
    for poly,value in zip(mesh.polygons,smooth):
        poly.use_smooth=value
    if finish=='Walnut':
        uv=mesh.uv_layers.new()
        for poly in mesh.polygons:
            for i in poly.loop_indices:
                v=mesh.vertices[mesh.loops[i].vertex_index].co
                uv.data[i].uv=(v.x/8+.5, (v.y+v.z)/7+.5)
    ob=bpy.data.objects.new(finish,mesh)
    bpy.context.collection.objects.link(ob)

destination=Path(__file__).resolve().parents[2]/'public/space/theatre/workshop.glb'
bpy.ops.export_scene.gltf(filepath=str(destination),export_format='GLB',export_animations=False)
