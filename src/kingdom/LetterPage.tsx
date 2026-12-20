import { useLayoutEffect, useRef, useState } from "react";
import {
  Check,
  ScrollText,
  MapPin,
  Mail,
  MailOpen,
  ChevronRight,
  ShieldCheck,
  X,
} from "lucide-react";
import { GearArt } from "../ui";
import { effects } from "../status";
import { sites } from "./realms";
import { district } from "./grand";
import {
  battleFavour,
  royalPost,
  interceptLetter,
  memory,
  memoryReward,
  letters,
  deliverLetter,
  grantText,
  obstruction,
  takeLetter,
  type Letter,
  type RoadLetter,
} from "./letters";
import { type Challenge, type World, navigation } from "./world";

export function letterArt(e: Letter) {
  const i = letters.indexOf(e);
  return {
    backgroundImage:
      "url(/atlas/ironhold-" + (i < 8 ? "west" : "east") + ".webp)",
    backgroundPosition:
      (i % 2 ? "100%" : "0%") + " " + (Math.floor((i % 8) / 2) * 100) / 3 + "%",
  };
}
export function outcome(e: Letter, a: RoadLetter) {
  if (a.choice === undefined) return "";
  const g = e.paths[a.choice].reward;
  if (g.kind === "orders")
    return grantText(g) + " · " + (g.charges - (a.used ?? 0)) + " left";
  return a.receipt ?? grantText(g);
}
type Props = {
  w: World;
  e: Letter;
  compact?: boolean;
  reading?: (open: boolean) => void;
  edit: (run: (w: World) => void) => void;
  locate: (at: number) => void;
};

