import { useRef } from "react";
import { ScrollText, X, Swords, Castle } from "lucide-react";
import { illustration, portrait } from "../art";
import { names } from "../game";
import { seals, scenes } from "./banners";
import {
  consequences,
  swear,
  tales,
  reckonings,
  rematchOre,
  type Path,
} from "./oaths";
import { supplies, type World } from "./world";
import "./oathCourt.css";

type Props = { w: World; edit: (fn: (next: World) => void) => void };
export function OathCourt({ w, edit }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const e = w.sides[0].society,
    b = e?.bond;
  if (!e || !b) return null;
  const h = e.house,
    Seal = seals[h],
    t = tales[h],
    c = consequences(h),
    choice = b.choice;
  const duel = b.rematch;
  const connected = [...supplies(w, 0).linked].some(
    (i) => w.map[i].kind === t.hearth[2] && w.map[i].owner === 0,
  );
  const together = [b.knight, b.witness].every((id) =>
    w.sides[0].save.team.includes(id),
  );
  const active = {
    hearth: connected ? "Road open" : "Supply road required",
    road: together ? "Both in company" : "Bring both knights",
  };
  return (
    <>
      <button className="oathInvite" onClick={() => ref.current?.showModal()}>
        <ScrollText size={17} />
        {duel
          ? duel.settled
            ? "Reconciled"
            : "A score to settle"
          : choice
            ? "Recall vow"
            : "Hear petition"}{" "}
        · {names[b.knight]} &amp; {names[b.witness]}
      </button>
      <dialog ref={ref} className="oathCourt" aria-label="Hall of Vows">
        <div
          className="oathScene"
          style={{
            backgroundImage:
              "linear-gradient(0deg,#080d14,transparent 95%),url(/" +
              scenes[h] +
              ".webp)",
          }}
        >
          <button
            className="oathExit"
            onClick={() => ref.current?.close()}
            aria-label="Close petition"
          >
            <X />
          </button>
          <div className="oathPair" aria-hidden>
            {[b.knight, b.witness].map((id) => (
              <div key={id} style={illustration(id, true)} />
            ))}
          </div>
          <div className="oathFrame">
            <small>
              <Seal size={16} />
              Hall of Vows · Day {b.day}
            </small>
            <h2>{t.title}</h2>
          </div>
        </div>
        <div className="oathWords">
          {([b.knight, b.witness] as const).map((id, i) => (
            <div className="oathLine" key={id}>
              <i aria-hidden style={portrait(id)} />
              <div>
                <b>{names[id]}</b>
                <p>{i ? t.reply : t.plea}</p>
              </div>
            </div>
          ))}
          {choice ? (
            <>
              <div key="decision" className="oathDecision" role="status">
                <b>{t[choice][0]}</b>
                <p>“{t[choice][1]}”</p>
                {c[choice]} · {active[choice]}
              </div>
              {duel && (
                <section className="oathRival" aria-label="Rival encounter">
                  <i aria-hidden style={portrait(duel.captain)} />
                  <div>
                    <b>
                      Day {duel.lost} · Defeat by {names[duel.captain]}
                    </b>
                    <p>
                      {names[b.witness]} · “{reckonings[h][0]}”
                    </p>
                    {duel.settled ? (
                      <>
                        <b>
                          Day {duel.settled} · Reconciled · +{rematchOre} ore
                        </b>
                        <p>
                          {names[b.knight]} · “
                          {reckonings[h][choice === "road" ? 1 : 2]}”
                        </p>
                      </>
                    ) : (
                      <span>
                        Win a field battle against {names[duel.captain]} with
                        both knights deployed to earn {rematchOre} ore.
                      </span>
                    )}
                  </div>
                </section>
              )}
            </>
          ) : (
            <>
              <p className="oathCaution">
                One vow for this campaign. Your decision is final.
              </p>
              <div className="oathPaths">
                {(["road", "hearth"] as Path[]).map((k) => (
                  <button
                    key={k}
                    disabled={!!w.pending || w.winner !== undefined}
                    onClick={() => edit((next) => swear(next, 0, k))}
                  >
                    <b>
                      {k === "road" ? (
                        <Swords size={16} />
                      ) : (
                        <Castle size={16} />
                      )}
                      {t[k][0]}
                    </b>
                    {c[k]} <em>{active[k]}</em>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </dialog>
    </>
  );
}
