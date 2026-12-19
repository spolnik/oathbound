import {
  realmUnit,
  flamus,
  specialArt,
  specialAtlas,
  specialFull,
  isSovereign,
  mages,
  wyvern,
} from "./game";

// Source rectangles are in the 1254px atlas shared with Blender.
export function portrait(id: number) {
  if (isSovereign(id))
    return {
      backgroundImage: "url(/sovereigns.webp)",
      backgroundSize: "300% 300%",
      backgroundPosition: (id - 65) * 50 + "% top",
    };
  const idx = mages.indexOf(id);
  if (idx >= 0)
    return {
      backgroundImage: "url(/faces.webp)",
      backgroundSize: "200% 200%",
      backgroundPosition:
        (idx % 2) * 100 + "% " + Math.floor(idx / 2) * 100 + "%",
    };
  if (id === wyvern)
    return {
      backgroundImage: "url(/wyvern.webp)",
      backgroundSize: "245% auto",
      backgroundPosition: "87% 22%",
    };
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
  if (isSovereign(id))
    return {
      backgroundImage: "url(/sovereigns.webp)",
      backgroundSize: banner ? "300% auto" : "300% 150%",
      backgroundPosition: (id - 65) * 50 + (banner ? "% 47%" : "% bottom"),
    };
  const idx = mages.indexOf(id);
  if (idx >= 0)
    return {
      backgroundImage: "url(/mages.webp)",
      backgroundSize: banner ? "400% auto" : "400% 100%",
      backgroundPosition: (idx * 100) / 3 + (banner ? "% top" : "% center"),
    };
  if (id === wyvern)
    return {
      aspectRatio: "2 / 3",
      maskImage: "none",
      backgroundSize: "contain",
      backgroundImage: "url(/wyvern.webp)",
      backgroundPosition: "center",
    };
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
