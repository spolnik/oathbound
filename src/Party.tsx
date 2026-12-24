import { aura, passives, partyStats, synergies } from "./talents";
import { illustration } from "./art";
import { kit } from "./abilities";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeftRight,
  Check,
  ChevronRight,
  Heart,
  Shield,
  Swords,
  Undo2,
  Wind,
  X,
} from "lucide-react";
import {
  names,
  roles,
  ranks,
  rarity,
  attributes,
  knightLevel,
  highestLevelFirst,
  type Save,
} from "./game";
import { Face, RoleBadge } from "./ui";
import "./party.css";

const measures = [
  ["hp", "HP", Heart],
  ["atk", "ATK", Swords],
  ["def", "DEF", Shield],
  ["speed", "SPD", Wind],
] as const;

export function Party({
  save,
  initial,
  previewVow,
  close,
  apply,
}: {
  save: Save;
  initial: number;
  previewVow?: (team: number[]) => string | undefined;
  close: () => void;
  apply: (ids: number[]) => void;
}) {
  const panel = useRef<HTMLDialogElement>(null);
  const [history, record] = useState<{ team: number[]; slot: number }[]>([]);
  const [team, setTeam] = useState(save.team);
  const [slot, choose] = useState(initial);
  const selected = team[slot];
  const vow = previewVow?.(team);
  const base = attributes(save, selected);
  const reserves = save.roster
    .filter((id) => !team.includes(id))
    .sort(highestLevelFirst(save));
  const total = (ids: number[], stat: "hp" | "atk" | "def") =>
    ids.reduce((sum, id) => sum + partyStats(save, id, ids)[stat], 0);
  const changes = team.filter((id, i) => save.team[i] !== id).length;
  useEffect(() => {
    const dialog = panel.current!;
    dialog.showModal();
    dialog
      .querySelector<HTMLButtonElement>('[aria-pressed="true"]')
      ?.focus({ preventScroll: true });
    return () => dialog.close();
  }, []);

  function swap(id: number) {
    record([...history, { team, slot }]);
    setTeam(team.map((k, i) => (i === slot ? id : k)));
  }
  function undo() {
    const last = history.at(-1);
    if (!last) return;
    setTeam(last.team);
    choose(last.slot);
    record(history.slice(0, -1));
  }
  return (
    <dialog
      ref={panel}
      className="warCouncil"
      aria-label="Choose party"
      onCancel={close}
    >
      <div className="councilHeading">
        <h2>Choose party</h2>
        <button aria-label="Close party picker" onClick={close}>
          <X size={22} />
        </button>
      </div>
      <div className="muster">
        <section className="deployed">
          <div className="musterTitle">
            <small>Active party</small>
            <span>Select a knight to replace</span>
          </div>
          <div className="activeFour">
            {team.map((id, i) => (
              <button
                key={i}
                className={"bannerSlot r" + ranks[id]}
                aria-label={"Select " + names[id]}
                aria-pressed={i === slot}
                onClick={() => choose(i)}
              >
                <span className="bannerArt" style={illustration(id, true)}>
                  <span className="levelPin">Lv. {knightLevel(save, id)}</span>
                  {save.team[i] !== id && <Check size={18} />}
                  <RoleBadge id={id} />
                </span>
                <b>{names[id]}</b>
                <span>{roles[id]}</span>
              </button>
            ))}
          </div>
          {vow && (
            <div className="partyVow" role="status">
              {vow}
            </div>
          )}
          <div className={"chosen r" + ranks[selected]} aria-live="polite">
            <div className="chosenHeading">
              <strong>{names[selected]}</strong>
              <span>
                {rarity[ranks[selected]]} · {roles[selected]}
              </span>
            </div>
            <div className="baseStats">
              {measures.map(([key, title, Icon]) => (
                <span key={key}>
                  <Icon size={15} />
                  {title} <b>{base[key]}</b>
                </span>
              ))}
            </div>
            <p>
              <b>{passives[selected].name}</b> {passives[selected].text}
            </p>
            <div className="command">
              <b>
                ♛ {names[team[0]]} · {aura(team[0])[0]} for all
              </b>
              <span>
                {synergies(team)
                  .map((x) => x.label)
                  .join(" / ") || "Pair faction members for a bond"}
              </span>
              {slot !== 0 && (
                <button
                  onClick={() => {
                    record([...history, { team, slot }]);
                    setTeam(
                      team.map((id, i) =>
                        i === 0 ? selected : i === slot ? team[0] : id,
                      ),
                    );
                    choose(0);
                  }}
                >
                  Make leader · {aura(selected)[0]}
                </button>
              )}
            </div>
          </div>
        </section>
        <section className="bench">
          <div className="musterTitle">
            <small>Reserves · {reserves.length}</small>
            <span>
              <ArrowLeftRight size={14} /> Replace {names[selected]}
            </span>
          </div>
          <div className="benchList">
            {reserves.map((id) => {
              const stats = attributes(save, id);
              return (
                <button
                  key={id}
                  className={"candidate r" + ranks[id]}
                  onClick={() => swap(id)}
                >
                  <Face id={id} save={save} />
                  <span className="candidateText">
                    <span className="candidateName">
                      <b>{names[id]}</b> {roles[id]}
                    </span>
                    <span className="ability">{kit(id)[1].name}</span>
                    <span className="statDiff">
                      {measures.map(([key, title]) => {
                        const diff = stats[key] - base[key];
                        return (
                          <span key={key}>
                            {title}{" "}
                            <b
                              className={
                                diff > 0 ? "gain" : diff < 0 ? "loss" : ""
                              }
                            >
                              {stats[key]}{" "}
                              <i>
                                {diff > 0
                                  ? "+" + diff
                                  : diff < 0
                                    ? "−" + Math.abs(diff)
                                    : "="}
                              </i>
                            </b>
                          </span>
                        );
                      })}
                    </span>
                  </span>
                  <ChevronRight className="swapIcon" size={18} />
                </button>
              );
            })}
          </div>
          <div className="teamTotals">
            <small>Party totals</small>
            <div className="statDiff">
              {measures.map(([key, title, Icon]) => {
                if (key === "speed") return null;
                const value = total(team, key);
                const diff = value - total(save.team, key);
                return (
                  <span key={key}>
                    <Icon size={13} /> {title}
                    <b className={diff > 0 ? "gain" : diff < 0 ? "loss" : ""}>
                      {value.toLocaleString("en-US")}{" "}
                      <i>
                        {diff > 0
                          ? "+" + diff
                          : diff < 0
                            ? "−" + Math.abs(diff)
                            : ""}
                      </i>
                    </b>
                  </span>
                );
              })}
            </div>
          </div>
        </section>
      </div>
      <div className="councilActions">
        <button className="undoSwap" onClick={undo} disabled={!history.length}>
          <Undo2 size={17} /> Undo
        </button>
        <span aria-live="polite">
          {changes ? changes + (changes === 1 ? " change" : " changes") : ""}
        </span>
        <button className="secondary" onClick={close}>
          Cancel
        </button>
        <button className="primary" onClick={() => apply(team)}>
          Save party
        </button>
      </div>
    </dialog>
  );
}
