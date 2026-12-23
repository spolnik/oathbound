import * as T from "three";
import { impact } from "../battleAudio";
import type { Frame } from "../combat";
import { glow, ring, smooth } from "./effects";
import { knight, pose } from "./knight";

// A brief apparition uses the knight rig. It has no selectable tile or
// collision body, and does not change the living party's shared materials.
export function pyre(
  scene: T.Scene,
  canvas: HTMLCanvasElement,
  map: T.Texture,
  homes: T.Vector3[],
  awakened: boolean,
  compressed: boolean,
) {
  const root = new T.Group();
  scene.add(root);
  root.visible = false;
  // Match the battle's prepared texture variant even though the veil
  // replaces the apparition's materials after recruitment.
  const guard = awakened ? knight(root, 0, compressed) : undefined;
  const veil = new T.ShaderMaterial({
    name: "royal-veil",
    transparent: true,
    depthWrite: true,
    uniforms: { phase: { value: 0 }, alpha: { value: 0 } },
    vertexShader: `
    varying float edge;
    varying float height;
    void main(){
      vec4 p=modelViewMatrix*vec4(position,1.);
      height=(modelMatrix*vec4(position,1.)).y;
      edge=1.-abs(dot(normalize(normalMatrix*normal), normalize(p.xyz)));
      gl_Position=projectionMatrix*p;
    }`,
    fragmentShader: `
    varying float edge;
    varying float height;
    uniform float phase,alpha;
    void main(){
      float fire=pow(max(0.,edge),2.)+.45*exp(-abs(height-3.*phase)*5.);
      vec3 tint=mix(vec3(.12,.026,.008),vec3(1.,.64,.15),min(1.,fire*1.6));
      gl_FragColor=vec4(tint,alpha*clamp(height*1.35,0.,1.)*(.68+fire*.32));
      #include <colorspace_fragment>
    }`,
  });
  guard?.root.traverse((o) => {
    if (o instanceof T.Mesh) {
      o.material = veil;
      o.castShadow = false;
    }
  });
  if (!guard) veil.dispose();
  const crown = ring(root, 0.36, 0.038, 0xffcf6c);
  const circle = ring(root, 1, 0.049, 0xff9f37);
  const fire = glow(root, map, 0xff731a, 2.4);
  const edge = glow(root, map, 0xffe6ad, 1.3);
  const particles = Array.from({ length: 44 }, (_, j) =>
    glow(root, map, j % 3 ? 0xff5806 : 0xffdd85, 0.18),
  );
  const origin = new T.Vector3(),
    delta = new T.Vector3();
  return (frame: Frame, p: number, scalar: number) => {
    const call = !!frame.kingStrike;
    root.visible = p < 1 && (!!frame.pyre || call);
    if (!root.visible) {
      if (canvas.dataset.pyre) delete canvas.dataset.pyre;
      return;
    }
    canvas.dataset.pyre = call ? "guard" : String(frame.pyre!.count);
    const from = homes[frame.pyre?.from ?? frame.actor];
    const dest = homes[frame.affected[0]] ?? from;
    const fade = smooth(p * 6) * smooth((1 - p) * 4);
    const flash = Math.sin(Math.PI * p);
    const t = smooth((p - 0.08) / (impact - 0.08));
    origin.copy(from);
    if (guard) {
      guard.root.visible = call;
      if (call) {
        delta.subVectors(dest, from).setY(0).normalize();
        origin
          .copy(dest)
          .addScaledVector(delta, -1.46 - (1 - t) * 1.24 * scalar);
        guard.root.position.copy(origin).setY(0.1 + scalar * 0.4 * (1 - t));
        guard.root.scale.setScalar(1.33);
        guard.root.rotation.y = Math.atan2(delta.x, delta.z);
        pose(
          guard,
          p,
          scalar * (1 - t),
          Math.sin(Math.PI * smooth((p - 0.18) / 0.69)),
        );
        veil.uniforms.phase.value = p;
        veil.uniforms.alpha.value = fade;
      }
    }
    crown.visible = call || !!frame.pyre?.summoned;
    crown.position.copy(origin).setY(call ? 2.75 : 1.55);
    crown.material.opacity = fade;
    const blast = smooth((p - 0.16) / 0.81);
    circle.position.copy(origin).setY(0.09);
    circle.scale.setScalar(0.52 + scalar * (call ? 0.62 : 1.49) * blast);
    circle.material.opacity = fade * (1 - 0.65 * blast);
    fire.position.copy(origin).setY(0.65);
    fire.material.opacity = (call ? 0.33 : 0.79) * flash;
    edge.position.copy(call ? dest : origin).setY(0.9);
    edge.material.opacity = fade * (call ? t : 1);
    for (const [j, spark] of particles.entries()) {
      const a = j * 2.39996,
        spread = scalar * (0.16 + (j % 8) * 0.116) * blast;
      const target = frame.affected[j % Math.max(1, frame.affected.length)];
      spark.position.copy(origin);
      if (!call && target !== undefined && j < 22)
        spark.position.lerp(homes[target], t);
      spark.position.x += Math.cos(a) * spread;
      spark.position.z += Math.sin(a) * spread;
      spark.position.y += 0.16 + scalar * flash * (0.38 + (j % 10) * 0.18);
      spark.material.opacity = fade * scalar;
      spark.scale.setScalar((0.12 + 0.09 * (j % 3)) * flash);
    }
  };
}
