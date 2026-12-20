import { useEffect, useRef, useState } from "react";
import { drillPlan, runDrill } from "./exercises";
import { Crown, Flag, Plus, X, Swords } from "lucide-react";
import { highestLevelFirst, names } from "../game";
import { Face } from "../ui";
import {
  activeId,
  companyLimit,
  recruitingTowns,
  commission,
  allowance,
  armies,
  disband,
  fieldTeam,
  left,
  muster,
  reserves,
  selectArmy,
} from "./armies";
import { recoveryDay } from "./injuries";
import { home } from "./realms";
import { keepTier, tiers, tierNames } from "./town";
import { locationName, wounded, type World } from "./world";
import "./command.css";

type Props = {
  w: World;
  lead: (id: number) => void;
  open: () => void;
  apply: (next: World) => void;
};
export function Commands({ w, lead, open, apply }: Props) {
  const p = w.sides[0],
    list = armies(p);
  return (
    <section className="companyBar" aria-label="Marching armies">
      <div className="between">
        <small>
          Field command · {list.length}/{companyLimit(w, 0)}
        </small>
        <button className="link" onClick={open}>
          <Flag size={14} /> Manage armies
        </button>
      </div>
      <div className="armyTabs">
        {list.map((a) => (
          <button
            key={a.id}
            aria-pressed={a.id === activeId(p)}
            aria-label={"Lead army " + (a.id + 1) + " · " + names[a.team[0]]}
            title={locationName(w, a.position)}
            onClick={() => lead(a.id)}
          >
            <Face id={a.team[0]} />
            <span>
              <b>{names[a.team[0]]}</b>
              <em>
                {left(a)} MP
                {p.drillDay === w.day && p.drilledCompany === a.id
                  ? " · Drilled"
                  : recoveryDay(p, a.team)
                    ? " · −50%"
                    : ""}
              </em>
            </span>
          </button>
        ))}
        {list.length < companyLimit(w, 0) && (
          <button className="newArmy" onClick={open}>
            <Plus size={15} />
            Muster
          </button>
        )}
      </div>
      <Drill
        key={activeId(p)}
        w={w}
        company={activeId(p)}
        apply={apply}
        compact
      />
    </section>
  );
}

function Drill({
  w,
  company,
  apply,
  compact = false,
}: {
  w: World;
  company: number;
  apply: (next: World) => void;
  compact?: boolean;
}) {
  const plan = drillPlan(w, 0, company);
  const [expanded, show] = useState(false);
  if (!plan || (compact && plan.reason)) return null;
  const { army, gold, benchmark, recruits, reason } = plan;
  const visible = !compact || expanded;
  return (
    <section className="companyDrill" aria-label="Company drills">
      <button
        className="drillSummary"
        aria-expanded={visible}
        disabled={!compact}
        onClick={() => show(!expanded)}
      >
        <Swords size={16} />
        Barracks drills{" "}
        <span>
          {recruits.length} eligible{compact ? (expanded ? " −" : " +") : ""}
        </span>
      </button>
      {visible && (
        <>
          <p>
            One company per day. Train up to Lv {benchmark}, one below your
            fourth highest knight.
          </p>
          <div>
            {recruits.map((r) => (
              <span key={r.id}>
                <Face id={r.id} />
                <span>
                  {names[r.id]}
                  <b>
                    Lv {r.from} → {r.to}
                  </b>
                </span>
              </span>
            ))}
          </div>
          {reason ? (
            <p>
              {reason} · {gold} gold
            </p>
          ) : (
            <>
              <p>
                Uses all {left(army)} MP and cancels this company’s route.
                Wounds remain.
              </p>
              <button
                className="secondary"
                onClick={() => {
                  const next = structuredClone(w);
                  if (runDrill(next, 0, company)) {
                    next.log.unshift(
                      "Day " +
                        w.day +
                        " · Barracks drills cost " +
                        gold +
                        " gold. " +
                        recruits
                          .map((r) => names[r.id] + " reached Lv " + r.to)
                          .join(" · "),
                    );
                    next.log.length = Math.min(60, next.log.length);
                    selectArmy(next, 0, company);
                    apply(next);
                    show(false);
                  }
                }}
              >
                Train company · {gold} gold
              </button>
            </>
          )}
        </>
      )}
    </section>
  );
}

