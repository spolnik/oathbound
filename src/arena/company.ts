import { knightCache } from "./knightCache";
import { posture } from "./posture";
export { posture };
import { clone as copySkeleton } from "three/addons/utils/SkeletonUtils.js";
import { fitPaint, paintLoader, preparePaint } from "./knightPaint";
import { readBoardDetail } from "./boardDetail";
import { prepareWearables } from "./wearables";
import { breathe, drakeRig } from "./drake";
import { animateFoci } from "./elementalFocus";
import { burnish } from "./metal";
import * as T from "three";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { glow, haze } from "./effects";
import {
  roles,
  drake,
  isSovereign,
  hasFocus,
  mages,
  wyvern,
  realmUnit,
  proportions,
  names,
  specialArt,
  specialAtlas,
  specialFull,
  flamus,
  malrec,
} from "../game";

const templates = knightCache<T.Group, T.Texture>(
  typeof matchMedia !== "undefined" && matchMedia("(max-width: 760px)").matches
    ? 4
    : 6,
);
export const retainKnights = templates.retain;
const externalPaint = new WeakSet<T.Group>();
const loading = new Map<number, Promise<void>>();
function sheet(id: number, path: string) {
  return templates.sheet(id, path, () =>
    new T.TextureLoader().loadAsync(path).then((texture) => {
      texture.flipY = false;
      texture.colorSpace = T.SRGBColorSpace;
      texture.anisotropy = 4;
      return texture;
    }),
  );
}

