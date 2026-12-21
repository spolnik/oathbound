import { dominionNeed } from "./dominion";
import { useRef } from "react";
import {
  Bell,
  Check,
  ChevronRight,
  Flame,
  MapPin,
  Skull,
  Users,
  X,
} from "lucide-react";
import { home } from "./realms";
import { names } from "../game";
import { Face } from "../ui";
import { type World, ready, holdings, siegeWins } from "./world";
import {
  createBells,
  bellGuard,
  bellLevel,
  champions,
  challengeBell,
  debt,
  districtFire,
  fireShrine,
  lights,
  escorting,
  learned,
  survivorAid,
  nextGrave,
  nextToll,
  rescueVillage,
  swearChampion,
} from "./blackwood";
import "./blackwood.css";

const lullaby = [
  "Over the water the ferryman goes, carrying stars in the folds of his clothes.",
  "He counts to seven and puts one back. A little light for the homeward track.",
  "When I am sleeping, leave mine in the tree. Mother, the stars know the way back to me.",
];
function oathBenefit(id: number) {
  return id === 10
    ? "Attack up and Speed up during both fights at Briar Hold."
    : "Shield and Resistance up at the bell and at Briar Hold.";
}

type Props = {
  w: World;
  edit: (change: (world: World) => void) => void;
  locate: (id: number) => void;
};
export const bellPainting = (row: number) => ({
  backgroundImage: "url(/atlas/blackwood-bell.webp)",
  backgroundSize: "auto 405%",
  backgroundPosition: "center " + (0.2 + row * 33.2) + "%",
});
export function BellMark({ w, id }: { w: World; id: number }) {
  const b = w.bells;
  if (!b) return null;
  const shrine = b.shrines.includes(id),
    bell = id === b.source,
    risen = b.risen.includes(id);
  const village = w.map[id]?.kind === "V";
  if (!shrine && !bell && !risen && !village) return null;
  const saved = b.rescued.includes(id),
    lit = b.fires[id];
  const Icon = risen
    ? Skull
    : bell
      ? Bell
      : shrine
        ? Flame
        : saved
          ? Check
          : Users;
  const label = risen
    ? "The risen"
    : bell
      ? "Buried bell"
      : shrine
        ? lit
          ? "Sanctuary lit"
          : "Unlit sanctuary"
        : saved
          ? "Survivors safe"
          : "Evacuate families";
  return (
    <>
      {(bell || lit || risen) && (
        <span
          aria-hidden="true"
          className="bellLight"
          data-flame={risen ? "risen" : bell ? "bell" : lit}
        />
      )}
      <span
        className="bellMark"
        data-fire={
          risen
            ? "risen"
            : (lit ?? (saved ? "dawn" : bell ? "bell" : undefined))
        }
        title={label}
      >
        <Icon size={16} />
      </span>
    </>
  );
}

