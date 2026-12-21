import * as T from "three";
import { Forge } from "./forge";
import { glow, smooth } from "./effects";
import { floorReflection } from "./reflection";

const tau = Math.PI * 2;
const brass = 0xae773a;
const bronze = 0x8c562d;

// The disk is horizontal. Project the reflection *after* interpolation
// so a perspective push-in still meets the underside of each boot.
function obsidian(active: { value: number }, mirror?: T.Texture | null) {
  const material = new T.MeshStandardMaterial({
    color: 0x414458,
    roughness: 0.34,
    metalness: 0.26,
  });
  material.onBeforeCompile = (shader) => {
    if (mirror) {
      shader.uniforms.pool = { value: mirror };
      shader.uniforms.activeMirror = active;
    }
    shader.vertexShader =
      "varying vec4 screen; varying vec2 stone;\n" +
      shader.vertexShader.replace(
        "#include <project_vertex>",
        `#include <project_vertex>
      screen=gl_Position;stone=position.xy;`,
      );
    shader.fragmentShader =
      `
      varying vec4 screen; varying vec2 stone;
      uniform sampler2D pool;uniform float activeMirror;
      float grain(vec2 p) {
        vec3 a=fract(p.xyx*vec3(.143,.171,.132));
        a+=dot(a,a.yzx+41.);
        return fract((a.x+a.z)*a.y);
      }
      float marble(vec2 p){
        vec2 i=floor(p),f=smoothstep(0.,1.,fract(p));
        return mix(mix(grain(i),grain(i+vec2(1,0)),f.x),mix(grain(i+vec2(0,1)),grain(i+1.),f.x),f.y);
      }
      ` +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
        float r=length(stone);
        vec2 p=stone*vec2(1.7,2.4);
        float dust=marble(p*43.);
        float vein=marble(p+marble(2.2*p)*.41+.12*marble(p*6.)+.04*dust);
        float seam=1.-smoothstep(.0,.028,abs(vein-.38));
        float spoke=abs(sin(atan(stone.y,stone.x)*12.))*r;
        float pixel=max(.042,fwidth(spoke));
        float joints=1.-.52*(1.-smoothstep(0.,pixel,spoke))*smoothstep(1.48,1.5,r);
        outgoingLight*=(.19+.33*vein+.13*dust+.38*seam)*joints;
        ${
          mirror
            ? `
        vec2 pos=.5+vec2(.5,-.5)*screen.xy/screen.w;
        pos+=vec2(.004,.01)*(dust-.5);
        vec2 blur=vec2(.001,.003)*(1.+r);
        vec3 image=.46*texture2D(pool,pos).rgb+.27*(texture2D(pool,pos+blur).rgb+texture2D(pool,pos-blur).rgb);
        outgoingLight+=activeMirror*image*(.26-.16*vein)*(1.-smoothstep(.2,3.8,r))*joints;
        `
            : ""
        }
        #include <opaque_fragment>`,
      );
  };
  return material;
}

