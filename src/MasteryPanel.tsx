import { BuildPanel } from "./BuildPanel";
import { Swords, Shield, Sun, Check, LockKeyhole, Plus } from "lucide-react";
import { type Save, names } from "./game";
import { type Update } from "./ui";
import {
  paths,
  talents,
  investment,
  availablePoints,
  learn,
  masteryPoints,
} from "./mastery";
import { passives, aura } from "./talents";

export function Mastery({
  save,
  id,
  update,
}: {
  save: Save;
  id: number;
  update: Update;
}) {
  const levels = investment(save, id),
    left = availablePoints(save, id);
  return (
    <section className="mastery">
      <BuildPanel key={id} {...{ save, id, update }} />
      <div aria-live="polite">
        <small>{names[id]} · Mastery</small>
        <h2>
          {left} / {masteryPoints(save, id)} points left
        </h2>
        <p>
          Gain a point every 6 levels. Learn each path in order or mix paths.
          Reset for free.
        </p>
      </div>
      {paths.map((path, i) => {
        const Icon = [Swords, Shield, Sun][i];
        return (
          <section key={path}>
            <h3>
              <Icon size={17} />
              {path}
            </h3>
            {talents[i].map(([title, desc], j) => {
              const owned = levels[i] > j;
              const locked = levels[i] < j || !left;
              const State = owned ? Check : locked ? LockKeyhole : Plus;
              return (
                <button
                  key={title}
                  aria-pressed={owned}
                  disabled={owned || locked}
                  onClick={() => update((s) => learn(s, id, i))}
                >
                  <State size={15} />
                  <span>
                    <b>{title}</b>
                    {desc}
                  </span>
                </button>
              );
            })}
          </section>
        );
      })}
      <button
        className="secondary"
        disabled={left === masteryPoints(save, id)}
        onClick={() =>
          update((s) => {
            delete s.mastery?.[id];
          })
        }
      >
        Reset paths
      </button>
    </section>
  );
}
export function Passive({ id }: { id: number }) {
  const p = passives[id];
  return (
    <div className="innate">
      <small>Passive</small>
      <h3>{p.name}</h3>
      <p>{p.text}</p>
      {aura(id) && (
        <p>
          <b>Leader aura</b> · Party {aura(id)[0]}
        </p>
      )}
    </div>
  );
}