// One template per recruit. Clones have their own transforms but share immutable
// geometry and materials, including when a ten-pull contains duplicates.
async function load(id: number) {
  const unit = realmUnit(id);
  const mage = mages.includes(id);
  const portraitRig = !!unit;
  const [gltf, texture, portrait] = await Promise.all([
    new GLTFLoader()
      .setMeshoptDecoder(MeshoptDecoder)
      .register(paintLoader)
      .loadAsync("/knights/" + id + ".glb"),
    sheet(
      id,
      isSovereign(id)
        ? "/sovereigns.webp"
        : mage
          ? "/mages.webp"
          : id === wyvern
            ? "/wyvern.webp"
            : unit
              ? "/realms/company-" + unit.full[0] + ".webp"
              : specialArt(id)
                ? specialFull
                : id === 16
                  ? "/ashwing-gallery.png"
                  : "/company-" + Math.floor(id / 4) + ".webp",
    ),
    drake(id) || unit
      ? undefined
      : sheet(
          id,
          isSovereign(id)
            ? "/sovereigns.webp"
            : mage
              ? "/faces.webp"
              : specialArt(id)
                ? specialAtlas
                : "/knights.webp",
        ),
  ]);
  const { scene, animations } = gltf;
  if (
    gltf.parser.json.images?.some(
      (image: { extras?: { bc7?: string } }) => image.extras?.bc7,
    )
  )
    externalPaint.add(scene);
  await readBoardDetail(gltf);
  scene.traverse((node) => {
    if (node.userData.rigJoint) node.name = node.userData.rigJoint;
    if (!(node instanceof T.Mesh)) return;
    node.castShadow = true;
    const m: T.MeshStandardMaterial = node.material;
    if (["Plate", "Cloth", "Portrait"].includes(m.name)) {
      m.map = texture;
      m.emissiveMap = texture;
      m.emissive.setScalar(m.name === "Portrait" ? 0.44 : 0.31);
      m.color.setScalar(m.name === "Plate" ? 1.08 : 0.88);
    }
    if (
      portrait &&
      (m.name === "Visage" || m.name === "Hair" || m.name === "Mantling")
    ) {
      m.map = portrait;
      m.emissiveMap = portrait;
      m.emissive.setScalar(
        m.name === "Visage" ? (id < 12 ? 0.85 : 0.64) : 0.44,
      );
      m.color.setScalar(m.name === "Visage" ? 0.59 : 0.75);
      m.roughness = 0.9;
    }
    if (
      m.map &&
      /^(Tresses|Pelt|Gorget|Honed|Spaulder|Cuirass|Harness)/.test(m.name)
    ) {
      m.map.anisotropy = 4;
      m.emissiveMap = m.map;
      if (/^(Tresses|Pelt)/.test(m.name)) {
        // Hair cards use cutout coverage. Keep the depth buffer active
        // through a full turn, including mirrored parties and shadows.
        m.transparent = false;
        m.depthWrite = true;
        m.alphaTest = 0.41;
        m.alphaToCoverage = true;
        m.side = T.DoubleSide;
        m.roughness = 0.86;
        m.metalness = 0;
        m.emissive.setScalar(0.21);
      } else {
        const leather =
          /^(Harness|Cuirass)/.test(m.name) && [4, 12, 13].includes(id);
        m.roughness = leather ? 0.75 : 0.41;
        m.metalness = leather ? 0 : 0.48;
        m.emissive.setScalar(0.23);
        m.bumpMap = m.map;
        m.bumpScale = 0.00052;
        if ((id <= malrec || portraitRig) && id !== 15 && !leather) {
          m.metalness = 0.58;
          m.roughness = 0.45;
          m.emissive.setScalar(0.11);
          m.bumpScale = 0.00077;
        }
      }
    }
    if (id === 55 && m.name.startsWith("Tresses")) {
      m.color.setScalar(0.64);
      m.emissive.setScalar(0.42);
      m.roughness = 0.96;
    }
    if (m.map && m.name.startsWith("Iris")) {
      m.map.anisotropy = 4;
      m.roughness = 0.67;
      m.metalness = 0;
      m.emissiveMap = m.map;
      // Only Flamus and Malrec have luminous irises. Other eyes take
      // their highlights from the room and their corneal texture.
      m.emissive.setScalar(id === flamus || id === malrec ? 0.88 : 0);
      m.color.setScalar(0.61);
      if (id < flamus || portraitRig) {
        // The studio reference includes the corneal glint. Avoid reflecting
        // a second, broader highlight across the dark adapted pupil.
        m.roughness = 1;
        m.color.setScalar(0.27);
        m.emissive.setScalar(0.73);
      }
    }
    if (m.name.startsWith("Complexion")) {
      if (!m.map) throw new Error("Missing face material for " + names[id]);
      m.map.anisotropy = 4;
      m.emissiveMap = m.map;
      const sculpted = id <= malrec || portraitRig;
      m.emissive.setScalar(sculpted ? 0.57 : 0.61);
      m.color.setScalar(sculpted ? 0.63 : 0.69);
      m.roughness = sculpted ? 0.76 : 0.9;
    }
    if (m.map && m.name.startsWith("Drake")) {
      m.map.anisotropy = 4;
      m.bumpMap = m.map;
      m.bumpScale = m.name === "DrakeFace" ? 0.0025 : 0.001;
      m.emissiveMap = m.map;
      if (m.name === "DrakeEmbers") {
        m.emissive.setScalar(1);
        m.emissiveIntensity = id === wyvern ? 1.65 : 3.2;
      } else m.emissive.setScalar(0.16);
    }
    if (m.name.startsWith("Wyrm")) {
      const sail = m.name === "WyrmWing";
      if (!sail || !m.map) m.map = texture;
      m.map.anisotropy = 4;
      m.emissiveMap = m.map;
      m.emissive.setScalar(sail ? 0.47 : 0.175);
      m.color.setScalar(m.name === "WyrmHorn" ? 0.48 : sail ? 0.91 : 0.71);
      m.bumpMap = m.map;
      m.bumpScale = sail ? 0.0015 : 0.0024;
    }
    if (
      (id <= malrec || portraitRig) &&
      m.map &&
      m.name.startsWith("Brocade")
    ) {
      m.map.anisotropy = 4;
      m.roughness = 0.87;
      m.metalness = 0;
      m.bumpMap = m.map;
      m.bumpScale = 0.00038;
    }
    if (mage || isSovereign(id)) {
      if (m.name === "Visage" && m.map) {
        m.bumpMap = m.map;
        m.bumpScale = 0.00094;
        m.roughness = 0.52;
        m.metalness = 0.41;
        m.emissive.setScalar(0.35);
        m.color.setScalar(0.83);
      }
      if (
        m.map &&
        /^(Plate|Cuirass|Harness|Gorget|Spaulder|Brocade)/.test(m.name)
      ) {
        const silk = m.name.startsWith("Brocade");
        m.map.anisotropy = 4;
        m.roughness = silk ? 0.87 : 0.47;
        m.metalness = silk ? 0 : 0.55;
        m.bumpMap = m.map;
        m.bumpScale = silk ? 0.00048 : 0.00094;
        m.emissive.setScalar(silk ? 0 : 0.14);
        if (id === 67 && !silk) m.color.setRGB(0.63, 0.54, 0.51);
      }
      if (m.name.startsWith("Sight")) {
        m.toneMapped = false;
        m.emissiveIntensity = 1.36;
        m.color.setScalar(0.035);
      }
    }
    if (id === 15 && m.map) {
      m.bumpMap = m.map;
      m.bumpScale = 0.0016;
      if (/^(Spaulder|Honed|Gorget|Harness|Cuirass)/.test(m.name)) {
        m.color.setRGB(0.39, 0.36, 0.38);
        m.emissive.setScalar(0.035);
        m.roughness = 0.61;
        m.metalness = 0.74;
        m.bumpScale = 0.00094;
      }
      if (m.name.startsWith("Brocade")) {
        m.color.setRGB(0.29, 0.22, 0.21);
        m.roughness = 0.93;
      }
      if (m.name === "Mantling") {
        m.color.setScalar(0.52);
        m.emissive.setScalar(0.28);
      }
    }
    if (m.name === "Ember" || m.name === "Witchfire") {
      m.emissive.setHex(m.name === "Ember" ? 0xff5008 : 0x72ff24);
      m.emissiveIntensity = 1.65;
    }
    if (m.name === "Cinder") {
      m.emissive.setHex(0xf33108);
      m.emissiveIntensity = 1.28;
    }
    if (m.name === "Sun") {
      m.emissive.setHex(0xffbb39);
      m.emissiveIntensity = 2;
    }
    burnish(m);
  });
  for (const name of [
    "Root",
    "Hips",
    "Spine",
    "Head",
    "Mantle",
    "GripL",
    "GripR",
    "ArmL",
    "ArmR",
    "ElbowL",
    "ElbowR",
    "ThighL",
    "ThighR",
    "KneeL",
    "KneeR",
  ]) {
    if (!scene.getObjectByName(name)) throw new Error("Missing joint: " + name);
  }
  scene.animations = animations;
  templates.set(id, scene);
}

