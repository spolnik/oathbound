import * as T from "three";

// The moon stays to the right of the gate. Its shadow map follows the rigs
// each frame. A cold rim separates dark armor from the blue of the paving.
export function nightLights(scene: T.Scene) {
  scene.background = new T.Color(0x0b172a);
  scene.fog = new T.Fog(0x253851, 24, 36);
  scene.add(new T.HemisphereLight(0xbfd6ff, 0x99a6bc, 1.04));
  const moon = new T.DirectionalLight(0xb7d9ff, 2.25);
  moon.position.set(6, 10, -4);
  moon.castShadow = true;
  moon.shadow.mapSize.set(1536, 1536);
  Object.assign(moon.shadow.camera, {
    left: -10,
    right: 10,
    top: 10,
    bottom: -10,
    near: 0.1,
    far: 38,
  });
  moon.shadow.camera.updateProjectionMatrix();
  moon.shadow.normalBias = 0.018;
  moon.shadow.bias = -0.00032;
  moon.shadow.radius = 2;
  const rim = new T.DirectionalLight(0x9acaff, 4.0);
  rim.position.set(-6, 1.5, -4);
  const key = new T.DirectionalLight(0xffe6ca, 1.9);
  key.position.set(-4, 2, 6);
  scene.add(moon, rim, key);
  return moon;
}

const water = `
uniform sampler2D reflection;
uniform float seconds;
varying vec2 yard;
varying vec2 mirrorUV;
float seed(vec2 p){
 vec3 v=fract(p.xyx*vec3(.1031,.11369,.13787));
 v+=dot(v,v.yzx+19.19);
 return fract((v.x+v.y)*v.z);
}
float noiseAt(vec2 p){
 vec2 a=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(seed(a),seed(a+vec2(1,0)),f.x),mix(seed(a+vec2(0,1)),seed(a+1.),f.x),f.y);
}
// Gradients of two expanding wave fronts in each rain cell.
vec2 rings(vec2 p){
 vec2 cell=floor(p);
 float cycle=seconds*1.63+seed(cell);
 vec2 center=vec2(seed(cell+floor(cycle)),seed(cell+floor(cycle)+19.));
 vec2 d=fract(p)-.29-.42*center;
 float age=fract(cycle), r=length(d);
 float front=(r-.25*age)*80.;
 return d/(.001+r)*sin(front)*exp(-abs(front)*.42)*(1.-age)*smoothstep(0.,.09,age);
}
`;
const dampness = `
float grit=dot(diffuseColor.rgb,vec3(.24,.62,.14));
float wet=smoothstep(.35,.68,.59*noiseAt(yard*.72)+.27*noiseAt(yard*2.9)+.14*noiseAt(yard*13.)-.36*grit);
roughnessFactor=mix(.53,.19,wet);
diffuseColor.rgb*=mix(vec3(.176,.242,.32),vec3(.085,.136,.211),wet);
`;
const sheen = `
vec2 ripple=rings(yard*1.85)+rings(yard*2.42+3.);
vec2 cut=dHdxy_fwd()*(1.-wet*.85);
normal=perturbNormalArb(-vViewPosition,normal,cut+ripple*.13*(.16+wet),faceDirection);
`;
const reflected = `
vec2 uv=mirrorUV+vec2(1.,-1.)*(cut*.15+ripple*.026+vec2(noiseAt(yard*27.),noiseAt(yard*14.))*.005-.0025);
vec2 blur=vec2(.001,.004)*(2.-wet);
vec3 image=.5*texture2D(reflection,uv).rgb+.25*(texture2D(reflection,uv+blur).rgb+texture2D(reflection,uv-blur).rgb);
float fresnel=pow(1.-clamp(normal.z,0.,1.),3.);
outgoingLight+=image*(.015+.235*wet+fresnel*.42);
outgoingLight+=vec3(.06,.13,.2)*length(ripple)*(.15+wet);
outgoingLight*=1.-.91*smoothstep(8.,18.,length(yard));
`;

