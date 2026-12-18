import { useEffect, useRef, useState } from "react";
import { Icon } from "./ui";

export function Helm() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const target = canvas.current!;
    if (!target.getContext("webgl2", { alpha: true, antialias: true })) return;
    let disposed = false;
    let release = () => {};
    async function display() {
      const [T, { GLTFLoader }, { RoomEnvironment }] = await Promise.all([
        import("three"),
        import("three/addons/loaders/GLTFLoader.js"),
        import("three/addons/environments/RoomEnvironment.js"),
      ]);
      if (disposed) return;
      const { scene: model } = await new GLTFLoader().loadAsync("/helm.glb");
      if (disposed) return;
      const renderer = new T.WebGLRenderer({
        canvas: target,
        alpha: true,
        antialias: true,
      });
      renderer.setSize(520, 520, false);
      renderer.toneMapping = T.ACESFilmicToneMapping;
      const scene = new T.Scene();
      const env = new RoomEnvironment();
      const pmrem = new T.PMREMGenerator(renderer);
      const map = pmrem.fromScene(env);
      scene.environment = map.texture;
      env.dispose();
      pmrem.dispose();
      const camera = new T.PerspectiveCamera(33, 1, 0.1, 20);
      camera.position.set(0, 0.35, 5);
      camera.lookAt(0, 0, 0);
      const rim = new T.DirectionalLight(0xffcb70, 4);
      rim.position.set(-2, 3, -2);
      const key = new T.DirectionalLight(0xfff0ce, 2.1);
      key.position.set(3, 3, 4);
      scene.add(rim, key, model);
      const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
      let last = -100;
      function draw(ms: number) {
        if (ms - last < 33) return;
        last = ms;
        model.rotation.y = still ? -0.42 : Math.sin(ms * 0.00065) * 0.85;
        model.position.y = still ? 0 : Math.sin(ms * 0.0016) * 0.045;
        renderer.render(scene, camera);
      }
      release = () => {
        renderer.setAnimationLoop(null);
        model.traverse((o) => {
          if (o instanceof T.Mesh) {
            o.geometry.dispose();
            o.material.dispose();
          }
        });
        map.dispose();
        renderer.dispose();
      };
      draw(0);
      if (!still) renderer.setAnimationLoop(draw);
      setReady(true);
    }
    display().catch(() => {
      release();
    });
    return () => {
      disposed = true;
      release();
    };
  }, []);
  return (
    <div className="helm">
      <canvas ref={canvas} hidden={!ready} aria-label="Great helm" />
      {!ready && <Icon id={0} />}
    </div>
  );
}