export async function prepareKnights(
  ids: number[],
  gear: import("../game").Gear[] = [],
  compressed: boolean | Promise<boolean> = false,
) {
  const release = retainKnights(ids);
  const tasks = [...new Set(ids)].map(async (id) => {
    if (id >= names.length) return;
    if (!templates.get(id)) {
      if (!loading.has(id)) {
        loading.set(
          id,
          load(id)
            .catch((e) => {
              if (drake(id)) throw e;
              console.warn("Using the lightweight knight for", id, e);
            })
            .finally(() => loading.delete(id)),
        );
      }
      await loading.get(id);
    }
    const template = templates.get(id);
    if (template && externalPaint.has(template))
      await preparePaint(template, await compressed);
  });
  // Wait for every load to settle before dropping the reservation. A failed
  // drake or paint request can finish before another GLB in the same batch.
  try {
    await Promise.all([prepareWearables(gear), ...tasks]);
    return ids.every((id) => id >= names.length || !!templates.get(id));
  } finally {
    void Promise.allSettled(tasks).then(release);
  }
}

// The combat clock supplies motion weights and phase. No wall-clock drift
// when pausing, scrubbing a replay or switching to 4x.
export function mantleMotion(root: T.Object3D, clips: T.AnimationClip[]) {
  const mixer = new T.AnimationMixer(root);
  const actions = ["MantleRest", "MantleRun", "MantleStrike"].map((name) => {
    const clip = T.AnimationClip.findByName(clips, name);
    return clip ? mixer.clipAction(clip).play() : undefined;
  });
  const [idle, run, strike] = actions;
  if (!idle || !run || !strike) return;
  return (t: number, move: number, swing: number, down: number) => {
    const live = 1 - down,
      hit = Math.min(1, Math.abs(swing)),
      stride = Math.min(1, Math.abs(move));
    idle.setEffectiveWeight((1 - stride) * (1 - hit) * live);
    run.setEffectiveWeight(stride * (1 - hit) * live);
    strike.setEffectiveWeight(hit * live);
    idle.time = ((t * 0.42) % 1) * idle.getClip().duration;
    run.time = ((t * 2.7) % 1) * run.getClip().duration;
    strike.time = hit * 0.69 * strike.getClip().duration;
    mixer.update(0);
  };
}
export function shieldMotion(root: T.Object3D, clips: T.AnimationClip[]) {
  return {
    marchClip: posture(root, clips, "ShieldMarch"),
    strikeClip: posture(root, clips, "ShieldStrike"),
    guardClip: posture(root, clips, "ShieldGuard"),
    braceClip: posture(root, clips, "ShieldBrace"),
    recoverClip: posture(root, clips, "ShieldRecover"),
  };
}

