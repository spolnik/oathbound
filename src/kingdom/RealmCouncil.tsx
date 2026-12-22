import { WonderPanel } from "./WonderPanel";
import { campaignFor } from "./counterclaim";
import { useState } from "react";
import {
  Crown,
  Swords,
  Leaf,
  Pickaxe,
  Skull,
  Flame,
  Zap,
  Users,
  Coins,
  Heart,
  BookOpen,
  Mountain,
  Hammer,
  Trees,
  Check,
  Lock,
  ArrowRight,
} from "lucide-react";
import {
  banners,
  houses,
  schoolPlan,
  specialize,
  type House,
  census,
  readSociety,
  prices,
  exchange,
  goods,
  canInvoke,
  destinations,
  disciplines,
  canStudy,
  study,
  policies,
  taxPolicy,
} from "./economy";
import { daily, type World } from "./world";
import "./economy.css";
import { Interior } from "./Workshop";
import { traditions, type Path } from "./traditions";
import { buildings, tiers } from "./town";
import { effects } from "../status";

const seals = {
  human: Crown,
  elf: Leaf,
  dwarf: Pickaxe,
  goblin: Flame,
  undead: Skull,
  elemental: Zap,
  hobgoblin: Swords,
};
const scenes = {
  human: "keep",
  elf: "lethwyn",
  dwarf: "karth",
  goblin: "cinder",
  undead: "crypt",
  elemental: "ice",
  hobgoblin: "eternal",
};
export function Banners({
  house,
  set,
}: {
  house: House;
  set: (h: House) => void;
}) {
  return (
    <section className="housePicker">
      <small>Ruling faction</small>
      <div>
        {banners.map((key) => {
          const Seal = seals[key];
          return (
            <button
              key={key}
              aria-pressed={key === house}
              onClick={() => set(key)}
            >
              <Seal size={16} />
              {houses[key].name}
            </button>
          );
        })}
      </div>
      <p>
        <strong>{houses[house].trait}</strong> · {houses[house].passive}{" "}
        {houses[house].action}
      </p>
    </section>
  );
}
type Props = {
  locate: (at: number) => void;
  w: World;
  edit: (fn: (draft: World) => void) => void;
  power: (to?: number) => void;
};
export function RealmCouncil({ w, edit, power, locate }: Props) {
  const p = w.sides[0],
    e = readSociety(w, 0),
    house = houses[e.house],
    Seal = seals[e.house],
    stats = census(w, 0),
    income = daily(w, 0);
  const goals = destinations(w, 0);
  const [chosen, set] = useState<number>();
  const target =
    chosen !== undefined && goals.includes(chosen) ? chosen : goals[0];
  const needsSite = ["elf", "dwarf", "goblin"].includes(e.house);
  const offer =
    e.powerDay === w.day
      ? "Used today"
      : e.until && e.until > w.day
        ? e.until - w.day + "d remaining"
        : house.power + " · " + house.cost;
  const [notice, report] = useState("");
  const metrics = [
    [
      Users,
      "Population",
      e.residents + "/" + stats.capacity,
      stats.growth >= 0
        ? "+" + stats.growth + " / day"
        : stats.growth + " / day",
    ],
    [
      Heart,
      "Loyalty",
      e.loyalty + "%",
      e.loyalty < 25 ? "Exodus" : e.loyalty < 50 ? "Uneasy" : "Steady",
    ],
    [
      Coins,
      "Prosperity",
      e.prosperity + "%",
      e.prosperity >= 75 ? "Flourishing" : "Market rates",
    ],
    [BookOpen, "Knowledge", e.science, "+" + stats.science + " / day"],
  ] as const;
  return (
    <section className="royalTown civic">
      <div
        className="houseBanner"
        style={{
          backgroundImage:
            "linear-gradient(100deg,#0b131fff 2%,#101927c2 48%,#10162130),url(/" +
            scenes[e.house] +
            ".webp)",
        }}
      >
        <div className="houseCrest">
          <Seal size={39} strokeWidth={1.4} />
        </div>
        <div>
          <small>
            {campaignFor(w).homeland} · {house.name}
          </small>
          <h1>{house.trait}</h1>
          <p>{house.passive}</p>
        </div>
      </div>
      <div className="civicMetrics">
        {metrics.map(([Symbol, title, n, detail]) => (
          <div key={title}>
            <span>
              <Symbol size={15} />
              {title}
            </span>
            <b>{n}</b>
            <em>{detail}</em>
          </div>
        ))}
      </div>
      <Specialties w={w} edit={edit} gain={stats.gain} />
      <WonderPanel w={w} edit={edit} locate={locate} />
      <div className="civicPair">
        <section>
          <small>Faction power</small>
          <h2>{house.power}</h2>
          <p>{house.action}</p>
          {e.house === "hobgoblin" && (
            <strong>
              {e.charge} glory · +{stats.gain} per day
            </strong>
          )}
          {e.house === "undead" && <strong>{e.charge} souls collected</strong>}
          {e.house === "elemental" && (
            <strong>
              {e.charge}/30 mana · +{stats.mana} per day
            </strong>
          )}
          {needsSite &&
            (goals.length ? (
              <select
                aria-label="Power target"
                value={target}
                onChange={(ev) => set(Number(ev.target.value))}
              >
                {goals.map((id) => (
                  <option key={id} value={id}>
                    {w.map[id].name}
                  </option>
                ))}
              </select>
            ) : (
              <p>
                {e.house === "goblin"
                  ? "Capture an untrapped estate."
                  : "Stand at the capital or a connected estate and hold a second stop."}
              </p>
            ))}
          <button
            className="secondary"
            disabled={!canInvoke(w, 0, target)}
            onClick={() => power(target)}
          >
            <Seal size={16} />
            {offer}
          </button>
        </section>
        <section>
          <small>Treasury · +{income.gold} gold / day</small>
          <h2>Tax policy</h2>
          <div className="civicButtons">
            {policies.map((label, i) => (
              <button
                key={label}
                aria-pressed={e.tax === i}
                onClick={() => edit((next) => taxPolicy(next, 0, i))}
              >
                {label}
              </button>
            ))}
          </div>
          <p>
            {
              [
                "Pay 25 gold daily for +5 loyalty and +2 prosperity.",
                "Steady taxation. Villages build prosperity and loyalty recovers toward 70%.",
                "Collect 42% of population in extra gold each day. Lose 5 loyalty and 2 prosperity.",
              ][e.tax]
            }
          </p>
          <p className={e.loyalty < 35 ? "risk" : ""}>
            Below 25% loyalty, five residents leave each day. Reach 75%
            prosperity for faster growth and research.
          </p>
        </section>
      </div>
      <section className="guildMarket">
        <div className="between">
          <h2>Market</h2>
          <small>Lots of 3</small>
        </div>
        <div>
          {goods.map((g) => {
            const Symbol = { wood: Trees, stone: Mountain, ore: Hammer }[g];
            const stock = g === "ore" ? (p.save.ore ?? 0) : p[g],
              price = prices(w, 0, g);
            return (
              <div key={g}>
                <strong>
                  <Symbol size={16} />
                  {stock} {g}
                </strong>
                {[true, false].map((buy) => (
                  <button
                    key={String(buy)}
                    disabled={buy ? p.save.gold < price.buy : stock < 3}
                    onClick={() => {
                      edit((draft) => exchange(draft, 0, g, buy));
                      report(
                        (buy ? "Bought" : "Sold") +
                          " 3 " +
                          g +
                          " for " +
                          (buy ? price.buy : price.sell) +
                          " gold.",
                      );
                    }}
                  >
                    {buy ? "Buy" : "Sell"} · {buy ? price.buy : price.sell}
                    <Coins size={13} />
                  </button>
                ))}
              </div>
            );
          })}
        </div>
        <p role="status">
          {notice || "Prosperity improves prices for buyers and sellers."}
        </p>
      </section>
      <section className="studies">
        <div className="between">
          <h2>Research</h2>
          <small>{e.science} knowledge</small>
        </div>
        <p>
          Gain one knowledge at dawn plus one per Academy level. Complete each
          branch from left to right.
        </p>
        {[0, 3].map((offset) => (
          <div key={offset}>
            <small>{disciplines[offset][0]}</small>
            <div className="researchBranch">
              {disciplines
                .slice(offset, offset + 3)
                .map(([, name, benefit, cost], index) => {
                  const id = index + offset,
                    done = e.studies.includes(id),
                    locked = index > 0 && !e.studies.includes(id - 1);
                  return (
                    <button
                      key={id}
                      disabled={!canStudy(w, 0, id)}
                      data-complete={done}
                      onClick={() => edit((next) => study(next, 0, id))}
                    >
                      <strong>{name}</strong>
                      <p>{benefit}</p>
                      <span>
                        {done ? (
                          <Check size={14} />
                        ) : locked ? (
                          <Lock size={14} />
                        ) : (
                          <ArrowRight size={14} />
                        )}
                        {done ? "Learned" : cost + " knowledge"}
                      </span>
                    </button>
                  );
                })}
            </div>
          </div>
        ))}
      </section>
    </section>
  );
}

