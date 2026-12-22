import * as T from "three/webgpu";
import {
  attribute,
  cameraProjectionMatrix,
  modelViewMatrix,
  positionGeometry,
  texture,
  uniform,
  uv,
  varying,
  vec2,
  wgslFn,
} from "three/tsl";

// The CPU stream in dragonFire owns jaw history, cell selection and timing.
// Expand the same instanced quads in view space, except the floor wave.
const project = wgslFn(`
fn plumePosition(pos:vec3f, view:mat4x4f, center:vec4f, flow:vec4f, kind:f32) -> vec4f {
  if (kind > 3.5) {
    return view * vec4f(center.xyz + vec3f(pos.x,0.,-pos.y)*center.w,1.);
  }
  let dir=(view*vec4f(flow.xyz,0.)).xy;
  let axis=select(vec2f(0.,1.),dir/max(length(dir),.001),length(dir)>.001);
  let stretch=pos.x*vec2f(axis.y,-axis.x)+pos.y*axis*flow.w;
  return view*vec4f(center.xyz,1.)+vec4f(stretch*center.w,0.,0.);
}`);

const illuminate = wgslFn(`
fn combustion(q:vec2f, style:vec4f, billow:f32, curl:f32, grain:f32, coal:vec3f, flame:vec3f, core:vec3f) -> vec4f {
  var p=q*2.-1.;
  var r=dot(p,p);
  if(r>1.){ discard; }
  let kind=style.w;
  var heat=style.z;
  let alpha=style.x;
  if(kind>3.5){
    if(r<.34){ discard; }
    let edge=sqrt(r)+.08*(billow-.5)+.03*(grain-.5);
    let front=1.-smoothstep(.007,.088,abs(edge-.9));
    let trail=1.-smoothstep(0.,.16,abs(edge-.79));
    return vec4f(mix(coal,core*2.,front*(.23+.6*billow)),alpha*(front*(.5+.45*billow)+.35*trail));
  }
  if(kind>2.5){
    return vec4f(mix(flame,core,heat)*4.,alpha*(1.-smoothstep(.15,1.,r)));
  }
  if(kind>1.5){
    return vec4f(flame*1.5,alpha*pow(1.-r,3.));
  }
  let n=mix(billow*.62+curl*.38,grain,.18);
  if(kind<.5 && kind>0.){
    p.x+= (.28*(curl-.5)+.19*(billow-.5))*(p.y+1.);
    p.x*=1.06+.56*p.y;
    r=dot(p,p);
    heat*=1.-.41*p.y;
  }
  let edge=1.-r+(n-.5)*1.95;
  let opacity=alpha*smoothstep(0.,.39,edge)*(1.-smoothstep(.55,1.,r));
  if(kind>.5){
    return vec4f(mix(vec3f(.045,.037,.055),coal*.74,n*.54*heat),opacity*(.26+.74*n));
  }
  let h=heat*(.32+.78*edge)+.72*(n-.52);
  let color=mix(coal,flame*1.47,smoothstep(.15,.74,h));
  return vec4f(mix(color,core*2.15,smoothstep(.72,1.14,h)),opacity*smoothstep(.08,.38,h));
}`);

export function vaultFlame(source: T.ShaderMaterial) {
  const u = source.uniforms;
  const material = new T.NodeMaterial();
  material.transparent = true;
  material.depthWrite = false;
  const center = attribute("center", "vec4"),
    flow = attribute("flow", "vec4"),
    plume = attribute("plume", "vec4");
  material.vertexNode = cameraProjectionMatrix.mul(
    project(
      positionGeometry,
      modelViewMatrix,
      center,
      flow,
      plume.w,
    ) as T.Node<"vec4">,
  );
  const style = varying(plume);
  const phase = uniform(0).onRenderUpdate(() => u.phase.value);
  const oilTime = uniform(0).onRenderUpdate(() => u.oilTime.value);
  const t = style.w.equal(0.375).select(oilTime, phase);
  const sheet = uv()
    .mul(vec2(0.085, 0.062))
    .add(vec2(style.y, t.mul(-0.22)));
  const radial = uv()
    .sub(0.5)
    .mul(0.38)
    .add(vec2(0.13, t.mul(-0.22)));
  const coord = style.w.greaterThan(3.5).select(radial, sheet);
  const noise = texture(u.noiseMap.value as T.DataTexture);
  const billow = noise.sample(coord).r;
  const curl = noise.sample(
    coord.mul(2.7).add(vec2(billow.mul(0.04), t.mul(0.24))),
  ).r;
  const grain = noise.sample(
    coord.mul(5.7).add(vec2(curl.mul(0.04), t.mul(0.51))),
  ).r;
  material.fragmentNode = illuminate(
    uv(),
    style,
    billow,
    curl,
    grain,
    uniform(u.coal.value as T.Color),
    uniform(u.flame.value as T.Color),
    uniform(u.core.value as T.Color),
  ) as T.Node<"vec4">;
  return material;
}