export function Council({
  w,
  editActive,
  close,
  apply,
}: {
  w: World;
  editActive?: boolean;
  close: () => void;
  apply: (next: World) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const p = w.sides[0],
    list = armies(p),
    limit = companyLimit(w, 0);
  const [editing, edit] = useState<number | undefined>(
    !editActive && list.length < limit ? undefined : activeId(p),
  );
  const original = list.find((a) => a.id === editing);
  const [team, set] = useState(original?.team ?? []);
  const choices = [
    ...(original?.team ?? []),
    ...reserves(p).sort(highestLevelFirst(p.save)),
  ];
  const castles = recruitingTowns(w, 0);
  const [seat, deploy] = useState(castles[0] ?? home[0]);
  const reserve = w.grand && keepTier(p) === 1;
  const [confirm, ask] = useState(false);
  const commander = team[0];
  function choose(id?: number) {
    edit(id);
    ask(false);
    set(list.find((a) => a.id === id)?.team ?? []);
  }
  function submit() {
    const next = structuredClone(w);
    if (!muster(next, 0, team, editing, seat)) return;
    const id =
      editing ?? armies(next.sides[0]).find((a) => a.team[0] === commander)!.id;
    selectArmy(next, 0, id);
    apply(next);
  }
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      className="armyCouncil"
      ref={ref}
      aria-label="Manage armies"
      onCancel={close}
    >
      <header className="between">
        <div>
          <small>
            {tierNames[keepTier(p)]} · {list.length}/{limit} armies
          </small>
          <h2>Field command</h2>
        </div>
        <button aria-label="Close armies" onClick={close}>
          <X />
        </button>
      </header>
      <div className="armyChoices">
        {list.map((a) => (
          <button
            key={a.id}
            aria-pressed={editing === a.id}
            onClick={() => choose(a.id)}
          >
            <Face id={a.team[0]} save={p.save} />
            <span>
              <strong>
                {tiers[a.id + 1]} · {names[a.team[0]]}
              </strong>
              <em>
                {locationName(w, a.position)} · {left(a)} MP
              </em>
            </span>
          </button>
        ))}
        {list.length < limit && (
          <button aria-pressed={editing === undefined} onClick={() => choose()}>
            <Plus size={16} />
            New army
          </button>
        )}
      </div>
      {w.reign?.trials.includes("lone") ? (
        <p>
          One banner · Your oath limits you to one field company. Castle guards
          remain available.
        </p>
      ) : reserve ? (
        <p>
          {castles.length
            ? "A rescued village can commission a second company for " +
              commission +
              " gold. Reinforce the keep to raise it for free."
            : "Leave a captured village unoccupied to commission a second company for " +
              commission +
              " gold, or reinforce your keep."}
        </p>
      ) : (
        limit < 3 && (
          <p>
            Complete the {tierNames[limit + 1]} to field {limit + 1} armies.
          </p>
        )
      )}
      {!original && castles.length > 1 && (
        <label>
          Raise army at{" "}
          <select value={seat} onChange={(e) => deploy(Number(e.target.value))}>
            {castles.map((i) => (
              <option key={i} value={i}>
                {w.map[i].name}
              </option>
            ))}
          </select>
        </label>
      )}
      <section className="companyLine">
        <small>
          {original
            ? "Army " + tiers[original.id + 1]
            : "Muster at " + w.map[seat].name}{" "}
          · {team.length}/4 knights
        </small>
        <div>
          {Array.from({ length: 4 }, (_, i) => {
            const id = team.length ? fieldTeam(team)[i] : undefined;
            const hired = i >= team.length;
            return (
              <button
                key={i}
                disabled={hired || i === 0}
                onClick={() => set([team[i], ...team.filter((k) => k !== id)])}
                title={i && !hired ? "Appoint commander" : undefined}
              >
                {id === undefined ? <Flag /> : <Face id={id} save={p.save} />}
                <span>
                  {i === 0 ? (
                    <>
                      <Crown size={13} /> Commander
                    </>
                  ) : hired ? (
                    "Hireling"
                  ) : (
                    "Promote"
                  )}
                </span>
              </button>
            );
          })}
        </div>
        <p>
          {!original
            ? "The first knight commands the new army. "
            : "Select a knight above to give them command. "}
          Hirelings fill vacancies and earn no XP. Each army moves
          independently.
        </p>
      </section>
      {original &&
        team.length === original.team.length &&
        team.every((id, i) => original.team[i] === id) && (
          <Drill w={w} company={original.id} apply={apply} />
        )}
      <div className="guardPicker">
        <small>Available knights · Select again to remove</small>
        {!choices.length && (
          <p>Summon a knight or recall a castle guard to lead this army.</p>
        )}
        <div>
          {choices.map((id) => {
            const chosen = team.includes(id),
              days = wounded(w, 0, id);
            return (
              <button
                key={id}
                aria-label={"Assign " + names[id]}
                aria-pressed={chosen}
                disabled={!chosen && team.length === 4}
                onClick={() =>
                  set(chosen ? team.filter((k) => k !== id) : [...team, id])
                }
              >
                <Face id={id} save={p.save} />
                <span>
                  {names[id]}
                  <em>
                    {days
                      ? days + "d wounded"
                      : id === commander
                        ? "Commander"
                        : chosen
                          ? "Assigned"
                          : "Reserve"}
                  </em>
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <footer>
        {!!original?.id &&
          (w.opening?.purse === "escort" && w.opening.escort === original.id ? (
            <p>Deliver the payroll before disbanding.</p>
          ) : original.position !== home[0] ||
            left(original) < allowance(p, original.team) ? (
            <p>Disband at home before moving.</p>
          ) : (
            <button
              className="link"
              onClick={() => {
                if (!confirm) return ask(true);
                const next = structuredClone(w);
                if (disband(next, 0, original.id)) apply(next);
              }}
            >
              {confirm ? "Confirm disband" : "Disband"}
            </button>
          ))}
        <button
          className="primary"
          disabled={
            !team.length || (!original && reserve && p.save.gold < commission)
          }
          onClick={submit}
        >
          <Flag size={16} />
          {original
            ? "Save and lead"
            : reserve
              ? "Commission · " + commission + " gold"
              : "Raise army"}
        </button>
      </footer>
    </dialog>
  );
}