export function rangerMotion(root: T.Object3D, clips: T.AnimationClip[]) {
  return {
    marchClip: posture(root, clips, "RangerMarch"),
    guardClip: posture(root, clips, "RangerGuard"),
    drawClip: posture(root, clips, "RangerDraw"),
    releaseClip: posture(root, clips, "RangerRelease"),
  };
}

export function axeMotion(root: T.Object3D, clips: T.AnimationClip[]) {
  return {
    marchClip: posture(root, clips, "AxeMarch"),
    guardClip: posture(root, clips, "AxeGuard"),
    chopClip: posture(root, clips, "AxeChop"),
    cleaveClip: posture(root, clips, "GreatCleave"),
    recoverClip: posture(root, clips, "AxeRecover"),
  };
}

// Height of each realm crystal in art/weapons.py, in portrait units.
const staffCrowns: Partial<Record<number, number>> = {
  21: 83,
  26: 94,
  32: 89,
  36: 99,
  41: 118,
  46: 113,
  49: 81,
  53: 87,
  57: 96,
};

// GripL local jewel centres, matching staff() in art/knights.py.
export function staffJewel(id: number): [number, number, number] {
  const crown = staffCrowns[id];
  if (crown !== undefined) {
    const grip = realmUnit(id)?.stance === "seraph" ? 334 : 329;
    return [0, (grip - crown) * 0.00265 * proportions(id).body, 0];
  }
  switch (id) {
    case 6:
      return [0, 0.61215, 0.00795];
    case 11:
      return [0, 0.61215, 0.02385];
    case 18:
      return [0, 0.5989, 0];
    default:
      return [0, 0.4134, 0.08745];
  }
}

export function clericMotion(root: T.Object3D, clips: T.AnimationClip[]) {
  return {
    marchClip: posture(root, clips, "ClericMarch"),
    guardClip: posture(root, clips, "ClericGuard"),
    boltClip: posture(root, clips, "ClericBolt"),
    blessingClip: posture(root, clips, "ClericBlessing"),
    chorusClip: posture(root, clips, "ClericChorus"),
  };
}

export function mageMotion(root: T.Object3D, clips: T.AnimationClip[]) {
  const casts = {
    bolt: posture(root, clips, "MageBolt"),
    pierce: posture(root, clips, "MagePierce"),
    wave: posture(root, clips, "MageWave"),
    seal: posture(root, clips, "MageSeal"),
  };
  return {
    marchClip: posture(root, clips, "MageMarch"),
    guardClip: posture(root, clips, "MageGuard"),
    mageClip: Object.values(casts).every(Boolean)
      ? (kind: keyof typeof casts, phase: number) => casts[kind]!(phase, 1)
      : undefined,
  };
}

export function maulMotion(root: T.Object3D, clips: T.AnimationClip[]) {
  const strikes = ["Sledge", "Anvil", "Suns", "Shatter"].map((kind) =>
    posture(root, clips, "Maul" + kind),
  );
  return {
    marchClip: posture(root, clips, "MaulMarch"),
    guardClip: posture(root, clips, "MaulGuard"),
    maulClip: strikes.every(Boolean)
      ? (index: number, phase: number) => strikes[index]!(phase, 1)
      : undefined,
  };
}