export function BellCouncil({ w, locate, edit }: Props) {
  const modal = useRef<HTMLDialogElement>(null);
  const b = w.bells!;
  const p = w.sides[0];
  const threatened = nextGrave(w),
    recruits = champions(w);
  const villages = w.map.flatMap((v, i) =>
    v.kind === "V" && p.seen.includes(i) ? [i] : [],
  );
  const day = nextToll(w);
  const family = escorting(w);
  const shelter = [home[0], ...b.shrines.filter((i) => !!b.fires[i])];
  const verses = learned(w);
  function pin(i: number, task: string, done = false) {
    return (
      <button
        type="button"
        className="bellPin"
        key={i}
        data-met={done}
        aria-label={w.map[i].name + " · " + task}
        onClick={() => {
          modal.current?.close();
          locate(i);
        }}
      >
        {done ? <Check size={16} /> : <MapPin size={16} />}
        <span>
          {w.map[i].name}
          <em>{task}</em>
        </span>
        <ChevronRight size={14} />
      </button>
    );
  }
  const progress = (val: number, total: number) =>
    Math.min(val, total) + "/" + total;
  return (
    <>
      <button
        className="bellTrigger"
        aria-label="Bell council"
        onClick={() => {
          modal.current?.showModal();
          modal.current?.scrollTo(0, 0);
        }}
      >
        <Bell size={21} />
        <span>
          <b>Bell council</b>
          <em>
            {family !== undefined
              ? "Escort · " + w.map[family].name
              : recruits.length
                ? "Choose a champion"
                : threatened !== undefined
                  ? "Day " + day + " · " + w.map[threatened].name
                  : "Next toll · Day " + day}
          </em>
        </span>
        <Flame size={15} />
        {lights(b)}/3 <Users size={15} />
        {Math.min(2, b.rescued.length)}/2
      </button>
      <dialog className="bellCouncil" ref={modal} aria-label="The buried bell">
        <div className="bellHero">
          <div style={bellPainting(0)} />
          <button
            className="bellExit"
            aria-label="Close bell council"
            onClick={() => modal.current?.close()}
          >
            <X />
          </button>
          <div>
            <small>Blackwood · Day {w.day}</small>
            <h2>The buried bell</h2>
          </div>
        </div>
        <div className="bellBody">
          {family !== undefined && (
            <section className="bellOath">
              <div style={bellPainting(1)} className="bellStrip" />
              <h3>Families of {w.map[family].name}</h3>
              <p>
                Your active company is escorting the survivors. Reach Briarwatch
                or light a sanctuary to shelter them and collect 100 gems. A
                defeat sends them back to the village.
              </p>
              <div className="bellPins">
                {shelter.map((i) => pin(i, "Take shelter"))}
              </div>
            </section>
          )}
          <div className="bellForecast">
            <Bell />
            <div>
              <strong>Next toll · Day {day}</strong>
              <p>
                Every fifth dawn the Dread King raises the fallen at an empty
                camp, shrine or ruin. The risen supply his parish. Occupy the
                site at dawn to prevent a rising or light its sanctuary to
                banish them.
              </p>
              {threatened !== undefined ? (
                <p>
                  First in line · {w.map[threatened].name} in the parish of{" "}
                  {w.map[districtFire(w, threatened)!].name}.
                </p>
              ) : (
                <p>No unguarded graves in reach.</p>
              )}
            </div>
          </div>
          {(b.risen.length > 0 || threatened !== undefined) && (
            <div className="bellPins">
              {threatened !== undefined && pin(threatened, "At risk")}
              {b.risen.map((i) =>
                pin(
                  i,
                  "Risen · " + w.map[districtFire(w, i)!].name + " parish",
                ),
              )}
            </div>
          )}
          <div className="bellRoutes">
            <section>
              <div style={bellPainting(2)} className="bellStrip" />
              <h3>Break the curse</h3>
              <p>
                Light the three sanctuaries. Learn one verse in each parish by
                clearing any of its ruins. Then face the king’s echo at{" "}
                {w.map[b.source].name}. You can leave his castle standing.
              </p>
              <strong>
                Verses {verses.size}/3 · Flames {lights(b)}/3
              </strong>
              <div className="bellPins">
                {b.shrines.map((i) =>
                  pin(
                    i,
                    b.fires[i] === "shadow"
                      ? "Borrowed fire"
                      : b.fires[i]
                        ? "Dawn flame"
                        : "Light sanctuary",
                    !!b.fires[i],
                  ),
                )}
                {pin(b.source, "Bell · Level " + bellLevel(w), false)}
                {(b.verses ?? createBells(w.map).verses).map((i, k) =>
                  pin(
                    i,
                    w.map[b.shrines[k]].name + " verse",
                    verses.has(b.shrines[k]),
                  ),
                )}
              </div>
            </section>
            <section>
              <div style={bellPainting(3)} className="bellStrip" />
              <h3>Storm Briar Hold</h3>
              <p>
                Escort two villages to Briarwatch or a lit sanctuary. Choose a
                champion. The survivors grant Defense up and Regeneration for
                two turns and restore 12% HP per village at the breach (up to
                48%). The first two villages each send archers to Briarwatch.
              </p>
              <strong>
                Families {progress(b.rescued.length, 2)} · Ruins{" "}
                {progress(p.seals.length, 3)} · Estates{" "}
                {progress(holdings(w, 0), 5)} · Wins{" "}
                {progress(p.wins, siegeWins(w, 0))}
              </strong>
              <div className="bellPins">
                {pin(home[1], ready(w, 0) ? "Ready to siege" : "Siege locked")}
                {villages.map((i) =>
                  pin(
                    i,
                    b.rescued.includes(i)
                      ? "Evacuated"
                      : Object.values(b.escorts ?? {}).includes(i)
                        ? "En route"
                        : w.map[i].owner === 0
                          ? "Evacuate"
                          : "Secure village",
                    b.rescued.includes(i),
                  ),
                )}
              </div>
            </section>
          </div>
          {!!verses.size && (
            <section className="bellVerse">
              <h3>The ferryman’s song</h3>
              {b.shrines.map((id, k) => (
                <p key={id}>
                  {verses.has(id) ? (
                    lullaby[k]
                  ) : (
                    <em>{w.map[id].name} · Verse missing</em>
                  )}
                </p>
              ))}
              {verses.size === 3 && (
                <strong>
                  Osric shakes his head. “She always sang ‘seven and a half’.
                  This voice knows the words too well.”
                </strong>
              )}
            </section>
          )}
          {b.rescued.length > 0 && (
            <strong>
              Survivor aid · {survivorAid(w)}% HP at the breach.{" "}
              {Math.min(2, b.rescued.length)} extra{" "}
              {b.rescued.length === 1 ? "watch" : "watches"} at Briarwatch.
            </strong>
          )}
          {!!debt(b) && (
            <p className="bellDebt">
              Borrowed fire · {b.charges} battles left. The king gains Attack up
              and Speed up for {debt(b)} {debt(b) === 1 ? "turn" : "turns"} at
              the bell or in each battle at Briar Hold.
            </p>
          )}
          {(!!recruits.length || b.champion !== undefined) && (
            <section className="bellOath">
              <div style={bellPainting(1)} className="bellStrip" />
              <h3>The survivors’ oath</h3>
              <p>
                The last cart arrives at dusk. On it lie two swords, wrapped in
                the cloth that once covered the village bell.
              </p>
              {b.champion !== undefined ? (
                <strong>
                  {b.champion < 0
                    ? "Training granted"
                    : names[b.champion] +
                      " guards the caravan. " +
                      oathBenefit(b.champion) +
                      " Lasts two turns."}
                </strong>
              ) : (
                <>
                  <p>
                    Choose one reward. A knight joins your reserves with 85% of
                    your party’s median XP.
                  </p>
                  {recruits.map((id) => (
                    <button
                      className="bellRecruit"
                      key={id}
                      onClick={() => edit((next) => swearChampion(next, id))}
                    >
                      {id < 0 ? (
                        "Train the survivors · +800 training XP"
                      ) : (
                        <>
                          <Face id={id} />
                          <span>
                            <b>Recruit {names[id]}</b>
                            <em>{oathBenefit(id)} Lasts two turns.</em>
                            <em>
                              {id === 10
                                ? "“I kept their names. Give me the road.”"
                                : "“They held their lamps up until we crossed.”"}
                            </em>
                          </span>
                        </>
                      )}
                    </button>
                  ))}
                </>
              )}
            </section>
          )}
        </div>
        <button className="bellReturn" onClick={() => modal.current?.close()}>
          Return to map
        </button>
      </dialog>
    </>
  );
}
export function AtBell({
  w,
  selected: id,
  edit,
  locate,
}: Props & { selected: number }) {
  const b = w.bells!;
  const v = w.map[id],
    p = w.sides[0];
  if (!v) return null;
  const here = p.position === id;
  const shrine = b.shrines.includes(id),
    source = b.source === id,
    village = v.kind === "V";
  const risen = b.risen.includes(id),
    risk = b.graves.includes(id);
  const ruin = v.kind === "R",
    family = escorting(w),
    convoy = Object.entries(b.escorts ?? {}).find(
      ([, village]) => village === id,
    );
  if (!shrine && !village && !ruin && !risen && !risk) return null;
  const fire = b.fires[id];
  const ward = districtFire(w, id)!;
  const clear = v.next > w.day && !risen && w.portents?.boss?.at !== id;
  return (
    <section className="bellSite" aria-label="Blackwood story">
      <div
        className="bellStrip"
        style={bellPainting(village ? 1 : shrine ? 2 : 0)}
      />
      {(risen || risk) && (
        <div className="bellRisk">
          <b>
            {risen
              ? "The risen · Shield for two turns"
              : "Unquiet graves · Next toll on day " + nextToll(w)}
          </b>
          {ward !== id && (
            <button onClick={() => locate(ward)}>
              Light {w.map[ward].name} to banish them <ChevronRight size={14} />
            </button>
          )}
        </div>
      )}
      {ruin && (
        <strong>
          {w.map[ward].name} parish ·{" "}
          {learned(w).has(ward)
            ? "Verse learned"
            : "Clear a ruin here for the verse"}
        </strong>
      )}
      {shrine && (
        <>
          <h3>
            {fire
              ? fire === "shadow"
                ? "Borrowed fire"
                : "Dawn flame"
              : "Unlit sanctuary"}
          </h3>
          {fire ? (
            <p>
              This parish is safe from the bell.
              {fire === "dawn"
                ? " Your companies can travel without foraging."
                : ""}
            </p>
          ) : !here || !clear ? (
            <p>
              Bring a company here after clearing the shrine. A flame protects
              this parish, shelters families and banishes its risen.
            </p>
          ) : (
            <>
              <p>
                The keeper holds out two wicks. Both protect this parish for the
                rest of the war.
              </p>
              <button
                className="bellChoice"
                onClick={() => edit((n) => fireShrine(n, id, "dawn"))}
              >
                <b>Light the dawn flame</b>
                <em>Feed your army throughout this parish. No debt.</em>
              </button>
              <button
                className="bellChoice shadow"
                onClick={() => edit((n) => fireShrine(n, id, "shadow"))}
              >
                <b>Borrow the king’s fire</b>
                <em>
                  Attack up and Crit up for two turns in three road battles. The
                  king gains an extra turn of Attack up and Speed up in each
                  finale fight.
                </em>
              </button>
            </>
          )}
        </>
      )}
      {village &&
        (b.rescued.includes(id) ? (
          <strong>Families safe · {b.rescued.length} evacuated</strong>
        ) : convoy || family !== undefined ? (
          <>
            <b>
              {convoy
                ? "Company " +
                  (Number(convoy[0]) + 1) +
                  " is escorting these families."
                : "Shelter the families of " + w.map[family!].name + " first."}
            </b>
            <p>
              Reach Briarwatch or a lit sanctuary. If defeated, the families
              return to their village.
            </p>
            <button className="bellChoice" onClick={() => locate(home[0])}>
              Show Briarwatch
            </button>
          </>
        ) : here && v.owner === 0 ? (
          <button
            className="bellChoice"
            onClick={() => edit((n) => rescueVillage(n, id))}
          >
            <b>Escort families</b>
            <em>
              Reach Briarwatch or a lit sanctuary for 100 gems. Defeat sends the
              families home.
            </em>
          </button>
        ) : (
          <p>
            Bring your company here and hold the village to evacuate the
            families.
          </p>
        ))}
      {source && (
        <>
          <h3>The buried bell</h3>
          <p>
            Sanctuaries {lights(b)}/3 · Verses {learned(w).size}/3
          </p>
          <div className="faces">
            {bellGuard.map((i, k) => (
              <Face key={k} id={i} />
            ))}
          </div>
          <p>
            Level {bellLevel(w)} ·{" "}
            {debt(b)
              ? debt(b) +
                (debt(b) === 1 ? " turn" : " turns") +
                " of enemy Attack up and Speed up"
              : "No debt to the king"}
          </p>
          {here && clear && lights(b) === 3 && learned(w).size === 3 ? (
            <button
              className="primary"
              disabled={!!dominionNeed(w)}
              onClick={() => edit((n) => challengeBell(n))}
            >
              {dominionNeed(w) ?? "Fight the king’s echo"}
            </button>
          ) : (
            <p>
              Clear the ruins and lead a company here with all three flames and
              verses to end the war.
            </p>
          )}
        </>
      )}
    </section>
  );
}
