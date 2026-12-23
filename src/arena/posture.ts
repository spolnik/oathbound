import * as T from "three";

// Sample authored rotation offsets against the combat phase. Position, grips
// and planted feet stay under the tactical movement and IK solvers.
export function posture(
  root: T.Object3D,
  clips: T.AnimationClip[],
  name: string,
) {
  const clip = T.AnimationClip.findByName(clips, name);
  if (!clip) return;
  const tracks = clip.tracks.flatMap((track) => {
    if (!(track instanceof T.QuaternionKeyframeTrack)) return [];
    const node = root.getObjectByName(track.name.split(".")[0]);
    if (!node) return [];
    return [
      {
        node,
        sample: new T.QuaternionLinearInterpolant(track.times, track.values, 4),
      },
    ];
  });
  const q = new T.Quaternion(),
    delta = new T.Quaternion();
  return (phase: number, weight: number) => {
    if (weight <= 0) return;
    for (const { node, sample } of tracks) {
      q.fromArray(sample.evaluate(phase * clip.duration));
      node.quaternion.multiply(delta.identity().slerp(q, Math.min(1, weight)));
    }
  };
}