function combatMotion(
  root: T.Object3D,
  clips: T.AnimationClip[],
  role: string,
  id: number,
): Partial<
  ReturnType<typeof shieldMotion> &
    ReturnType<typeof rangerMotion> &
    ReturnType<typeof axeMotion> &
    ReturnType<typeof maulMotion> &
    ReturnType<typeof mageMotion> &
    ReturnType<typeof clericMotion>
> {
  if (id === 67) return maulMotion(root, clips);
  if (role === "Mage") return mageMotion(root, clips);
  if (role === "Cleric") return clericMotion(root, clips);
  if (role === "Reaver") return axeMotion(root, clips);
  return role === "Ranger"
    ? rangerMotion(root, clips)
    : shieldMotion(root, clips);
}

// SkeletonUtils clones one skeleton per mesh. Consolidate only skins that
// share the exact bind data and cloned bones inside this one combatant.
export function cloneCompanyModel(template: T.Object3D) {
  if (!template.animations.length) return template.clone();
  const model = copySkeleton(template);
  const frames = new Map<T.Matrix4[], T.Skeleton>();
  model.traverse((part) => {
    if (!(part instanceof T.SkinnedMesh)) return;
    const { bones, boneInverses } = part.skeleton;
    const frame = frames.get(boneInverses);
    if (
      frame &&
      frame.bones.length === bones.length &&
      bones.every((b, i) => frame.bones[i] === b)
    )
      part.skeleton = frame;
    else frames.set(boneInverses, part.skeleton);
  });
  return model;
}

export function recruit(parent: T.Object3D, id: number, compressed = false) {
  const template = templates.get(id);
  if (!template) return;
  const model = cloneCompanyModel(template);
  if (externalPaint.has(template)) fitPaint(model, compressed);
  const root = model.getObjectByName("Root")!;
  const bone = (name: string) => root.getObjectByName(name)!;
  parent.add(root);
  const arms = ["R", "L"].map((s) => ({
    arm: bone("Arm" + s),
    elbow: bone("Elbow" + s),
    hand: bone("Grip" + s),
  }));
  const legs = ["R", "L"].map((s) => ({
    thigh: bone("Thigh" + s),
    knee: bone("Knee" + s),
  }));
  const focus = hasFocus(id) ? animateFoci(id, arms) : undefined;
  if (id === flamus || id === malrec) {
    const map = haze();
    const flame = id === flamus;
    if (!flame) {
      const spell = glow(arms[0].hand, map, 0x85ff39, 0.41);
      spell.position.set(0, 0.109, 0.032);
      spell.material.opacity = 0.88;
    }
    for (const [x, y, z] of flame
      ? [
          [0.04, 0.28, 0.04],
          [-0.064, 0.57, -0.06],
          [0.04, -0.28, 0.04],
          [-0.064, -0.57, -0.06],
        ]
      : [staffJewel(id)]) {
      const halo = glow(
        arms[1].hand,
        map,
        flame ? 0xff580e : 0x89ff2d,
        flame ? 0.39 : 0.57,
      );
      if (!flame) halo.name = "StaffGlow";
      halo.position.set(x, y, z);
      halo.material.opacity = 0.8;
    }
  }
  if (id === 11 || id === 6) {
    const halo = glow(
      arms[1].hand,
      haze(),
      id === 11 ? 0xffbe53 : 0x42dacc,
      0.31,
    );
    halo.name = "StaffGlow";
    halo.position.set(...staffJewel(id));
    halo.material.opacity = id === 11 ? 0.94 : 0.43;
  }
  const hips = bone("Hips"),
    body = bone("Spine");
  return {
    root,
    body,
    hips,
    arms,
    legs,
    role: roles[id],
    head: bone("Head"),
    cape: bone("Mantle"),
    ...(template.animations.length && !drake(id)
      ? {
          cloth: mantleMotion(root, template.animations),
          ...combatMotion(root, template.animations, roles[id], id),
        }
      : {}),
    ...(focus ? { focus } : {}),
    ...(drake(id) ? { drake: drakeRig(root, template.animations) } : {}),
    rest: { id, hip: hips.position.y, spine: body.position.y },
  };
}

type Rig = NonNullable<ReturnType<typeof recruit>>;

