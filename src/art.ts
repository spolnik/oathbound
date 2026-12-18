import {
  realmUnit,
  flamus,
  specialArt,
  specialAtlas,
  specialFull,
} from "./game";

// Source rectangles are in the 1254px atlas shared with Blender.
export function portrait(id: number) {
  const unit = realmUnit(id);
  if (unit) {
    const [page, cell] = unit.face;
    const cols = page === 3 ? 3 : 4,
      rows = cols - 1;
    return {
      backgroundImage: "url(/realms/faces-" + page + ".webp)",
      backgroundSize: cols * 100 + "% " + rows * 100 + "%",
      backgroundPosition:
        ((cell % cols) * 100) / (cols - 1) +
        "% " +
        (Math.floor(cell / cols) * 100) / (rows - 1) +
        "%",
    };
  }
  if (id === 16) return;
  if (specialArt(id))
    return {
      backgroundImage: "url(" + specialAtlas + ")",
      backgroundSize: "227.99% 227.99%",
      backgroundPosition: "98.5% " + (id === flamus ? "3%" : "94%"),
    };
  return {
    backgroundPosition:
      ((id % 4) * 100) / 3 + "% " + (Math.floor(id / 4) * 100) / 3 + "%",
  };
}
export function illustration(id: number, banner = false) {
  const unit = realmUnit(id);
  if (unit) {
    const [page, cell] = unit.full;
    const cols = page === 9 ? 2 : page === 10 ? 3 : 4;
    return {
      backgroundImage: "url(/realms/company-" + page + ".webp)",
      backgroundPosition:
        (cell * 100) / (cols - 1) + (banner ? "% top" : "% center"),
      backgroundSize: cols * 100 + "% " + (banner ? "auto" : "100%"),
    };
  }
  if (id === 16)
    return {
      aspectRatio: "2 / 3",
      maskImage: "none",
      backgroundSize: "contain",
      backgroundImage: "url(/ashwing-gallery.png)",
      backgroundPosition: "center",
    };
  if (specialArt(id))
    return {
      backgroundImage: "url(" + specialFull + ")",
      backgroundPosition:
        (id === flamus ? "left" : "right") + (banner ? " top" : " center"),
      backgroundSize: banner ? "200% auto" : "200% 100%",
    };
  return {
    backgroundImage: "url(/company-" + Math.floor(id / 4) + ".webp)",
    backgroundPosition: ((id % 4) * 100) / 3 + (banner ? "% top" : "% center"),
  };
}
