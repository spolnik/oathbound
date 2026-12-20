import { Wheat, Castle } from "lucide-react";
import { canFortify, fortify, fortCost, fortPrice } from "./warfare";
import { forwardPost, type World, type navigation } from "./world";
import type { Itinerary } from "./land";
import "./forage.css";

export function Forage({
  w,
  nav,
  at,
  route,
  edit,
}: {
  w: World;
  nav: ReturnType<typeof navigation>;
  at: number;
  route?: Itinerary;
  edit: (fn: (next: World) => void) => void;
}) {
  const step = nav.supplied?.cost;
  if (!step || !route?.forage?.length) return null;
  const n = route.forage.length;
  const post = forwardPost(w, nav, at, route);
  return (
    <section className="foragePlan" aria-label="March supplies">
      <div>
        <Wheat size={15} /> Foraging <b>+{step * n} MP included</b>
      </div>
      <p>
        {n} {n === 1 ? "step" : "steps"} beyond supply at {step} extra MP each.{" "}
        {post
          ? null
          : "Linked villages and fortified estates feed the roads to neighbouring sites."}
      </p>
      {post && (
        <>
          <button
            disabled={!canFortify(w, 0, post.id)}
            onClick={() => edit((next) => fortify(next, 0, post.id))}
          >
            <Castle size={16} />{" "}
            <span>
              Fortify {w.map[post.id].name}
              <small>
                {fortCost(w, 0)} gold · {fortPrice.wood} wood ·{" "}
                {fortPrice.stone} stone
              </small>
            </span>
          </button>
          <p>
            Save {post.saved} MP on this march
            {post.days < route.days
              ? " · Arrive day " + (w.day + post.days)
              : ""}
            .
          </p>
        </>
      )}
    </section>
  );
}
