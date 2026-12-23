import { activeId, armies, left, selectArmy } from "./armies";
import { recoveryDay } from "./injuries";
import { production } from "./realms";
import { approach, navigation, type World } from "./world";

export function lostEstates(w: World) {
  return w.map.flatMap((v, at) =>
    v.owner !== 0 &&
    production[v.kind] &&
    v.lostOn !== undefined &&
    v.lostOn > 0 &&
    v.lostOn <= w.day &&
    w.sides[0].seen.includes(at)
      ? [{ at, day: v.lostOn }]
      : [],
  );
}

// Share one navigation map per company. Only inspect obstructions on request.
// Previewing command must leave existing orders and the selected army intact.
export function reclaimPlans(w: World) {
  const losses = lostEstates(w);
  if (!losses.length) return [];
  const lord = w.sides[0];
  const options = armies(lord).map((a) => {
    const view = a.id === activeId(lord) ? w : structuredClone(w);
    if (!selectArmy(view, 0, a.id)) return;
    return {
      nav: navigation(view, 0),
      view,
      id: a.id,
      captain: a.team[0],
      budget: left(a),
      fit: recoveryDay(lord, a.team),
    };
  });
  return losses
    .map(({ at, day }) => {
      const routes = options.flatMap((o) => {
        if (!o) return [];
        const { nav, view, ...company } = o;
        const trip = nav.plan(at);
        const inspect = trip
          ? undefined
          : () => {
              const step = approach(view, nav, at);
              if (!step) return;
              const name =
                view.map[step.at]?.name ?? nav.sites.get(step.at)?.name;
              if (step.kind === "border") return { label: "Closed border" };
              const route = nav.plan(step.at);
              if (!route) return;
              return {
                label:
                  step.kind === "scout"
                    ? "Scout ahead"
                    : (name ?? "Rival army") + " first",
                days: route.days,
                cost: route.cost,
              };
            };
        return [{ ...company, cost: trip?.cost, days: trip?.days, inspect }];
      });
      const first = Math.min(...routes.map((r) => r.days ?? Infinity));
      return { at, day, routes, first };
    })
    .sort((a, b) => a.first - b.first || b.day - a.day || a.at - b.at);
}
