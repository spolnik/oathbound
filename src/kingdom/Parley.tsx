import { Face } from "../ui";
import { names } from "../game";
import { concessions, settleTerms, type Terms } from "./aftermath";
import type { World } from "./world";
import "./parley.css";
export function ParleyPanel({
  w,
  edit,
}: {
  w: World;
  edit: (fn: (w: World) => void) => void;
}) {
  const options = concessions(w);
  if (!options) return null;
  const { id, ransom, price, reason } = options;
  const choose = (choice: Terms) => edit((next) => settleTerms(next, choice));
  return (
    <section className="captainOffer" aria-label="Captain's terms">
      <header>
        <Face id={id} />
        <div>
          <small>Under a white flag · Until day {w.parley!.until}</small>
          <h3>{names[id]}</h3>
        </div>
      </header>
      <p>
        {reason ??
          "Willing to change sides. Buy out this captain’s oath and the rival can fund a replacement."}
      </p>
      <div>
        <button onClick={() => choose("mercy")}>
          Spare <small>+10 loyalty</small>
        </button>
        <button onClick={() => choose("ransom")} disabled={!ransom}>
          Ransom <small>+{ransom} gold</small>
        </button>
        {!reason && (
          <button
            onClick={() => choose("recruit")}
            disabled={w.sides[0].save.gold < price}
          >
            Recruit <small>−{price} gold</small>
          </button>
        )}
      </div>
    </section>
  );
}
