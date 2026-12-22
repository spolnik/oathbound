import * as T from "three";
import { graphics, resolution, shadowSize, type View } from "../graphics";

const vertexShader = `
varying vec2 coord;
void main(){
  coord=.5+.5*position.xy;
  gl_Position=vec4(position.xy,0.,1.);
}`;

// Work on the resolved canvas so ACES, alpha-tested hair, additive spells
// and the chapel's transparent backdrop keep their original color pipeline.
// Extract light in linear space at quarter size. Broad and tight halos are
// sampled separately to keep fine highlights on armor and jewels legible.
const common = `
varying vec2 coord;
uniform sampler2D frame;
uniform vec2 pixel;
vec3 linearLight(vec2 uv) {
  vec3 c=texture2D(frame,uv).rgb;
  return c*c;
}`;
const highlights =
  common +
  `
vec3 bright(vec2 pos){
  vec3 light=linearLight(pos);
  float peak=max(light.r,max(light.g,light.b));
  return light*smoothstep(.48,.98,peak);
}
void main() {
  vec2 stepUV=pixel*1.1;
  vec3 glow=bright(coord+stepUV)+bright(coord-stepUV)+bright(coord+vec2(stepUV.x,-stepUV.y))+bright(coord+vec2(-stepUV.x,stepUV.y));
  gl_FragColor=vec4(glow*.25,1.);
}`;
const compose =
  common +
  `
uniform sampler2D halo;
vec3 bloom(vec2 stepUV) {
  return .25*(texture2D(halo,coord+stepUV).rgb+texture2D(halo,coord-stepUV).rgb
   +texture2D(halo,coord+vec2(-stepUV.x,stepUV.y)).rgb+texture2D(halo,coord+vec2(stepUV.x,-stepUV.y)).rgb);
}
void main() {
  vec4 source=texture2D(frame,coord);
  vec3 c=source.rgb*source.rgb;
  vec2 d=coord-.5;
  float mid=smoothstep(.025,.55,dot(c,vec3(.24,.68,.08)));
  c*=mix(vec3(.94,.99,1.05),vec3(1.05,1.01,.96),mid);
  c*=1.-.235*smoothstep(.06,.48,dot(d,d));
  vec3 glow=.12*bloom(pixel*3.)+.085*bloom(pixel*8.)+.048*bloom(pixel*16.);
  // Preserve additive pixels on transparent canvases and cover only the
  // new light spill. HUD elements stay sharp in their separate DOM layer.
  gl_FragColor=vec4(sqrt(c+glow),max(source.a,max(glow.r,max(glow.g,glow.b))));
}`;

function lens(gl: T.WebGLRenderer) {
  const image = new T.FramebufferTexture(1, 1);
  image.minFilter = image.magFilter = T.LinearFilter;
  const haze = new T.WebGLRenderTarget(1, 1, { depthBuffer: false });
  const pixel = new T.Vector2();
  const size = new T.Vector2();
  const geometry = new T.BufferGeometry();
  geometry.setAttribute(
    "position",
    new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3),
  );
  const camera = new T.Camera();
  const make = (fragmentShader: string) => {
    const mesh = new T.Mesh(
      geometry,
      new T.ShaderMaterial({
        uniforms: {
          frame: { value: image },
          halo: { value: haze.texture },
          pixel: { value: pixel },
        },
        vertexShader,
        fragmentShader,
        depthTest: false,
        depthWrite: false,
        blending: T.NoBlending,
        toneMapped: false,
      }),
    );
    mesh.frustumCulled = false;
    return mesh;
  };
  const filter = make(highlights),
    quad = make(compose);
  return {
    draw() {
      gl.getDrawingBufferSize(size);
      if (!size.x || !size.y || gl.getContext().isContextLost()) return;
      if (image.image.width !== size.x || image.image.height !== size.y) {
        image.dispose();
        image.image.width = size.x;
        image.image.height = size.y;
        image.needsUpdate = true;
        haze.setSize(Math.ceil(size.x / 4), Math.ceil(size.y / 4));
        pixel.set(1 / size.x, 1 / size.y);
      }
      gl.copyFramebufferToTexture(image);
      gl.setRenderTarget(haze);
      try {
        gl.render(filter, camera);
      } finally {
        gl.setRenderTarget(null);
      }
      gl.render(quad, camera);
    },
    dispose() {
      geometry.dispose();
      filter.material.dispose();
      quad.material.dispose();
      haze.dispose();
      image.dispose();
    },
  };
}

export function presentation(
  gl: T.WebGLRenderer | import("three/webgpu").WebGPURenderer,
  view: View,
  mode = graphics(),
) {
  const canvas = gl.domElement;
  canvas.dataset.graphics = mode;
  const film =
    mode === "Cinematic" && gl instanceof T.WebGLRenderer
      ? lens(gl)
      : undefined;
  return {
    mode,
    shadows(light: T.DirectionalLight) {
      const n = Math.min(
        gl instanceof T.WebGLRenderer ? gl.capabilities.maxTextureSize : 4096,
        shadowSize(mode, light.shadow.mapSize.x),
      );
      light.shadow.mapSize.set(n, n);
      canvas.dataset.shadows = String(n);
    },
    // The imported rigs cast onto the floor. Also shade their opaque
    // surfaces from each other (visor onto skin, bracer onto tunic).
    receive(root: T.Object3D) {
      if (mode === "Performance") return;
      root.traverse((node) => {
        if (
          node instanceof T.Mesh &&
          node.castShadow &&
          node.material instanceof T.MeshStandardMaterial &&
          !node.material.transparent
        )
          node.receiveShadow = true;
      });
    },
    resize(w: number, h: number) {
      if (!w || !h) return;
      gl.setDrawingBufferSize(
        w,
        h,
        resolution(mode, view, w, h, window.devicePixelRatio),
      );
    },
    finish() {
      film?.draw();
    },
    dispose() {
      film?.dispose();
      delete canvas.dataset.graphics;
      delete canvas.dataset.shadows;
    },
  };
}
