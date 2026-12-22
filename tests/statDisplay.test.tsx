import { it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { rollAffixes } from "../src/affixes";
import { fresh, makeGear, statText } from "../src/game";
import { Treasure } from "../src/kingdom/TreasureCard";
it("shows the Marauder pauldron's real preview with clean critical percentages", () => {
  const save = fresh(),
    g = {
      ...makeGear(1, 1, 1, 1),
      main: 5,
      subs: [[4, 1]] as [number, number][],
    };
  save.gear = [g];
  const text = renderToStaticMarkup(
    <Treasure g={g} save={save} update={() => {}} />,
  );
  expect(text).toContain("Crit damage +3.2%");
  expect(text).toContain("Crit chance +1%");
  expect(text).not.toContain("999999");
});
it("rounds losses and suppresses floating-point noise while keeping flat stats unitless", () => {
  expect(statText(5, 150 - 153.2, true)).toBe("-3.2%");
  expect(statText(4, 0.3 - 0.1 - 0.2, true)).toBe("");
  expect(statText(5, 150 + 3.2 + 3.2)).toBe("156.4%");
  expect(statText(2, 12, true)).toBe("+12");
  expect(statText(6, 5, true)).toBe("+5");
});
it("reveals six rolls and compares actual combat stats against the worn item", () => {
  const save = fresh(),
    g = { ...makeGear(0, 0, 6, 0), rank: 5, main: 0 };
  rollAffixes(g, () => 0.9999);
  save.gear = [
    g,
    { ...makeGear(0, 0, 6, 0), owner: save.team[0], main: 0, subs: [[7, 10]] },
  ];
  const text = renderToStaticMarkup(
    <Treasure g={g} save={save} update={() => {}} />,
  );
  expect(text.match(/affixStone tier1/g)).toHaveLength(6);
  expect(text).toContain("Resistance -4");
  expect(text).toContain("Accuracy +6");
  expect(text).toContain("Crit chance +6%");
  expect(text).toContain("Lock item");
});
