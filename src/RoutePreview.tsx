import { approach } from "./routes";
import type { Mode } from "./modes";
import { Face } from "./ui";

export function RoutePreview({ mode, foes }: { mode: Mode; foes: number[] }) {
  const route = approach(mode);
  if (!route) return null;
  return (
    <details className="routePreview">
      <summary>3 waves · 4 guards → 4 guards → Boss</summary>
      {route.areas.map((place, i) => (
        <div key={place}>
          <span>
            {i + 1} · {place}
          </span>
          <div className="faces">
            {(i === 2 ? foes : route.guards.slice(i * 4, i * 4 + 4)).map(
              (id, j) => (
                <Face key={j} id={id} />
              ),
            )}
          </div>
        </div>
      ))}
      <p>
        Health, effects and cooldowns carry over. Defeat the boss and any
        remaining defenders for loot.
      </p>
    </details>
  );
}