function Specialties({
  w,
  edit,
  gain,
}: Pick<Props, "w" | "edit"> & { gain: number }) {
  const e = readSociety(w, 0),
    school = traditions[e.house],
    foe = readSociety(w, 1);
  const [confirm, choose] = useState<Path>();
  return (
    <section className="tradition">
      <header>
        <div>
          <small>{houses[e.house].name} · Specialization</small>
          <h2>
            {e.charge} {school.resource} <em>+{gain} / day</em>
          </h2>
        </div>
        <p>
          {school.source} {!e.tradition && "Choose one path for this campaign."}
        </p>
      </header>
      <div className="schoolOptions">
        {(["civic", "martial"] as const).map((path) => {
          const { spec, rank, chosen, target, knowledge, cost, reason } =
            schoolPlan(w, 0, path);
          if (e.tradition && !chosen) return null;
          const benefit = (tier: number) =>
            path === "civic"
              ? Object.entries(school.civic.yields)
                  .map(
                    ([k, amount]) =>
                      "+" +
                      amount * tier +
                      " " +
                      (k === "xp"
                        ? "training XP"
                        : k === "science"
                          ? "knowledge"
                          : k),
                  )
                  .join(" · ") + " daily"
              : (school.martial.hostile ? "Enemies" : "Your armies") +
                " start with " +
                effects[school.martial.effect][0] +
                " for " +
                tier +
                (tier === 1 ? " turn" : " turns") +
                ".";
          return (
            <article key={path} data-school={path}>
              <Interior id={spec.plot} tier={target} />
              <div>
                <small>
                  {path === "civic" ? "Economy" : "Military"} ·{" "}
                  {buildings[spec.plot][0]}
                </small>
                <h3>
                  {spec.name}
                  {chosen && " " + tiers[rank]}
                </h3>
                <p>{benefit(rank || 1)}</p>
                {chosen && rank < 3 && (
                  <p>
                    Tier {tiers[target]} · {benefit(target)}
                  </p>
                )}
                {rank < 3 ? (
                  <>
                    <span>
                      {knowledge} knowledge · {cost} {school.resource}
                    </span>
                    {confirm === path && !reason ? (
                      <div className="schoolConfirm">
                        <button
                          className="primary"
                          onClick={() => {
                            edit((next) => specialize(next, 0, path));
                            choose(undefined);
                          }}
                        >
                          {chosen
                            ? "Confirm upgrade"
                            : "Commit to " + spec.name}
                        </button>
                        <button onClick={() => choose(undefined)}>
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button disabled={!!reason} onClick={() => choose(path)}>
                        {reason ??
                          (chosen
                            ? "Upgrade to tier " + tiers[target]
                            : "Choose " + spec.name)}
                      </button>
                    )}
                  </>
                ) : (
                  <span>
                    <Check size={15} />
                    Mastered
                  </span>
                )}
              </div>
            </article>
          );
        })}
      </div>
      <footer>
        <Swords size={14} /> Rival · {houses[foe.house].name} ·{" "}
        {foe.tradition
          ? traditions[foe.house][foe.tradition.path].name +
            " " +
            tiers[foe.tradition.rank]
          : "Undecided"}
      </footer>
    </section>
  );
}