export const twoHandedAxe = (id: number) => [10, 15, 38, 54].includes(id);

export function animateRecruit(
  k: Rig,
  t: number,
  move: number,
  swing: number,
  recoil: number,
  down: number,
  stridePhase?: number,
) {
  // Settle all secondary motion once the body reaches the stones.
  if (down === 1) t = 0;
  k.focus?.(t, swing, down);
  k.cloth?.(t, move, swing, down);
  const { id, hip, spine } = k.rest;
  // Stagger the idle breath and glance even among units of the same role.
  const beat =
    id === wyvern ? 3.05 : id === 16 ? 2.35 : 1.82 + ((id * 17) % 61) * 0.016;
  const breath = Math.sin(t * beat);
  if (drake(id)) {
    const venom = id === wyvern;
    k.hips.position.y = hip - down * 0.39;
    for (const { thigh, knee } of k.legs) {
      thigh.quaternion.identity();
      knee.quaternion.identity();
    }
    k.body.rotation.set(
      0.025 * breath + down * 0.62 - 0.22 * recoil + 0.13 * swing,
      0,
      0,
    );
    k.head.rotation.set(
      (venom ? 0.235 : 0.061) - 0.04 * breath + (venom ? 0.08 : 0.14) * swing,
      0.16 + 0.065 * Math.sin(t * 1.6) - 0.16 * swing,
      0,
    );
    k.cape.rotation.y = 0;
    k.arms[1].hand.rotation.set(
      (venom ? 0.234 : 0.05) + 0.019 * breath + 0.21 * swing,
      0,
      0,
    );
    k.arms.forEach(({ arm, elbow }, i) => {
      arm.rotation.set(
        0,
        0,
        (i ? 1 : -1) * (0.037 * breath - 0.075 * swing - 0.6 * down),
      );
      elbow.rotation.set(
        0,
        (i ? 1 : -1) * (0.045 * Math.sin(t * beat - 0.8) - 0.085 * swing),
        0,
      );
    });
    if (k.drake) breathe(k.drake, t, swing, down, venom);
    return;
  }
  // Full-body attacks replace the generic swing after the cape reacts.
  if (
    k.maulClip ||
    k.mageClip ||
    k.chopClip ||
    k.boltClip ||
    (id === 5 && k.strikeClip)
  )
    swing = 0;
  const fall = (down * Math.PI) / 2;
  const buckle = Math.sin(Math.PI * down);
  k.hips.position.y =
    hip - move * 0.074 - (hip - 0.205) * down - buckle * 0.084;
  k.hips.rotation.set(-fall, 0, down * (id % 2 ? 0.18 : -0.19));
  k.body.position.y = spine + breath * 0.004;
  const axe = twoHandedAxe(id);
  const stance = axe ? 0 : id === 7 ? -0.09 : 0.12;
  k.body.rotation.set(
    move * 0.18 - recoil * 0.31 + 0.007 * breath,
    stance * (1 - down) + swing * 0.54,
    0,
  );
  k.head.rotation.set(
    ([1, 3, 4, 6, 8, 9, 10].includes(id) ? -0.105 : -0.018) + recoil * 0.35,
    -stance * 0.65 -
      0.28 * swing +
      0.055 * Math.sin(t * (beat * 0.62)) +
      down * (id % 2 ? -0.42 : 0.45),
    0,
  );
  k.cape.rotation.x = 0.015 + 0.028 * Math.sin(t * 2.5) + move * 0.43;
  k.legs.forEach(({ thigh, knee }, i) => {
    const gait = move * Math.sin(t * 21) * (i ? 1 : -1);
    thigh.rotation.set(
      gait * 0.64 -
        buckle * 0.72 -
        down * (i ? 0.23 : 0.04) +
        (i ? 0.045 : -0.045),
      i ? 0.18 : -0.09,
      down * (i ? 0.26 : -0.12),
    );
    // Reset all axes. A sampled quaternion can leave a residual twist on
    // the knee after a seek, even when the keyed bend is only around X.
    knee.rotation.set(
      Math.max(0, -gait) * 0.68 + buckle * 1.26 + down * (i ? 0.54 : 0.18),
      0,
      0,
    );
  });
  k.arms.forEach(({ arm, elbow, hand }, i) => {
    const s = i ? 1 : -1;
    arm.rotation.set(-0.035 * move, 0, s * (recoil * 0.45 + move * 0.12));
    elbow.rotation.set(0, 0, 0);
    hand.rotation.set(0, 0, 0);
    if (down > 0) {
      arm.rotation.z += s * down * (i ? 0.72 : 1.04);
      arm.rotation.x -= down * 0.05;
      elbow.rotation.x = -down * (i ? 0.31 : 0.16);
      hand.rotation.y = down * s * 0.65;
    } else if (id === 67) {
      if (i) hand.rotation.x = 1.28 * swing;
      else arm.rotation.x = -0.24 * swing;
    } else if (axe) {
      // The blade starts near the floor. Lift the shoulders together
      // and roll the haft forward, keeping both wrists on its axis.
      arm.rotation.set(-1.32 * swing, 0, 0);
      elbow.rotation.x = 0.45 * swing;
      hand.rotation.x = -0.57 * swing;
    } else if (k.role === "Ranger") {
      arm.rotation.x = -(i ? 0.92 : 1.04) * swing;
      arm.rotation.y = (i ? -0.46 : 0.9) * swing;
      elbow.rotation.x = i ? 0 : -0.92 * swing;
      hand.rotation.x = -arm.rotation.x - elbow.rotation.x;
    } else if (k.role === "Cleric" || k.role === "Mage") {
      if (i) {
        arm.rotation.x = -0.76 * swing;
        hand.rotation.x = 0.93 * swing;
      } else if (k.role === "Mage") {
        // The elbow and supinated palm are already posed in Blender.
        arm.rotation.x = -0.42 * swing;
        elbow.rotation.x = -0.084 * breath + 0.23 * swing;
        hand.rotation.x = -elbow.rotation.x + 0.34 * swing;
        hand.rotation.y = -0.33;
      }
    } else if (id === 5 ? i === 0 : i === 1) {
      arm.rotation.x = -0.23 * swing;
      hand.rotation.x = 0.23 * swing;
    } else {
      arm.rotation.x = -1.24 * swing;
      elbow.rotation.x = -0.38 * swing;
      hand.rotation.x = -0.66 * swing;
    }
  });
  k.marchClip?.(
    stridePhase ?? ((t * 21) / (2 * Math.PI) + 0.75) % 1,
    move * (1 - down) * (1 - Math.abs(swing)),
  );
  if (axe) {
    const upper = k.arms[0].hand;
    const lower = k.arms[1].hand;
    const gap = 53 * 0.00265 * proportions(id).body;
    const turn = down > 0 ? 0 : upper.rotation.x;
    lower.position.y = upper.position.y - gap * Math.cos(turn);
    lower.position.z = upper.position.z - gap * Math.sin(turn);
  }
}