// Both cameras are orthographic. Reflect the camera across the paving and
// invert screen Y to keep a right-handed view. Render at a third resolution
// and reuse the shadow pass. Do not retain the target after a battle.
export function wetStone(scene: T.Scene, paving: T.Texture) {
  const seconds = { value: 0 };
  paving.repeat.setScalar(4.8);
  paving.offset.setScalar(-1.9);
  const material = new T.MeshStandardMaterial({
    map: paving,
    bumpMap: paving,
    bumpScale: 0.42,
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.seconds = seconds;
    shader.uniforms.reflection = { value: reflection.texture };
    shader.vertexShader =
      "varying vec2 yard; varying vec2 mirrorUV;\n" +
      shader.vertexShader.replace(
        "#include <project_vertex>",
        `#include <project_vertex>
   mirrorUV=vec2(.5)+vec2(.5,-.5)*gl_Position.xy/gl_Position.w;
   yard=(modelMatrix*vec4(transformed,1.)).xz;`,
      );
    shader.fragmentShader =
      water +
      shader.fragmentShader
        .replace(
          "#include <roughnessmap_fragment>",
          "#include <roughnessmap_fragment>\n" + dampness,
        )
        .replace("#include <normal_fragment_maps>", sheen)
        .replace(
          "#include <opaque_fragment>",
          reflected + "\n#include <opaque_fragment>",
        );
  };
  const ground = new T.Mesh(new T.PlaneGeometry(72, 72), material);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  const reflection = floorReflection(scene, ground);
  return {
    ...reflection,
    render(
      renderer: T.WebGLRenderer,
      camera: T.OrthographicCamera,
      time: number,
    ) {
      seconds.value = time;
      reflection.render(renderer, camera);
    },
  };
}

export function floorReflection(scene: T.Scene, ground: T.Mesh) {
  const mirror = new T.OrthographicCamera();
  const flip = new T.Matrix4().makeScale(1, -1, 1);
  const target = new T.WebGLRenderTarget(1, 1);
  const size = new T.Vector2();
  return {
    texture: target.texture,
    render(renderer: T.WebGLRenderer, camera: T.OrthographicCamera) {
      renderer.getDrawingBufferSize(size);
      size.multiplyScalar(Math.min(1 / 3, 560 / Math.max(size.x, size.y)));
      target.setSize(
        Math.max(1, Math.round(size.x)),
        Math.max(1, Math.round(size.y)),
      );
      mirror.copy(camera);
      mirror.matrix
        .copy(flip)
        .multiply(camera.matrixWorld)
        .multiply(flip)
        .decompose(mirror.position, mirror.quaternion, mirror.scale);
      ground.visible = false;
      renderer.setRenderTarget(target);
      try {
        renderer.render(scene, mirror);
      } finally {
        renderer.setRenderTarget(null);
        ground.visible = true;
      }
      renderer.shadowMap.autoUpdate = false;
      try {
        renderer.render(scene, camera);
      } finally {
        renderer.shadowMap.autoUpdate = true;
      }
    },
    dispose() {
      target.dispose();
    },
  };
}

// Wind and rain advance on the scene clock. The same time sample produces
// the same streaks and drifting smoke after pause, zoom or a frame redraw.
export function downpour(scene: T.Scene) {
  const count = 2400;
  const stream = new T.BufferGeometry();
  const vertex = new Float32Array(count * 6);
  for (let i = 0; i < count; i++) {
    vertex.set([i, 0, 0, i, 1, 0], 6 * i);
  }
  stream.setAttribute("position", new T.BufferAttribute(vertex, 3));
  const seconds = { value: 0 };
  const rain = new T.LineSegments(
    stream,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { seconds },
      vertexShader: `
   uniform float seconds;
   varying float opacity;
   float random(float n){return fract(sin(n*35.137)*2345.3);}
   void main(){
    float i=position.x;
    float speed=.92+.3*random(i+33.);
    float t=seconds*speed+random(i);
    float v=fract(t);
    float altitude=(1.-v)*8.;
    float gust=sin(seconds*.83)+.28*sin(seconds*2.);
    vec3 drop=vec3(22.*random(i+13.)-11.+v*1.17+.12*gust,altitude,random(i+65.)*21.-11.);
    drop+=position.y*vec3(-.052-.015*gust,.29+.2*random(i+9.),.039);
    opacity=(.075+.225*random(i+2.))*(1.-position.y)*smoothstep(0.,.23,altitude);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(drop,1.);
   }`,
      fragmentShader: `varying float opacity;
   void main(){gl_FragColor=vec4(.55,.78,1.,opacity);}`,
    }),
  );
  rain.frustumCulled = false;
  scene.add(rain);
  return (time: number) => {
    seconds.value = time;
  };
}

export function smoke(parent: T.Group, x: number, z: number, base = 1.24) {
  const seconds = { value: 0 };
  const plume = new T.Mesh(
    new T.PlaneGeometry(2.65, 4.6),
    new T.ShaderMaterial({
      uniforms: { seconds },
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      vertexShader: `varying vec2 v;
   void main(){
    v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
      fragmentShader: `
   uniform float seconds;
   varying vec2 v;
   float hash(vec2 p){return fract(sin(dot(p,vec2(37.1,81.7)))*4218.351);}
   float noise(vec2 p){
    vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
   }
   void main(){
    vec2 p=v*vec2(5.,7.)-vec2(seconds*.45,seconds*1.32);
    float cloud=noise(p)*.54+noise(p*2.2)*.28+noise(p*4.4)*.13+noise(p*9.)*.05;
    float center=.46+(noise(p*.55)-.45)*.34+.23*v.y;
    float alpha=(1.-smoothstep(.0,.13+.38*v.y,abs(v.x-center)))*smoothstep(.0,.14,v.y)*(1.-smoothstep(.46,1.,v.y));
    vec3 col=mix(vec3(.99,.48,.19),vec3(.28,.33,.41),smoothstep(.04,.44,v.y));
    gl_FragColor=vec4(col,alpha*smoothstep(.25,.78,cloud)*.68);
   }`,
    }),
  );
  plume.position.set(x, base + 2.3, z - 0.7);
  plume.rotation.x = -0.56;
  parent.add(plume);
  return (time: number) => {
    seconds.value = time;
  };
}