export function altar(scene: T.Scene, map: T.Texture, reflect: boolean) {
  const plinth = new T.Group();
  scene.add(plinth);
  const reflection = reflect ? floorReflection(scene, plinth) : undefined;
  const active = { value: 0 };
  const floor = new T.Mesh(
    new T.CircleGeometry(3.4, 128),
    obsidian(active, reflection?.texture),
  );
  floor.rotation.x = -Math.PI * 0.5;
  floor.receiveShadow = true;
  plinth.add(floor);
  const trim = new Forge();
  trim.plate(0x282634, 0, -0.116, 0, 3.4, 3.5, 0.23, 1, 0, 0, 128);
  trim.plate(0x191927, 0, -0.3, 0, 3.62, 3.77, 0.16, 1, 0, 0, 128);
  for (const [radius, height, wire] of [
    [1.49, 0, 0.009],
    [2.65, 0, 0.012],
    [2.72, 0, 0.016],
    [3.17, 0, 0.012],
    [3.23, 0, 0.024],
    [3.39, -0.011, 0.036],
    [3.46, -0.156, 0.027],
    [3.58, -0.23, 0.019],
  ]) {
    trim.add(
      new T.TorusGeometry(radius, wire, 6, 128),
      brass,
      0,
      height,
      0,
      Math.PI * 0.5,
    );
  }
  for (let i = 0; i < 96; i++) {
    const a = (i * tau) / 96;
    const s = Math.sin(a),
      c = Math.cos(a);
    trim.box(
      i % 4 ? bronze : brass,
      2.945 * s,
      0.006,
      2.945 * c,
      0.021,
      0.014,
      i % 4 ? 0.18 : 0.38,
      0,
      a,
    );
    if (i % 4 === 0) {
      trim.add(
        new T.OctahedronGeometry(1).scale(0.126, 0.04, 0.16),
        brass,
        2.945 * s,
        0.02,
        2.945 * c,
        0,
        a,
      );
      trim.add(
        new T.OctahedronGeometry(1).scale(0.068, 0.039, 0.096),
        0x571517,
        2.945 * s,
        0.041,
        2.945 * c,
        0,
        a,
      );
    }
    trim.box(
      bronze,
      3.434 * s,
      -0.09,
      3.434 * c,
      0.045,
      0.099,
      0.063,
      0,
      a,
      Math.PI * 0.25,
    );
  }
  trim.mesh(
    plinth,
    new T.MeshStandardMaterial({
      vertexColors: true,
      metalness: 0.75,
      roughness: 0.43,
    }),
  );
  // Votive stands beyond the landing circle, arranged on two receding arcs.
  const wax = new Forge(),
    stands = new Forge();
  const fires: T.Vector3[] = [];
  for (const sign of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const x = sign * (2.15 + i * 0.54),
        z = -2.87 + i * 0.52,
        h = [0.27, 0.64, 0.41, 0.19][i];
      stands.plate(bronze, x, h / 2 - 0.61, z, 0.053, 0.155, h + 1.2);
      stands.plate(brass, x, h - 0.115, z, 0.31, 0.09, 0.19);
      stands.plate(bronze, x, h, z, 0.33, 0.32, 0.052);
      for (let j = 0; j < 6; j++) {
        const dx = x + (j ? 0.207 : 0) * Math.cos(1.257 * j),
          dz = z + (j ? 0.207 : 0) * Math.sin(1.257 * j);
        const size = j ? 0.101 + ((i * 5 + j * 3) % 7) * 0.026 : 0.344;
        wax.plate(0xd49654, dx, h + size / 2, dz, 0.029, 0.035, size);
        wax.plate(0xffaa44, dx, h + size, dz, 0.035, 0.031, 0.024);
        fires.push(new T.Vector3(dx, h + size + 0.066, dz));
      }
    }
  stands.mesh(
    scene,
    new T.MeshStandardMaterial({
      vertexColors: true,
      metalness: 0.8,
      roughness: 0.32,
    }),
  );
  wax.mesh(
    scene,
    new T.MeshStandardMaterial({
      vertexColors: true,
      emissive: 0x551b04,
      roughness: 0.53,
    }),
  );
  const tongues = new T.InstancedMesh(
    new T.SphereGeometry(1, 7, 5),
    new T.MeshBasicMaterial({ color: 0xfff1ab, toneMapped: false }),
    fires.length,
  );
  const halos = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      map,
      color: 0xff7b18,
      opacity: 0.61,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
    fires.length,
  );
  const m = new T.Matrix4(),
    twist = new T.Matrix4();
  fires.forEach((v, i) =>
    halos.setMatrixAt(i, m.makeScale(0.53, 0.61, 1).setPosition(v)),
  );
  scene.add(tongues, halos);
  const gleam = glow(scene, map, 0xffbb67, 1);
  gleam.position.set(0, 0.06, 0.12);
  return {
    render(
      renderer: T.WebGLRenderer,
      camera: T.PerspectiveCamera,
      t: number,
      impact: number,
      tint: T.Color,
      solo: boolean,
    ) {
      fires.forEach((v, i) => {
        const u = Math.sin(i * 31 + t * 6) + 0.63 * Math.cos(17 * t + i * 2);
        tongues.setMatrixAt(
          i,
          m
            .makeScale(0.017, 0.056 + 0.01 * u, 0.017)
            .setPosition(v)
            .multiply(twist.makeRotationZ(0.094 * u)),
        );
      });
      tongues.instanceMatrix.needsUpdate = true;
      gleam.visible = impact >= 0 && impact < 0.74;
      gleam.material.color.copy(tint);
      const pulse = smooth(impact / 0.74);
      gleam.scale.set(2 + pulse * 10, 0.42 * (1 - pulse), 1);
      gleam.material.opacity = 1 - pulse;
      active.value = solo ? 1 : 0;
      if (reflection && solo) {
        camera.updateMatrixWorld();
        reflection.render(renderer, camera);
      } else {
        renderer.render(scene, camera);
      }
    },
    dispose() {
      reflection?.dispose();
    },
  };
}