// Preserve the scale relief and warm mouth of the red rig. Only this instance
// gets obsidian plates, blue-black wing membranes and pale horn tips.
export function obsidian(root: T.Object3D) {
  const variants = new Map<T.MeshStandardMaterial, T.MeshStandardMaterial>();
  root.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    const original = o.material as T.MeshStandardMaterial;
    if (!/^(Wyrm|DrakeRuby|DrakeScute|DrakeFace)/.test(original.name)) return;
    let material = variants.get(original);
    if (!material) {
      material = original.clone();
      variants.set(original, material);
      material.userData.obsidian = true;
      const horn = material.name === "WyrmHorn";
      const wing = material.name === "WyrmWing";
      material.color.set(horn ? 0xb8b3ab : wing ? 0x504460 : 0x3c4861);
      material.emissiveMap = null;
      material.emissive.set(wing ? 0x150b1e : 0x050812);
      material.metalness = horn ? 0.2 : 0.48;
      material.roughness = wing ? 0.57 : 0.36;
      material.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <map_fragment>",
          `
       #ifdef USE_MAP
         vec3 scales=texture2D(map,vMapUv).rgb;
         float relief=dot(scales,vec3(.69,.24,.07));
         diffuseColor.rgb*=.16+1.9*relief;
       #endif
     `,
        );
      };
    }
    o.material = material;
  });
}
