import * as T from "three";
import { impact } from "../battleAudio";
import { glow, haze, smooth } from "./effects";

// GripL is the pivot. Use the actual exported alloy's bounds so the fire
// travels with the head through stance, recovery, scaling and camera changes.
export function furnace(root: T.Object3D, makeHaze: () => T.Texture = haze) {
  const grip = root.getObjectByName("GripL");
  const steel = grip?.children.find(
    (o): o is T.Mesh =>
      o instanceof T.Mesh && o.material.name === "FurnaceSteel",
  );
  if (!grip || !steel) return;
  steel.geometry.computeBoundingBox();
  const bounds = steel.geometry.boundingBox!;
  const center = bounds.getCenter(new T.Vector3()).applyMatrix4(steel.matrix);
  const fire = new T.Group();
  fire.name = "Furnace";
  fire.position.copy(center);
  grip.add(fire);
  const heat = new T.PointLight(0xff590b, 0.3, 1.22);
  heat.position.set(0, 0.15, 0.12);
  fire.add(heat);
  const halo = glow(fire, makeHaze(), 0xff4b0d, 1.19);
  halo.position.y = 0.12;
  halo.raycast = () => {};
  const uniforms = {
    seconds: { value: 0 },
    gust: { value: 0 },
    burst: { value: 0 },
    direction: { value: new T.Vector3() },
  };
  // Separate jets emerge from the two shoulders of the hammer. Their mouths
  // follow the individual steel prongs, but flame and cinders rise in world Y.
  const source = `
   uniform float seconds,gust,burst;
   uniform vec3 direction;
   float random(float x){return fract(sin(x*34.167)*19213.287);}
   vec3 drift(float y){
      return mat3(viewMatrix)*(vec3(0.,y,0.)-direction*y*gust);
   }
  `;
  const jets = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1, 2, 9),
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      side: T.DoubleSide,
      vertexShader:
        source +
        `
     varying vec2 v;
     varying float id;
     void main(){
       v=uv; id=float(gl_InstanceID);
       float u=v.y,phase=seconds*6.4+id*3.47;
       float w=.175+.073*random(id+15.);
       float height=.255+.275*random(id+1.6)+.06*sin(phase);
       float scale=length(modelMatrix[0].xyz);
       vec3 origin=(modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
       vec3 top=origin+drift(u*height*(1.+.48*burst)*scale);
       top.xy+=vec2(position.x*w+.063*sin(u*5.-phase)*u*u,u*.045)*scale;
       gl_Position=projectionMatrix*vec4(top,1.);
     }`,
      fragmentShader: `
      uniform float seconds,burst;
      varying vec2 v;
      varying float id;
      float hash(vec2 p){
       vec3 h=fract(p.xyx*vec3(.1031,.11369,.13787));
       h+=dot(h,h.yzx+19.19);
       return fract((h.x+h.y)*h.z);
      }
      float noise(vec2 p){
        vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      void main(){
        vec2 p=vec2(4.*v.x+id*14.,v.y*3.8-seconds*4.8);
        float whorl=.64*noise(p)+.25*noise(p*2.35)+.11*noise(p*6.);
        float mid=.5+(noise(p*.6)-.5)*(.18+.54*v.y);
        float heat=.98-abs(v.x-mid)*2.3-v.y*1.12+(whorl-.53)*1.3;
        float falloff=smoothstep(.0,.11,v.y)*(1.-smoothstep(.72,1.,v.y))*smoothstep(0.,.16,min(v.x,1.-v.x));
        vec3 col=mix(vec3(1.,.092,.007),vec3(1.,.62,.045),smoothstep(.16,.88,heat));
        col+=vec3(.04,.23,.47)*smoothstep(.72,1.,heat);
        gl_FragColor=vec4(col,falloff*smoothstep(-.07,.52,heat)*(.78+.18*burst));
      }`,
    }),
    11,
  );
  const mount = new T.Matrix4();
  for (let i = 0; i < jets.count; i++) {
    const side = i % 2 ? 1 : -1;
    const x = i === 10 ? 0 : side * [0.26, 0.196, 0.24, 0.135, 0.302][i >> 1];
    const y = i === 10 ? 0.116 : [0.136, 0.122, 0.102, 0.127, 0.013][i >> 1];
    jets.setMatrixAt(
      i,
      mount.makeTranslation(x, y, i % 4 < 2 ? 0.093 : -0.102),
    );
  }
  jets.raycast = () => {};
  jets.frustumCulled = false;
  fire.add(jets);
  const embers = new T.BufferGeometry();
  embers.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      Array.from({ length: 3 * 62 }, (_, i) => (i % 3 ? 0 : i / 3)),
      3,
    ),
  );
  const sparks = new T.Points(
    embers,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      vertexShader:
        source +
        `
      varying float energy;
      void main(){
        float id=position.x;
        float t=fract(seconds*(.81+.85*random(id+8.))+random(id));
        float a=6.28*random(id+7.);
        float r=.048+t*(.135+.33*burst);
        vec3 local=vec3((mod(id,2.)-.5)*.454+r*sin(a),.12,r*cos(a));
        vec3 origin=(modelViewMatrix*vec4(local,1.)).xyz;
        vec3 v=origin+drift(t*(.36+.54*random(id+2.)+.23*burst)*length(modelMatrix[0].xyz));
        gl_Position=projectionMatrix*vec4(v,1.);
        gl_PointSize=1.+1.78*random(id+3.1)+burst;
        energy=sin(3.14159*t)*(.5+burst);
      }`,
      fragmentShader: `varying float energy;
      void main(){gl_FragColor=vec4(1.,.44,.07,energy*(1.-smoothstep(.08,.5,length(gl_PointCoord-.5))));}`,
    }),
  );
  sparks.frustumCulled = false;
  sparks.raycast = () => {};
  fire.add(sparks);
  return (time: number, progress: number, down = 0) => {
    const hit = 1 - smooth(Math.abs(progress - impact) / 0.117);
    const swing =
      smooth((progress - 0.23) / 0.17) *
      (1 - smooth((progress - impact) / 0.22));
    uniforms.seconds.value = time;
    uniforms.gust.value = swing * 1.45;
    root.updateWorldMatrix(true, false);
    uniforms.direction.value.set(0, 0, 1).transformDirection(root.matrixWorld);
    uniforms.burst.value = hit;
    fire.visible = down < 0.8;
    halo.material.opacity =
      (0.31 + 0.075 * Math.sin(time * 8) + 0.39 * hit) * (1 - down);
    heat.intensity =
      (1 - down) * (0.34 + 0.054 * Math.sin(time * 11) + 0.83 * hit);
  };
}
