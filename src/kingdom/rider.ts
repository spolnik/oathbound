import { steer } from "./canter";
import { budget, graphics } from "../graphics";
import * as T from "three";
import { mount } from "../arena/mount";
import { disposeScene } from "../arena/forge";

// Both map markers share one offscreen WebGL context. Only present a finished
// frame, so a lost context leaves the rider on the map while Three recovers.
let shared: T.WebGLRenderer | undefined;
let users = 0;
function acquireRenderer() {
  if (!shared) {
    const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
    const size = budget[graphics()].rider;
    renderer.setSize(size, size, false);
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
  const scene = new T.Scene();
  const sun = new T.DirectionalLight(0xffe6c6, 3.8);
  sun.position.set(-5, 9, 4);
  const edge = new T.DirectionalLight(0xa6cfff, 2.1);
  edge.position.set(4, 4, -3);
  scene.add(sun, edge, new T.HemisphereLight(0xfff9eb, 0xb7afbe, 1.65));
  const { root, pose } = mount(scene, rival);
  let yaw = rival ? -1.07 : 1.04,
    previous = 0;
  const draw = (t: number, walk: number, bearing: number, beat: number) => {
    if (gl.isContextLost() || surface.isContextLost?.()) return false;
    const turn = steer(yaw, bearing, Math.max(0, Math.min(0.1, t - previous)));
    previous = t;
    yaw = turn.yaw;
    root.rotation.y = yaw;
    const lean = turn.lean * walk;
    pose(t, walk, beat, lean);
    renderer.render(scene, camera);
    if (gl.isContextLost()) return false;
    surface.globalCompositeOperation = "copy";
    surface.drawImage(renderer.domElement, 0, 0, canvas.width, canvas.height);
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
