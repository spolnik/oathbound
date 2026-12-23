// Coordinates are in CSS pixels. Reuse these boxes across frames so the
// animation loop never needs to measure layout after moving the bars.
export function overheadBox() {
  return { x: 0, top: 0, half: 0, bottom: 0 };
}
export type OverheadBox = ReturnType<typeof overheadBox>;

// Search the free gaps at this anchor. Jumping straight above the last
// collision can otherwise move a bar back into an earlier one.
export function placeOverhead(
  box: OverheadBox,
  taken: OverheadBox[],
  fieldWidth: number,
  fieldHeight: number,
  x: number,
  top: number,
  width: number,
  height: number,
  allowSide = false,
  hold = false,
) {
  const edge = 4;
  const gap = 4;
  const half = width / 2;
  const center = Math.max(
    half + edge,
    Math.min(fieldWidth - half - edge, Math.round(x)),
  );
  const preferred = Math.max(
    edge,
    Math.min(fieldHeight - height - edge, Math.round(top)),
  );
  // Keep the same slot through small changes of pose. Allow two pixels
  // of the original gutter to absorb breathing and camera shake.
  if (
    hold &&
    box.half === half &&
    box.bottom - box.top === height &&
    box.x - half >= edge &&
    box.x + half <= fieldWidth - edge &&
    box.bottom <= fieldHeight - edge &&
    Math.abs(box.x - center) < width &&
    Math.abs(box.top - preferred) < height * 3 &&
    taken.every(
      (other) =>
        Math.abs(box.x - other.x) >= half + other.half + 2 ||
        box.bottom + 2 <= other.top ||
        other.bottom + 2 <= box.top,
    )
  ) {
    taken.push(box);
    return;
  }
  const lastX = box.x,
    lastY = box.top;
  let best = Infinity;
  function tryGap(cx: number, y: number) {
    if (
      y < edge ||
      y + height > fieldHeight - edge ||
      cx - half < edge ||
      cx + half > fieldWidth - edge
    )
      return;
    let cost = Math.abs(y - preferred) + Math.abs(cx - center) * 1.25;
    // When a stack grows, prefer sliding the label on its current side.
    if (hold)
      cost += Math.min(24, (Math.abs(cx - lastX) + Math.abs(y - lastY)) * 0.5);
    if (cost >= best) return;
    for (const other of taken) {
      if (Math.abs(cx - other.x) >= half + other.half + gap) continue;
      const overlap =
        Math.min(y + height, other.bottom + gap) - Math.max(y, other.top - gap);
      if (overlap > 0) cost += 1000 + overlap * 10;
      if (cost >= best) return;
    }
    best = cost;
    box.x = cx;
    box.top = y;
  }
  box.x = center;
  box.top = preferred;
  box.half = half;
  tryGap(center, preferred);
  for (const other of taken) {
    if (best === 0) break;
    if (Math.abs(center - other.x) >= half + other.half + gap) continue;
    tryGap(center, other.top - gap - height);
    tryGap(center, other.bottom + gap);
    if (allowSide) {
      tryGap(other.x - other.half - gap - half, preferred);
      tryGap(other.x + other.half + gap + half, preferred);
    }
  }
  box.bottom = box.top + height;
  taken.push(box);
}
