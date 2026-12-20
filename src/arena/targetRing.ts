import * as T from "three";

// Draw once per arena. The translucent ground decal follows the rig so a
// moving target stays identifiable even when HUD labels have to separate.
export function targetRing(scene: T.Scene) {
  const tile = document.createElement("canvas");
  tile.width = tile.height = 384;
  const g = tile.getContext("2d")!;
  g.translate(192, 192);
  const halo = g.createRadialGradient(0, 0, 66, 0, 0, 190);
  halo.addColorStop(0, "#ff300000");
  halo.addColorStop(0.52, "#ff2700bb");
  halo.addColorStop(1, "#ff300000");
  g.fillStyle = halo;
  g.fillRect(-192, -192, 384, 384);
  function arc(
    r: number,
    w: number,
    color: string,
    from = 0,
    to = Math.PI * 2,
  ) {
    g.beginPath();
    g.arc(0, 0, r, from, to);
    g.strokeStyle = color;
    g.lineWidth = w;
    g.stroke();
  }
  arc(122, 26, "#410b0b");
  arc(122, 18, "#ff3b18");
  arc(116, 5, "#fff4c4");
  for (let i = 0; i < 4; i++) {
    arc(145, 6, "#ffdc76", 0.26, Math.PI / 2 - 0.26);
    g.beginPath();
    g.moveTo(92, 0);
    g.lineTo(170, -28);
    g.lineTo(157, 0);
    g.lineTo(170, 28);
    g.closePath();
    g.lineJoin = "round";
    g.lineWidth = 13;
    g.strokeStyle = "#511609";
    g.stroke();
    g.lineWidth = 6;
    g.strokeStyle = "#fff3a7";
    g.stroke();
    g.fillStyle = "#ff4725";
    g.fill();
    g.rotate(Math.PI / 2);
  }
  const map = new T.CanvasTexture(tile);
  map.colorSpace = T.SRGBColorSpace;
  const mark = new T.Mesh(
    new T.PlaneGeometry(2.45, 2.45),
    new T.MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    }),
  );
  mark.rotation.x = -Math.PI / 2;
  mark.renderOrder = 3;
  mark.visible = false;
  scene.add(mark);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  return (rig: T.Object3D | undefined, dragon: boolean, time: number) => {
    mark.visible = !!rig?.visible;
    if (!rig) return;
    mark.position.copy(rig.position).setY(0.065);
    const scale = dragon ? 2 : Math.min(1.38, Math.max(1, rig.scale.y));
    mark.scale.setScalar(
      scale * (reduced ? 1 : 1 + 0.045 * Math.sin(time * 4)),
    );
    mark.rotation.z = reduced ? 0 : time * 0.55;
  };
}
