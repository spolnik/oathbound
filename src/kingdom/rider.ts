import { trotRate } from "../hoofbeats";
import * as T from "three";
import { Forge, joint, disposeScene } from "../arena/forge";

// Both map markers share one offscreen WebGL context. Only present a finished
// frame, so a lost context leaves the rider on the map while Three recovers.
let shared: T.WebGLRenderer | undefined;
let users = 0;
function acquireRenderer() {
  if (!shared) {
    const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(300, 300, false);
    shared = renderer;
  }
  users++;
  return shared;
}
function releaseRenderer(renderer: T.WebGLRenderer) {
  if (--users === 0) {
    shared = undefined;
    renderer.dispose();
    renderer.forceContextLoss();
  }
}

// A miniature standard-bearer. The horse faces local +Z, turns with the trail
// tangent and trots in diagonal pairs. The rider rises in the stirrups on contact.
export function standard(canvas: HTMLCanvasElement, rival: boolean) {
  canvas.width = canvas.height = 300;
  const surface = canvas.getContext("2d");
  if (!surface) throw new Error("Cannot draw map marker");
  const renderer = acquireRenderer();
  const gl = renderer.getContext();
  const camera = new T.OrthographicCamera(-2, 2, 2, -2, 0.1, 30);
  camera.position.set(0, 7.4, 10);
  camera.lookAt(0, 1.44, 0);
  const scene = new T.Scene(),
    mat = new T.MeshStandardMaterial({
      vertexColors: true,
      metalness: 0.18,
      roughness: 0.48,
      side: T.DoubleSide,
    });
  const sun = new T.DirectionalLight(0xffe6c6, 3.8);
  sun.position.set(-5, 9, 4);
  const edge = new T.DirectionalLight(0xa6cfff, 2.1);
  edge.position.set(4, 4, -3);
  scene.add(sun, edge, new T.HemisphereLight(0xfff9eb, 0xb7afbe, 1.65));
  const root = joint(scene, 0, 0, 0),
    body = joint(root, 0, 0, 0);
  const hide = rival ? 0x34212a : 0xc2a481,
    dark = 0x211c24,
    leather = 0x542a19;
  const cloth = rival ? 0xca1c13 : 0x1558ca,
    bright = rival ? 0xff5427 : 0x56baff;
  const steel = 0x9caabd,
    silver = 0xe6e1d5,
    gold = 0xffc44a;
  const f = new Forge();
  f.orb(hide, 0, 1.02, 0, 0.345, 0.39, 0.83);
  f.orb(hide, 0, 1.05, -0.51, 0.36, 0.38, 0.43);
  f.orb(hide, 0, 1.06, 0.48, 0.36, 0.415, 0.36);
  f.rod(hide, [0, 1.03, 0.44], [0, 1.82, 0.8], 0.36, 0.18);
  f.rod(dark, [0, 1.14, 0.24], [0, 1.97, 0.69], 0.16, 0.09);
  f.orb(hide, 0, 1.77, 0.93, 0.205, 0.226, 0.36, 0.58);
  f.rod(hide, [0, 1.79, 1], [0, 1.45, 1.26], 0.174, 0.116);
  f.orb(dark, 0, 1.45, 1.26, 0.125, 0.11, 0.14);
  f.rod(gold, [0, 1.52, 1.2], [0, 1.48, 1.24], 0.147, 0.145);
  f.rod(steel, [0, 1.94, 0.97], [0, 1.62, 1.3], 0.157, 0.081);
  f.orb(leather, 0, 1.33, -0.1, 0.39, 0.13, 0.42);
  for (const s of [-1, 1]) {
    f.rod(hide, [s * 0.11, 1.9, 0.78], [s * 0.14, 2.13, 0.77], 0.08, 0.007);
    f.orb(dark, s * 0.17, 1.795, 1.03, 0.035, 0.038, 0.045);
    f.rod(leather, [s * 0.168, 1.58, 1.15], [s * 0.18, 1.91, 0.8], 0.024);
    f.rod(leather, [s * 0.145, 1.565, 1.14], [s * 0.22, 1.62, 0.25], 0.019);
    f.orb(cloth, s * 0.27, 1.15, -0.44, 0.115, 0.37, 0.395, 0.22);
    f.rod(gold, [s * 0.29, 0.83, -0.57], [s * 0.32, 0.92, -0.22], 0.023);
    f.orb(gold, s * 0.38, 1.12, -0.47, 0.035, 0.13, 0.072);
    f.orb(steel, s * 0.27, 1.1, 0.58, 0.122, 0.27, 0.25, -0.2);
  }
  f.mesh(body, mat);
  const tail = joint(body, 0, 1.22, -0.8);
  f.rod(dark, [0, 0, 0], [0, -0.43, -0.35], 0.085, 0.14);
  f.rod(dark, [0, -0.43, -0.35], [0, -0.87, -0.47], 0.14, 0.032);
  f.mesh(tail, mat);
  const limbs = [-1, 1].flatMap((front) =>
    [-1, 1].map((side) => {
      const thigh = joint(body, side * 0.205, 1, front * 0.51),
        shin = joint(thigh, 0, -0.48, 0.08 * front);
      f.rod(hide, [0, 0, 0], [0, -0.48, 0.08 * front], 0.146, 0.079);
      f.mesh(thigh, mat);
      f.rod(hide, [0, 0, 0], [0, -0.41, -0.09 * front], 0.073, 0.052);
      f.rod(
        steel,
        [0, -0.14, -0.034 * front],
        [0, -0.32, -0.07 * front],
        0.08,
        0.07,
      );
      f.orb(dark, 0, -0.46, -0.08 * front + 0.04, 0.091, 0.069, 0.119);
      f.mesh(shin, mat);
      return { thigh, shin, phase: front * side };
    }),
  );
  const rider = joint(body, 0, 1.35, -0.1);
  f.plate(steel, 0, 0.35, 0, 0.266, 0.179, 0.54, 0.79);
  f.plate(gold, 0, 0.16, 0, 0.24, 0.21, 0.096, 0.84);
  f.orb(silver, 0, 0.82, 0.04, 0.194, 0.23, 0.196);
  f.plate(dark, 0, 0.83, 0.082, 0.205, 0.197, 0.082);
  f.plate(gold, 0, 0.88, 0.065, 0.201, 0.21, 0.044);
  f.orb(cloth, 0, 1.06, -0.13, 0.069, 0.121, 0.257, -0.41);
  f.rod(cloth, [0, 1.14, -0.25], [0, 0.91, -0.5], 0.088, 0.015);
  f.orb(cloth, 0, 0.29, -0.308, 0.29, 0.45, 0.113, 0.39);
  for (const s of [-1, 1]) {
    f.orb(gold, s * 0.264, 0.556, 0.032, 0.157, 0.157, 0.18);
    f.orb(silver, s * 0.274, 0.59, 0.049, 0.153, 0.144, 0.158);
    f.rod(steel, [s * 0.27, 0.54, 0.04], [s * 0.32, 0.29, 0.19], 0.105, 0.078);
    f.rod(steel, [s * 0.32, 0.29, 0.19], [s * 0.266, 0.45, 0.44], 0.088, 0.07);
    f.rod(steel, [s * 0.155, 0.07, 0], [s * 0.39, -0.165, 0.265], 0.138, 0.102);
    f.rod(
      dark,
      [s * 0.39, -0.165, 0.265],
      [s * 0.39, -0.49, 0.12],
      0.108,
      0.075,
    );
    f.orb(dark, s * 0.39, -0.49, 0.19, 0.098, 0.083, 0.177);
  }
  f.orb(gold, 0.385, 0.335, 0.245, 0.044, 0.363, 0.281);
  f.orb(cloth, 0.403, 0.335, 0.245, 0.048, 0.314, 0.232);
  f.orb(gold, 0.456, 0.335, 0.245, 0.03, 0.127, 0.067);
  f.rod(leather, [-0.3, -0.17, 0.392], [-0.3, 1.99, 0.541], 0.031);
  f.rod(gold, [-0.3, 1.95, 0.54], [-0.3, 2.17, 0.555], 0.077, 0.002);
  f.mesh(rider, mat);
  const pennant = joint(rider, -0.3, 1.9, 0.54);
  for (let i = 0; i < 9; i++) {
    const h = 0.213 * (1 - i / 10);
    f.box(
      i === 2 ? gold : i === 0 ? bright : cloth,
      0,
      -0.18,
      -i * 0.113,
      0.039,
      2 * h,
      0.13,
    );
  }
  f.mesh(pennant, mat);
  let yaw = rival ? -1.07 : 1.04;
  const draw = (t: number, walk: number, bearing: number) => {
    if (gl.isContextLost() || surface.isContextLost?.()) return false;
    const angle = bearing - yaw;
    yaw += Math.atan2(Math.sin(angle), Math.cos(angle)) * 0.36;
    root.rotation.y = yaw;
    const beat = t * trotRate;
    body.position.y =
      walk * 0.069 * Math.sin(beat) ** 2 + 0.009 * Math.sin(t * 2.7);
    rider.position.y = 1.35 + walk * 0.055 * Math.sin(2 * beat - 0.5);
    rider.rotation.x = walk * 0.18;
    pennant.rotation.y = 0.18 * Math.sin(t * 5.4) + 0.09 * Math.sin(t * 8);
    pennant.rotation.x = 0.1 * Math.sin(t * 4);
    tail.rotation.x = 0.11 * Math.sin(t * 3) + walk * 0.45;
    for (const { thigh, shin, phase } of limbs) {
      thigh.rotation.x = walk * phase * 0.62 * Math.cos(beat);
      shin.rotation.x =
        walk *
        (Math.max(0, phase * Math.sin(beat)) * 0.94 -
          0.31 * phase * Math.cos(beat));
    }
    renderer.render(scene, camera);
    if (gl.isContextLost()) return false;
    surface.globalCompositeOperation = "copy";
    surface.drawImage(renderer.domElement, 0, 0);
    return true;
  };
  return {
    draw,
    dispose() {
      disposeScene(scene);
      releaseRenderer(renderer);
    },
  };
}
