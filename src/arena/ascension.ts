import * as T from "three";
import { glow, texture, smooth } from "./effects";
const tau = Math.PI * 2;

// Each overlapping primary has a bent spine, a raised vane and its own phase.
// The wing opens from the shoulder first, then the outer feathers fan out.
function pinions() {
  const pos: number[] = [],
    uv: number[] = [],
    order: number[] = [],
    index: number[] = [];
  for (let row = 0; row < 3; row++) {
    const n = 15 - row * 2;
    for (let i = 0; i < n; i++) {
      const k = i / (n - 1),
        base = pos.length / 3,
        reach = 1 - row * 0.23;
      const tipX = (4.38 - 3.08 * k ** 1.42 + 0.063 * Math.sin(i * 8)) * reach;
      const tipY = (2.46 - 4.12 * k + 0.66 * k * k) * reach;
      for (let j = 0; j <= 22; j++) {
        const u = j / 22,
          arch = Math.sin(Math.PI * u);
        const x = 0.29 + u * tipX + 0.18 * arch;
        const y =
          0.09 + u * tipY + (0.59 - k * 0.55) * arch - 0.23 * Math.sin(tau * u);
        const width = Math.pow(arch, 0.72) * (0.25 + 0.101 * u) * reach;
        for (let b = 0; b <= 2; b++) {
          const side = b - 1;
          pos.push(
            x - (side * width * tipY) / tipX,
            y + side * width,
            -0.24 * arch + row * 0.145 + i * 0.023 + (b === 1 ? 0.022 : 0),
          );
          uv.push(u, side);
          order.push(k, row);
          if (j < 22 && b < 2) {
            const a = base + j * 3 + b;
            index.push(a, a + 3, a + 1, a + 1, a + 3, a + 4);
          }
        }
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setAttribute("order", new T.Float32BufferAttribute(order, 2));
  geo.setIndex(index);
  return geo;
}

function inscriptions() {
  return texture(1024, (g) => {
    g.translate(512, 512);
    g.lineCap = "round";
    for (const [r, w] of [
      [356, 2],
      [365, 4],
      [452, 3],
      [462, 1.5],
      [486, 2],
    ]) {
      g.beginPath();
      g.strokeStyle = "#fff6c1";
      g.lineWidth = w;
      g.arc(0, 0, r, 0, tau);
      g.stroke();
    }
    g.strokeStyle = "#fffbe3";
    for (let i = 0; i < 32; i++) {
      g.save();
      g.translate(0, -409);
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(0, 26);
      g.lineTo(0, -26);
      for (const s of [-1, 1]) {
        g.moveTo(0, -22);
        g.lineTo(s * 15, -8 + (i % 3) * 9);
        g.lineTo(s * (i % 2 ? 7 : 16), 15);
        if ((i + s) % 3) {
          g.moveTo(0, 16);
          g.lineTo(s * 11, 4);
        }
      }
      g.stroke();
      g.fillStyle = "#ffda91";
      g.rotate(Math.PI / 4);
      g.fillRect(-5, -5, 10, 10);
      g.restore();
      g.fillRect(-2, -483, 4, i % 4 ? 8 : 18);
      g.rotate(tau / 32);
    }
  });
}
// Loose quills lift from the halo as the rarest oaths are sworn.
// Keep the center clear for the eyes, hands and weapon.
function quills(scene: T.Scene) {
  const feather = new T.Shape();
  feather.moveTo(0, -0.52);
  feather.bezierCurveTo(-0.18, -0.21, -0.07, 0.26, 0.12, 0.5);
  feather.quadraticCurveTo(0.13, 0.21, 0.076, 0.033);
  feather.lineTo(0.048, -0.061);
  feather.lineTo(0.089, -0.023);
  feather.quadraticCurveTo(0.074, -0.25, 0, -0.52);
  const mesh = new T.InstancedMesh(
    new T.ShapeGeometry(feather, 6),
    new T.MeshBasicMaterial({
      color: 0xffcb70,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      toneMapped: false,
    }),
    42,
  );
  scene.add(mesh);
  mesh.frustumCulled = false;
  const pivot = new T.Object3D();
  return (s: number, rank: number) => {
    mesh.visible = s > 0 && rank >= 4;
    if (!mesh.visible) return;
    mesh.count = rank === 5 ? 42 : 25;
    mesh.material.opacity = smooth(s / 0.27) * 0.73;
    for (let i = 0; i < mesh.count; i++) {
      const a = i * 7.42,
        sign = i % 2 ? -1 : 1;
      const age = (s * (0.25 + 0.011 * (i % 9)) + i * 0.38197) % 1;
      const span = 0.84 + ((i * 1.276) % 2.35);
      const z = 0.9 * Math.sin(a) + 0.21;
      pivot.position.set(
        sign * (span + 0.21 * Math.sin(a + s * 3) + 0.28 * age),
        3.05 - 3.18 * age + 0.16 * Math.sin(5 * s + i),
        z,
      );
      pivot.rotation.set(
        0.34 * Math.sin(a + s * 4),
        s * 3 + i,
        sign * (s * 2 + a),
      );
      pivot.scale.setScalar(
        (0.115 + z * 0.065 + 0.014 * (i % 4)) *
          smooth(age / 0.09) *
          smooth((1 - age) / 0.18),
      );
      pivot.updateMatrix();
      mesh.setMatrixAt(i, pivot.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
}

export function ascension(scene: T.Scene, map: T.Texture) {
  const material = new T.ShaderMaterial({
    uniforms: {
      time: { value: 0 },
      spread: { value: 0 },
      strength: { value: 0 },
      tint: { value: new T.Color() },
    },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `
   attribute vec2 order;varying vec2 v;varying float phase;
   uniform float time,spread;
   void main(){
    v=uv;phase=order.x*2.+order.y*.38;
    vec3 p=position;
    float bend=smoothstep(.0,.92,spread-.08*order.x);
    float a=(1.-bend)*(.82+.6*order.x)+sin(time*2.7-phase)*.034;
    p.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xy;
    p.z+=uv.x*(.21*sin(time*2.-phase)-.7*(1.-bend));
    p.x*=.28+.72*bend;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,
    fragmentShader: `
    varying vec2 v;varying float phase;
    uniform vec3 tint;uniform float strength,time;
    void main(){
     float d=abs(v.y);
     float vein=pow(max(0.,1.-d),24.);
     float fiber=244.*v.x-28.*d+phase*13.+7.*d*d;
     float barb=sin(fiber)*.044+sin(1.93*fiber+2.)*.037;
     float gap=pow(max(0.,cos(fiber*.264)),32.);
     if(d>.998-gap*.18) discard;
     float edge=smoothstep(.91,.995,d-gap*.11);
     float shine=pow(max(0.,cos(v.x*6.-time*3.+phase)),12.);
     float bright=.075+.37*v.x*v.x+.13*v.y+barb+shine*.21;
     vec3 col=mix(sqrt(tint),vec3(1.,.91,.73),.16+v.x*.32);
     vec3 rim=vec3(1.,.87,.48)*(vein*.51+edge*.47+.69*smoothstep(.88,1.,v.x));
     gl_FragColor=vec4(col*bright+rim,strength*smoothstep(.02,.38,v.x));
    }`,
  });
  const wings = new T.Group();
  scene.add(wings);
  const shape = pinions();
  const shed = quills(scene);
  for (const sign of [-1, 1]) {
    const wing = new T.Mesh(shape, material);
    wing.scale.x = sign;
    wings.add(wing);
  }
  const portal = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      map: inscriptions(),
      depthWrite: false,
      transparent: true,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      toneMapped: false,
    }),
  );
  scene.add(portal);
  const gold = new T.Color(0xffc15e);
  const crown = glow(scene, map, 0xffd778, 1);
  const comets = Array.from({ length: 3 }, (_, j) => {
    const head = glow(scene, map, 0xffd16a, 0.36);
    const geo = new T.BufferGeometry(),
      indices: number[] = [];
    const pos = new T.BufferAttribute(new Float32Array(2 * 65 * 3), 3);
    geo.setAttribute("position", pos);
    for (let n = 0; n < 128; n += 2)
      indices.push(n, n + 1, n + 2, n + 2, n + 1, n + 3);
    geo.setIndex(indices);
    const mesh = new T.Mesh(
      geo,
      new T.MeshBasicMaterial({
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        blending: T.AdditiveBlending,
      }),
    );
    mesh.frustumCulled = false;
    scene.add(mesh);
    return { head, mesh, pos, offset: (j * tau) / 3 };
  });
  return (
    time: number,
    elapsed: number,
    open: number,
    arrival: number,
    color: T.Color,
    aspect: number,
    solo: boolean,
    phase: number,
    rank: number,
  ) => {
    shed(solo ? phase - 0.56 : -1, rank);
    const spread = smooth((elapsed - 0.19) / 1.39);
    const hot = gold.clone().lerp(color, spread * 0.85);
    const flash = Math.sin(open * Math.PI);
    wings.visible = elapsed >= 0;
    wings.position.set(0, 1.62 - arrival * 0.43, -1.03);
    wings.scale.setScalar(
      Math.min(0.94, aspect * 0.82 + 0.13) *
        (1 - arrival * (solo ? 0.39 : 0.15)),
    );
    material.uniforms.time.value = time;
    material.uniforms.spread.value = spread;
    material.uniforms.strength.value =
      spread * (1 - arrival * (solo ? 0.12 : 0.75));
    material.uniforms.tint.value.copy(hot);
    portal.visible = elapsed >= 0;
    portal.material.color.copy(hot).lerp(gold, 0.28);
    portal.material.opacity = spread * (0.91 - 0.54 * arrival);
    portal.position.set(0, 0.1 + 2.42 * open, -0.24 - 0.87 * open);
    portal.rotation.set(
      -Math.PI * 0.5 - open * 0.31,
      open * 0.09,
      time * 0.41 + spread * 1.52 + open * 1.9,
    );
    portal.scale.setScalar(
      4.29 +
        flash * 1.32 +
        arrival * (solo ? -1.07 : 1.04) +
        arrival * 0.29 * Math.cos(phase * 4),
    );
    crown.position.copy(portal.position);
    crown.scale.set(3.96, 0.18 + flash * 2.8, 1);
    crown.material.opacity = flash * 0.85 + arrival * 0.32;
    crown.material.color.copy(hot);
    for (const { head, mesh, pos, offset } of comets) {
      mesh.visible = head.visible = elapsed >= 0 && arrival < 1;
      if (!mesh.visible) continue;
      mesh.material.opacity = head.material.opacity =
        smooth(elapsed / 0.42) * (1 - arrival);
      mesh.material.color.copy(hot).lerp(gold, 0.39);
      for (let i = 0; i <= 64; i++) {
        const u = i / 64;
        const a = offset + time * 2.4 + spread * 2.1 - u * 2.38;
        const r = (2.35 - 0.98 * spread + 0.58 * u) * (1 - 0.74 * open);
        const x = r * Math.cos(a),
          y =
            0.26 +
            1.43 * spread +
            1.3 * open -
            0.59 * u +
            0.56 * Math.sin(a + 0.73 * offset),
          z = r * Math.sin(a) * 0.78;
        const width = 0.038 * (1 - u) ** 1.4;
        pos.setXYZ(2 * i, x, y - width, z);
        pos.setXYZ(2 * i + 1, x, y + width, z);
        if (!i) head.position.set(x, y, z);
      }
      pos.needsUpdate = true;
    }
  };
}
