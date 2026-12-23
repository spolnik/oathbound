import { GearSelect } from "./GearSelect";
import { useState } from "react";
import { Link2, LockKeyhole, ArrowRightLeft, BookOpen } from "lucide-react";
import { type Save, type Gear, family, gearName, names } from "./game";
import { type Update, GearArt } from "./ui";
import { ceremonyCue } from "./music";
import {
  activeOn,
  availableHalf,
  canCut,
  etch,
  gearForRunes,
  linkPlan,
  links,
  patterns,
  patternKeys,
  shiftRune,
  unmakeRune,
  type Pattern,
} from "./runework";
import "./runework.css";

type Glyph = (typeof patterns)[Pattern]["glyphs"][number];
const strokes: Record<Glyph, string> = {
  Gale: "M20 6 9 23h10l-3 11 14-18H19z M8 16l5-7m14 21 5-7",
  Briar: "M20 34V7m0 21L9 17v-6l6 4m5 7 11-11v8l-5 5M16 9l4-4 4 4",
  Dawn: "M20 4 24 16 36 20 24 24 20 36 16 24 4 20 16 16Z M10 10l3 3m14 14 3 3m0-20-3 3M13 27l-3 3",
  Stone: "M20 5 7 15l4 14 9 6 9-6 4-14z M7 15l13 8 13-8M20 23v12m-5-19 5-5 5 5",
};
export function GlyphIcon({ glyph }: { glyph: Glyph }) {
  return (
    <svg
      viewBox="0 0 40 40"
      data-glyph={glyph}
      className="runeSign"
      aria-hidden="true"
    >
      <path
        d={strokes[glyph]}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.15"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}
function Pair({ pattern }: { pattern: Pattern }) {
  const [a, b] = patterns[pattern].glyphs;
  return (
    <span className="runePair">
      <GlyphIcon glyph={a} />
      <GlyphIcon glyph={b} />
    </span>
  );
}
export function RecipeFind({ pattern }: { pattern: Pattern }) {
  return (
    <div className="recipeFind">
      <Pair pattern={pattern} />
      <div>
        <b>Recipe found · {patterns[pattern].name}</b>
        <br />
        {patterns[pattern].effect} <em>Forge → Runes</em>
      </div>
    </div>
  );
}
export function RuneDetail({ g, save }: { g: Gear; save: Save }) {
  if (!g.rune) return null;
  const { pattern, half } = g.rune;
  const p = patterns[pattern],
    live = g.owner !== null && activeOn(save, g.owner).has(pattern);
  return (
    <div className="runeDetail" data-live={live}>
      <GlyphIcon glyph={p.glyphs[half]} />
      <div>
        <b>
          {p.name} · {p.glyphs[half]}
        </b>
        <br />
        {live
          ? "Linked · " + p.effect
          : "Wear with " + p.name + "’s " + p.glyphs[1 - half] + " mark."}
      </div>
    </div>
  );
}

type Props = {
  save: Save;
  update: Update;
  id: number;
  practice?: boolean;
  kingdom?: boolean;
};
const itemName = (t: Gear) => family(t) + " " + gearName(t) + " +" + t.plus;
function Composer({
  save,
  update,
  id,
  practice,
  pattern,
}: { pattern: Pattern } & Props) {
  const p = patterns[pattern];
  const [aId, first] = useState(""),
    [bId, second] = useState("");
  const items = save.gear.filter(gearForRunes);
  const position = new Map(
    save.gear.map((t, i) => [t.id, save.gear.length - i]),
  );
  const label = (g: Gear) =>
    "#" +
    position.get(g.id) +
    " · " +
    gearName(g) +
    " +" +
    g.plus +
    " · " +
    family(g) +
    (practice ? "" : g.owner === null ? " · Spare" : " · " + names[g.owner]);
  const candidates = (half: 0 | 1, peer?: Gear) => {
    const rank = (t: Gear) =>
      Number(!!t.rune) * 8 +
      Number(t.owner === id) * 4 +
      Number(t.owner === null) * 2 +
      Number(peer !== undefined && t.owner === peer.owner);
    return items
      .filter((t) => availableHalf(t, pattern, half) && t.slot !== peer?.slot)
      .sort((a, b) => rank(b) - rank(a));
  };
  const left = candidates(0),
    a = left.find((g) => g.id === aId) ?? left[0];
  const right = candidates(1, a),
    b = right.find((g) => g.id === bId) ?? right[0];
  const plan = linkPlan(save, pattern, a?.id ?? "", b?.id ?? "");
  const same = practice ? id : plan?.owner;
  const [notice, tell] = useState("");
  function socket(half: 0 | 1, t: Gear | undefined, options: Gear[]) {
    const glyph = p.glyphs[half];
    return (
      <div className="runeSocket" data-glyph={glyph}>
        <div className="runeStone">
          {t && <GearArt g={t} />}
          <GlyphIcon glyph={glyph} />
        </div>
        <b>{glyph}</b>
        {t && (
          <span className="markItem">
            {gearName(t)} +{t.plus} ·{" "}
            {practice ? names[id] : t.owner === null ? "Spare" : names[t.owner]}
          </span>
        )}
        <span>
          {t?.rune ? "Already marked" : t ? "3 ore · 90 gold" : "No free slot"}
        </span>
        <GearSelect
          label={glyph + " item"}
          value={t?.id ?? ""}
          placeholder={options.length ? undefined : "No piece"}
          pick={(id) => {
            if (half === 0) {
              first(id);
              second("");
            } else second(id);
            tell("");
          }}
          entries={options.map((t) => ({
            gear: t,
            key: t.id,
            label: label(t),
          }))}
        />
      </div>
    );
  }
  return (
    <div className="runeComposer">
      <div className="runeSockets" data-active={plan && !plan.ore}>
        {socket(0, a, left)}
        <Link2 size={21} />
        {socket(1, b, right)}
      </div>
      {plan ? (
        <>
          {!plan.ore ? (
            <p>
              {same != null
                ? "Active on " + names[same]
                : "Wear both pieces on one knight to activate."}
            </p>
          ) : (
            <>
              <p>
                {same != null
                  ? "Activates on " + names[same] + " when carved."
                  : "Equip both on one knight to activate."}{" "}
                Each recipe applies once per knight.
              </p>
              <button
                className="primary"
                disabled={(save.ore ?? 0) < plan.ore || save.gold < plan.gold}
                onClick={() => {
                  update((s) => {
                    etch(s, pattern, plan.a.id, plan.b.id);
                  });
                  first(plan.a.id);
                  second(plan.b.id);
                  tell(p.name + " carved");
                  ceremonyCue("crown", 3);
                }}
              >
                Carve link · {plan.ore} ore · {plan.gold} gold
              </button>
            </>
          )}
        </>
      ) : (
        <p>
          Choose two different equipment slots. Named relics, jewellery, locked
          and corrupted items cannot take new marks. Move an existing mark below
          to free a slot.
        </p>
      )}
      {notice && plan && !plan.ore && <p role="status">{notice}</p>}
    </div>
  );
}

function MarkRow({ g, save, update, practice }: { g: Gear } & Props) {
  const [open, show] = useState(false),
    [dest, pick] = useState(""),
    [armed, ask] = useState(false);
  const { pattern, half } = g.rune!;
  const p = patterns[pattern];
  const possible =
    open && canCut(g)
      ? save.gear.flatMap((t, i) =>
          !t.rune && canCut(t)
            ? [{ item: t, number: save.gear.length - i }]
            : [],
        )
      : [];
  const d = possible.find(({ item }) => item.id === dest)?.item;
  return (
    <div className="runeRow">
      <button
        aria-expanded={open}
        onClick={() => {
          show(!open);
          ask(false);
        }}
      >
        <GlyphIcon glyph={p.glyphs[half]} />
        <span>
          <b>
            {p.name} · {p.glyphs[half]}
          </b>
          <br />
          {itemName(g)}
          {!practice &&
            (g.owner === null ? " · Spare" : " · " + names[g.owner])}
        </span>
        {canCut(g) ? <ArrowRightLeft size={16} /> : <LockKeyhole size={15} />}
      </button>
      {open && (
        <div className="runeManage">
          <p>
            {p.effect}{" "}
            {g.corruption
              ? "Corruption permanently sealed this mark."
              : g.locked
                ? "Unlock the piece in Knights to move this mark."
                : "Moving a mark can break an active link. Both pieces stay in your bag."}
          </p>
          {canCut(g) && (
            <>
              {!!possible.length && (
                <>
                  <GearSelect
                    label="Move mark to"
                    value={d?.id ?? ""}
                    placeholder="Move to unmarked gear…"
                    pick={(id) => {
                      ask(false);
                      pick(id);
                    }}
                    entries={possible.map(({ item: t, number }) => ({
                      gear: t,
                      key: t.id,
                      label:
                        "#" +
                        number +
                        " · " +
                        itemName(t) +
                        (practice
                          ? ""
                          : t.owner === null
                            ? " · Spare"
                            : " · " + names[t.owner]),
                    }))}
                  />
                  <button
                    className="secondary"
                    disabled={!d}
                    onClick={() => {
                      if (d)
                        update((s) => {
                          shiftRune(s, g.id, d.id);
                        });
                    }}
                  >
                    Move mark · Free
                  </button>
                </>
              )}
              {save.runeBook?.includes(pattern) ? (
                <button
                  className="link"
                  onClick={() => {
                    if (!armed) {
                      ask(true);
                      return;
                    }
                    update((s) => {
                      unmakeRune(s, g.id);
                    });
                  }}
                >
                  {armed ? "Confirm removal · No refund" : "Remove mark"}
                </button>
              ) : (
                <p>Discover this recipe before erasing a captured mark.</p>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}

export function RuneBench(props: Props) {
  const { save, id, practice, kingdom } = props;
  const [selected, select] = useState<Pattern>(save.runeBook?.[0] ?? "wind");
  const learned = save.runeBook?.includes(selected);
  const p = patterns[selected];
  const active = practice
    ? links(save.gear.map((g) => ({ ...g, owner: id })))
    : activeOn(save, id);
  const marked = save.gear.filter((g) => g.rune);
  return (
    <section
      className={"runeBench" + (practice ? " trainingRunes" : "")}
      aria-label="Linked runes"
    >
      <div className="runeLibrary">
        <h3>
          <BookOpen size={16} /> Recipes · {save.runeBook?.length ?? 0} / 6
        </h3>
        <div className="runeShelf">
          {patternKeys.map((key) => {
            const known = save.runeBook?.includes(key);
            return (
              <button
                key={key}
                aria-pressed={selected === key}
                data-known={!!known}
                onClick={() => select(key)}
              >
                <Pair pattern={key} />
                {patterns[key].name}
                {!known && <LockKeyhole size={12} />}
              </button>
            );
          })}
        </div>
      </div>
      <div className="runePage">
        <h3>{p.name}</h3>
        <p>{p.effect}</p>
        {learned ? (
          <Composer {...props} key={selected} pattern={selected} />
        ) : (
          <div className="runeClue">
            <LockKeyhole size={17} />
            <div>
              <b>Recipe undiscovered</b>
              <p>
                {kingdom ? p.source : p.adventure}.
                {kingdom && hallPatternHint(selected)}
              </p>
            </div>
          </div>
        )}
      </div>
      <div className="runeWorn">
        <p>
          {names[id]} ·{" "}
          {active.size
            ? [...active].map((k) => patterns[k].name).join(" · ")
            : "No active links"}
        </p>
        {!!marked.length && (
          <details>
            <summary>Manage marks · {marked.length}</summary>
            {marked.map((g) => (
              <MarkRow key={g.id} {...props} g={g} />
            ))}
          </details>
        )}
      </div>
    </section>
  );
}
function hallPatternHint(key: Pattern) {
  return ["frost", "grave", "anvil"].includes(key)
    ? " Further victories in ruins or underground can also reveal this recipe."
    : "";
}

export function RuneChanges({
  save,
  g,
  knight,
}: {
  save: Save;
  g: Gear;
  knight: number;
}) {
  if (g.slot > 6) return null;
  const remove = g.owner === knight;
  const before = save.gear.filter((t) => t.owner === knight);
  if (!g.rune && !before.some((t) => t.slot === g.slot && t.rune)) return null;
  const after = before.filter((t) => t.slot !== g.slot);
  if (!remove) after.push({ ...g, owner: knight });
  const changes: { key: Pattern; owner: number; gain: boolean }[] = [];
  function diff(old: Gear[], next: Gear[], owner: number) {
    const from = links(old),
      to = links(next);
    for (const k of from)
      if (!to.has(k)) changes.push({ key: k, owner, gain: false });
    for (const k of to)
      if (!from.has(k)) changes.push({ key: k, owner, gain: true });
  }
  diff(before, after, knight);
  if (!remove && g.owner !== null) {
    const prior = save.gear.filter((t) => t.owner === g.owner);
    diff(
      prior,
      prior.filter((t) => t.id !== g.id),
      g.owner,
    );
  }
  return (
    <>
      {changes.map(({ key, owner, gain }) => (
        <b className={gain ? "dropGain" : "dropLoss"} key={owner + key}>
          {names[owner]} {gain ? "gains" : "loses"} {patterns[key].name}{" "}
        </b>
      ))}
    </>
  );
}