export function LetterSeal(props: Props) {
  const { w, e, compact } = props;
  const [open, show] = useState(false);
  const a = w.letters?.[e.id],
    site = w.map[e.from];
  const done = a?.choice !== undefined;
  const ready = a
    ? !done && e.paths.some((r) => !obstruction(w, e, r))
    : !obstruction(w, e);
  const route = done ? e.paths[a.choice!] : undefined;
  const desc = route
    ? route.action
    : ready
      ? a
        ? "Choose an ending"
        : "Collect the letter"
      : a
        ? "Choose a destination"
        : "Find " + e.voice.split(" · ")[0] + " at " + site.name;
  return (
    <>
      <button
        className={"storySeal letterSeal" + (compact ? " nearby" : "")}
        data-active={ready}
        onClick={() => {
          props.reading?.(true);
          show(true);
        }}
      >
        <span className="valleyScene" style={letterArt(e)} />
        <span className="sealCaption">
          <small>
            {done ? (
              <Check size={12} />
            ) : a ? (
              <MailOpen size={12} />
            ) : (
              <Mail size={12} />
            )}{" "}
            {done ? "Settled" : a ? "Carrying" : "Letter"} ·{" "}
            {compact ? district(w.chapter, site.x, site.z) : site.name}
          </small>
          <strong>{e.title}</strong>
          <span>{desc}</span>
        </span>
        <ChevronRight />
      </button>
      {open && (
        <LetterPage
          {...props}
          close={() => {
            props.reading?.(false);
            show(false);
          }}
        />
      )}
    </>
  );
}
export function RoyalMail(props: Omit<Props, "e">) {
  const { w, edit } = props;
  const post = royalPost(w);
  const [reading, show] = useState<Letter>();
  return (
    <>
      {post && (
        <details className="royalMail">
          <summary>
            Royal dispatches ·{" "}
            {post.next ? "Next on day " + post.next : "Intercept a letter"}
          </summary>
          <p>
            Agents at {w.map[post.source].name} can collect one of these letters
            each week. Choose an ending by riding to its destination. You can
            still collect letters in person.
          </p>
          <div>
            {post.available.map((e) => (
              <article key={e.id}>
                <div className="valleyScene" style={letterArt(e)} />
                <strong>{e.title}</strong>
                {e.paths.map((r) => (
                  <span key={r.at}>{grantText(r.reward)}</span>
                ))}
                <button
                  className="letterDecision"
                  disabled={!!post.next}
                  aria-label={"Intercept " + e.title}
                  onClick={() => {
                    edit((next) => interceptLetter(next, e.id));
                    show(e);
                  }}
                >
                  <MailOpen size={16} />
                  Intercept
                </button>
              </article>
            ))}
          </div>
        </details>
      )}
      {reading && w.letters?.[reading.id] && (
        <LetterPage {...props} e={reading} close={() => show(undefined)} />
      )}
    </>
  );
}
function LetterPage({
  w,
  e,
  edit,
  locate,
  close,
}: Props & { close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const a = w.letters?.[e.id],
    from = w.map[e.from];
  const chosen = a?.choice === undefined ? undefined : e.paths[a.choice];
  const routes = a && !chosen ? navigation(w, 0) : undefined;
  const piece = a?.item && w.sides[0].save.gear.find((g) => g.id === a.item);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => {
      dialog.close();
    };
  }, []);
  useLayoutEffect(() => {
    ref.current?.scrollTo(0, 0);
  }, [a?.taken, a?.choice]);
  function travel(id: number) {
    close();
    locate(id);
  }
  return (
    <dialog
      ref={ref}
      aria-label={e.title}
      className="valleyPage letterPage"
      onCancel={close}
    >
      <button className="shutBook" aria-label="Close letter" onClick={close}>
        <X />
      </button>
      <div className="valleyScene" style={letterArt(e)} />
      <div className="pageText" key={chosen ? "done" : a ? "paths" : "seal"}>
        <small>
          {district(w.chapter, from.x, from.z)} ·{" "}
          {chosen
            ? "Delivered on day " + a?.delivered
            : a
              ? (a.intercepted ? "Intercepted on day " : "Carried since day ") +
                a.taken
              : "Sealed letter"}
        </small>
        <h2>{e.title}</h2>
        <b>{e.voice}</b>
        <p>{chosen ? chosen.ending : e.opening}</p>
        {chosen && a ? (
          <>
            <div className="letterReceipt" role="status">
              {piece ? <GearArt g={piece} /> : <ShieldCheck size={32} />}
              <div>
                <strong>{chosen.action}</strong>
                <span>{outcome(e, a)}</span>
                {a.item && (
                  <span>
                    {piece
                      ? "Available in Knights"
                      : "No longer in your armory"}
                  </span>
                )}
              </div>
            </div>
            {a.memory && <p className="echo remembered">{a.memory}</p>}
            <details className="pastChoices">
              <summary>Original letter · {from.name}</summary>
              <p>{e.opening}</p>
              <p>
                {chosen.task} · {w.map[chosen.at].name}
              </p>
            </details>
          </>
        ) : !a ? (
          <div className="letterStart">
            <p className="echo">
              Collect this letter at {from.name}. Any of your companies can
              deliver it. Choose one of two endings when you arrive.
            </p>
            {obstruction(w, e) ? (
              <button className="valleyTarget" onClick={() => travel(e.from)}>
                <MapPin size={16} /> {from.name} · Show on map
              </button>
            ) : (
              <button
                className="letterDecision"
                onClick={() => edit((next) => takeLetter(next, e.id))}
              >
                <ScrollText size={17} /> Take the letter
              </button>
            )}
          </div>
        ) : (
          <>
            <p className="echo">
              Visit either destination with your active company. Your choice is
              final when you deliver the letter.
            </p>
            <div className="letterRoutes">
              {([0, 1] as const).map((i) => {
                const r = e.paths[i],
                  stop = w.map[r.at],
                  reason = obstruction(w, e, r),
                  here = w.sides[0].position === r.at;
                const trip = routes?.plan(r.at);
                const past = memory(w, e, i);
                return (
                  <article key={i} data-ready={!reason}>
                    <small>
                      {i === 0 ? "I" : "II"} · {sites[stop.kind]}
                    </small>
                    <span className="letterMiles">
                      {here
                        ? "Company here"
                        : trip
                          ? trip.cost + " MP · Day " + (w.day + trip.days)
                          : "Scout or clear the road"}
                    </span>
                    <strong>{r.action}</strong>
                    <span>{r.task}</span>
                    <b>{grantText(r.reward)}</b>
                    {r.reward.kind === "orders" && (
                      <span>
                        {r.reward.buffs.map((k) => effects[k][1]).join(" · ")}
                      </span>
                    )}
                    {past && (
                      <span className="remembered">
                        {past.line} <b>{memoryReward(past)}</b>
                      </span>
                    )}
                    {here && reason && <em>{reason}</em>}
                    {reason ? (
                      <button
                        className="valleyTarget"
                        onClick={() => travel(r.at)}
                      >
                        <MapPin size={16} />
                        {stop.name} · Show on map
                      </button>
                    ) : (
                      <button
                        className="letterDecision"
                        onClick={() =>
                          edit((next) => deliverLetter(next, e.id, i))
                        }
                      >
                        <Check size={17} />
                        Deliver at {stop.name}
                      </button>
                    )}
                  </article>
                );
              })}
            </div>
            {e.paths.some((r) => r.reward.kind === "orders") && (
              <p className="echo">
                One favour applies per matching battle, oldest first. Replays
                cost no charges.
              </p>
            )}
          </>
        )}
      </div>
    </dialog>
  );
}

export function FavourPreview({ w, q }: { w: World; q: Challenge }) {
  const fav = battleFavour(w, q);
  if (!fav) return null;
  const { g, a, e } = fav;
  return (
    <section className="pendingFavour" aria-label="Battle favour">
      <strong>
        <ShieldCheck size={16} />{" "}
        {q.type === "last"
          ? "Inside the keep"
          : q.type === "gate"
            ? "At the gate"
            : "Battle favour"}{" "}
        · {g.charges - (a.used ?? 0)} left
      </strong>
      <div>
        {e.title} · {g.buffs.map((k) => effects[k][0]).join(" + ")} for two
        turns
      </div>
    </section>
  );
}
