import { roadSeals } from "./capital";
import { RecipeFind } from "../RuneBench";
import { gemHint } from "../builds";
import { WarNews, Reckoning } from "./WarNews";
import { newCampaign } from "./grandKingdoms";
import { crises, activeCrisis, estateChange } from "./crises";
import { duelLog } from "./feuds";
import { lostBanner, banners } from "./lostBanners";
import { accordWins, campaignFor } from "./counterclaim";
import {
  RivalCouncil,
  ReignOrders,
  summaryOf,
  WesternThreat,
} from "./SecondReign";
import { FrontierPanel, frontierWatch } from "./FrontierPanel";
import { siegeHealth, baseForce } from "./citadels";
import { RailBook, DeepRails } from "./DeepRails";
import { AtAsh, CinderCouncil } from "./CinderCouncil";
import {
  broken,
  muster as voicesNeeded,
  domination,
  clans,
  wind,
} from "./cinder";
import { unionsReady, secured, quota, royalForge } from "./karth";
import { AtGrove, HouseCouncil } from "./HouseCouncil";
import { pledged, cuts, hasFoothold, palaceAccess } from "./emerald";
import { WinterWatch, AtPass } from "./WinterWatch";
import {
  iceWarning,
  winterAid,
  sentSignal,
  watchEnd,
  campStatus,
  campDay,
  nextExposure,
  openPass,
  gateExposed,
  switchDay,
  occupiedValleys,
} from "./winter";
import { survivorAid } from "./blackwood";
import { AtBell, BellCouncil } from "./BellCouncil";
import { Forage } from "./Forage";
import { FieldReport, Pursuit, Readiness } from "./Pursuit";
import { allowsRally } from "./rally";
import { RallyPanel } from "./RallyPanel";
import { rallyOrder, rallyBenefits } from "./rally";
import { delegates } from "./crown";
import { campHealing } from "./relief";
import { Courier, Dispatches } from "./Dispatches";
import { TurnBanner } from "./TurnBanner";
import { localYield } from "./supply";
import { BuildingArt } from "./BuildingArt";
import {
  castleTown,
  gateStats,
  charters,
  hasBranch,
  specializeTown,
  strongholds,
} from "./citadels";
import "./citadels.css";
import { CampaignPlan } from "./CampaignPlan";
import { Formation } from "./Formation";
import { DiplomacyPanel } from "./DiplomacyPanel";
import { envoy, flag, nameOf, pact, protectedSite } from "./diplomacy";
import { GrandUnderkeep, RoadSign } from "./GrandUnderkeep";
import { expanded } from "./underroads";
import { SeedLabel, Underkeep } from "./Underkeep";
import { entrance, descend } from "./depths";
import { TalesPanel } from "./TalesPanel";
import { season, siteBoss } from "./tales";
import { LegacyPanel, CommanderOrder } from "./LegacyPanel";
import { legends } from "./legacy";
import {
  keepId,
  buildingLevel,
  keepTier,
  project,
  tiers,
  tierNames,
  finishedAtTier,
  keepPlan,
  injuryPenalty,
} from "./town";

import { useEffect, useRef, useState } from "react";
import { startInValley } from "../graphics";
import {
  ArrowLeft,
  Castle,
  Crown,
  ScrollText,
  Sparkles,
  Map,
  Users,
  Flag,
  Compass,
  Handshake,
  Gem,
  Coins,
  Trees,
  Hammer,
  Mountain,
  X,
  ChevronRight,
  Sun,
  Swords,
  BookOpen,
} from "lucide-react";
import {
  breakout,
  cutRoads,
  reliefAtRisk,
  villageWatch,
  imported,
} from "./relief";
import {
  SiegeForecast,
  SignalReport,
  CrownProgress,
  CrownPanel,
  PeaceConference,
} from "./CrownPanel";
import { CompareOutfits, PrepareCompany } from "./OutfitPanel";
import { CommissionPrize } from "./MasterHunt";
import type { Commission } from "./commission";
import { checkedStop, type Cover } from "./exposure";
import { GearHunts, ReplaySite } from "./GearHunts";
import { ParleyPanel } from "./Parley";
import { TavernPanel } from "./TavernPanel";
import { MusterRoll, RecruitOrders } from "./MusterRoll";
import { GarethCourt, GarethNotice } from "./GarethCourt";
import { garethAvailable } from "./gareth";
import { RowanCourt, OakNotice } from "./RowanCourt";
import { oakAvailable, blockade, companyStop, hospitalReady } from "./rowan";
import { Treasure } from "./TreasureCard";
import { Story, StoryShelf, unlocked } from "./Story";
import {
  chapters,
  fresh,
  highestLevelFirst,
  guaranteedTreasure,
  knightLevel,
  names,
  numerals,
  scenery,
} from "../game";
import { readKingdoms, writeKingdoms, pendingSaves } from "../storage";
import { VersionNotice } from "../VersionNotice";
import { maxRounds, type LiveBattle } from "../combat";
import { Company } from "../Company";
import { hpLoss, recoveryDay } from "./injuries";
import { Commands, Council } from "./Command";
import {
  armies,
  companyLimit,
  activeId,
  companyAt,
  deployedElsewhere,
  reserves,
  selectArmy,
  muster,
} from "./armies";
import { laborCost, hireBuilders } from "./world";
import { FieldOrders } from "./FieldOrders";
import { hidden } from "./warfare";
import { WonderClock } from "./WonderPanel";
import { classicWar, wonderOf } from "./wonders";
import { vowPreview } from "./oaths";
import { OathCourt } from "./OathCourt";
import { OrderHall } from "./OrderHall";
import { RealmCouncil } from "./RealmCouncil";
import { houses, readSociety } from "./economy";
import { recallToCastle, usePower } from "./world";
import { Party } from "../Party";
import { Gallery } from "../Gallery";
import { Summon } from "../Collection";
import { boutsLeft, enterTrial, restriction } from "./trials";
import { adventure } from "./campaignStories";
import { acclamation } from "./crowd";
import { RenownPanel, BorderOpening } from "./RenownPanel";
import {
  barred,
  district,
  regions,
  thresholds,
  updateBorders,
  reputation,
} from "./renown";
import { Battle } from "../Battle";
import { Report } from "../Report";
import { useAutoBattle, AutoBattle } from "../AutoBattle";
import { Face, Item, type Update } from "../ui";
import { home, objective, sites, production, weekly } from "./realms";
import {
  postGuards,
  swapCompanies,
  gateTeam,
  matchesMilitia,
  siteAt,
  navigation,
  left,
  locationName,
  approach,
  foes,
  encounterAt,
  difficulty,
  sight,
  rewards,
  scoutClash,
  battleTitle,
  emptyBook,
  recordWin,
  honours,
  week,
  holdings,
  fieldAttrition,
  daily,
  supplies,
  keepRelief,
  emergencyQuote,
  hireRelief,
  makeBattle,
  finishBattle,
  build,
  buildings,
  canBuild,
  siegeWins,
  ready,
  catchUp,
  observed,
  wounded,
  turnSteps,
  type TurnStep,
  allowance,
  march,
  type World,
  type Chronicle,
  type Spoils,
} from "./world";
import { ValleyMap } from "./ValleyMap";
import { Atlas, type Journey } from "./Atlas";
import { DistrictChoice } from "./DistrictChoice";
import { CastleView } from "./CastleView";
import { WorkshopBook } from "./Workshop";
import { CityOrders, BuilderGuild } from "./CityOrders";
import type { CityPlan } from "./cityPlan";
import "./kingdom.css";
import { halls, spoils } from "../modes";
import { sets, gearName } from "../game";
import { InspectTreasure, PrepareTreasure } from "../Hoard";
import { boardFor, hallIndex } from "./land";

import { AtEstate, RegionBook, RegionEnding } from "./ValleyBook";
import { readyLetter, royalPost } from "./letters";
import { FavourPreview } from "./LetterPage";
import { stories, optionsFor } from "./valleys";
import { AtCrossroads, RoadStories } from "./RoadStories";
import { ShortAdventures } from "./ShortAdventures";
import { CampaignMap, remember } from "./CampaignMap";
export function Kingdoms({
  leave,
  quick = false,
}: {
  leave: () => void;
  quick?: boolean;
}) {
  const [book, setBook] = useState<Chronicle>();
  const [active, play] = useState<number>();
  const [error, warn] = useState("");
  const [short, showShort] = useState(false);
  const [gallery, browse] = useState(false);
  const [library, browseDynasty] = useState(false);
  useEffect(() => {
    let alive = true;
    readKingdoms()
      .then((s) => {
        if (!alive) return;
        const next = s ?? emptyBook();
        if (quick) {
          const chosen = next.last ?? 0;
          const current = next.games[chosen];
          if (
            !current ||
            current.winner === undefined ||
            current.road?.terms === "unsigned"
          ) {
            store(
              remember(
                next,
                current ?? {
                  ...newCampaign(chosen, "grand", false),
                  seenScenes: [],
                },
              ),
            );
            play(chosen);
            return;
          }
        }
        setBook(next);
      })
      .catch((e) => warn(e.message));
    return () => {
      alive = false;
    };
  }, []);
  function store(s: Chronicle) {
    if (error) return;
    const visited = Object.values(s.games).flatMap(
      (w) => w.sides[0].save.roster,
    );
    s.discovered = [...new Set([...s.discovered, ...visited])];
    setBook(s);
    writeKingdoms(s).catch((e) => warn(e.message));
  }
  if (error)
    return (
      <main className="realmError">
        <h2>Kingdom save unavailable</h2>
        <p role="alert">{error}</p>
        <button className="secondary" onClick={() => location.reload()}>
          Reload
        </button>
      </main>
    );
  if (!book)
    return <div className="realmError">Opening the royal archives…</div>;
  if (short)
    return (
      <ShortAdventures
        book={book}
        store={store}
        back={() => showShort(false)}
      />
    );
  if (gallery)
    return (
      <div className="titleGallery">
        <button className="link" onClick={() => browse(false)}>
          <ArrowLeft /> Kingdoms
        </button>
        <Gallery save={{ ...fresh(), roster: book.discovered }} />
        <VersionNotice />
      </div>
    );
  if (active !== undefined) {
    const world = book.games[active];
    return (
      <Realm
        key={active}
        w={world}
        back={() => play(undefined)}
        openDynasty={() => {
          browseDynasty(true);
          play(undefined);
        }}
        commit={(next) => {
          const s = {
            ...remember(book, next),
            records: { ...book.records },
          };
          if (world.winner === undefined) recordWin(s, next);
          if (
            world.road?.terms === "unsigned" &&
            next.winner === 0 &&
            next.road?.terms &&
            next.road.terms !== "unsigned"
          ) {
            s.treaty = next.road.terms;
            const record = s.records[next.chapter];
            if (record)
              s.records[next.chapter] = {
                ...record,
                honours: [
                  ...new Set([...(record.honours ?? []), ...honours(next)]),
                ],
              };
          }
          store(s);
        }}
      />
    );
  }
  return (
    <>
      <CampaignMap
        library={library}
        browse={browseDynasty}
        book={book}
        addBookmark={(entry) =>
          store({ ...book, archives: [entry, ...(book.archives ?? [])] })
        }
        gallery={() => browse(true)}
        adventures={() => showShort(true)}
        open={(s, id) => {
          store(s);
          play(id);
        }}
        leave={() =>
          void pendingSaves()
            .then(leave)
            .catch((e) => warn(e.message))
        }
      />
      <VersionNotice />
    </>
  );
}
type Edit = (fn: (w: World) => void) => void;
const tabs = [
  ["Map", Map],
  ["Castle", Castle],
  ["Realm", Crown],
  ["Knights", Users],
  ["Summon", Sparkles],
  ["Chronicle", ScrollText],
] as const;
export function Realm({
  trial = false,
  river,
  w,
  commit,
  back,
  openDynasty,
}: {
  trial?: boolean;
  river?: import("./riverTrial").TrialBuilder;
  openDynasty: () => void;
  w: World;
  commit: (world: World) => void;
  back: () => void;
}) {
  const c = campaignFor(w),
    p = w.sides[0],
    save = p.save.away
      ? {
          ...p.save,
          roster: p.save.roster.filter((id) => !p.save.away!.includes(id)),
        }
      : p.save;
  const [oak, petition] = useState(trial && w.chapter === 0);
  const [gareth, summonGareth] = useState(trial && w.chapter === 2);
  const [tab, go] = useState<string>("Map");
  const [embassy, prioritize] = useState<number>();
  const [inspectGate, openGate] = useState(false);
  const [selected, select] = useState(p.destination ?? p.position);
  const [recenter, center] = useState(0);
  const [recall, askRecall] = useState<World>();
  const healing = recoveryDay(p);
  const penalty = healing
    ? "Defeat · −50% MP · −" +
      Math.max(...save.team.map((id) => hpLoss(p, id, w.day))) +
      "% HP for defeated knights · Full strength day " +
      healing
    : "";
  const noRecall = w.reign?.trials.includes("foot");
  const spentRecall = p.recalledWeek === week(w);
  const [knight, choose] = useState(save.team[0]);
  const [inventory, gear] = useState(false);
  const [item, showItem] = useState("");
  const [party, pick] = useState(false);
  const [recruit, deploy] = useState<number>();
  const assign = w.grand
    ? (id: number) => (reserves(p).includes(id) ? () => deploy(id) : undefined)
    : undefined;
  const [council, showCouncil] = useState<boolean | "counter">(false);
  function takeCommand(next: World) {
    const lord = next.sides[0];
    showCouncil(false);
    choose(lord.save.team[0]);
    navigate("Map");
    center((n) => n + 1);
    done(next);
    if (council === "counter") select(selected);
  }
  function lead(id: number) {
    const next = structuredClone(w);
    if (selectArmy(next, 0, id)) takeCommand(next);
  }
  const [result, end] = useState<{
    fight: LiveBattle;
    reward?: Spoils;
    gained?: number;
    hunt?: number;
    clash?: number;
    crisis?: number;
    replay?: boolean;
    commission?: Commission;
    rematch?: boolean;
    title: string;
  }>();
  const control = useAutoBattle();
  const post = royalPost(w);
  const ChapterPanel = w.cinder
    ? CinderCouncil
    : w.karth
      ? RailBook
      : w.emerald
        ? HouseCouncil
        : w.winter
          ? WinterWatch
          : BellCouncil;
  const edit: Edit = (fn) => {
    const next = structuredClone(w);
    fn(next);
    updateBorders(next, 0);
    commit(next);
  };
  const update: Update = (fn) =>
    edit((next) => {
      const player = next.sides[0],
        previous = [...player.save.roster];
      fn(player.save);
      catchUp(player, previous, next, "summon");
    });
  // Reading either council should preserve the current 3D camera and buffers.
  // Any world edit invalidates the scene before another frame is shown.
  const [parked, park] = useState<World>();
  useEffect(() => {
    if (parked && w !== parked) park(undefined);
  }, [w, parked]);
  function navigate(t: string, court?: number) {
    const reading = t === "Realm" || t === "Diplomacy";
    park(reading && valley && (tab === "Map" || parked === w) ? w : undefined);
    openGate(false);
    changePlan(undefined);
    prioritize(court);
    go(t);
    showItem("");
    gear(false);
  }
  function locateWonder(at: number) {
    navigate("Map");
    select(at);
    center((n) => n + 1);
  }
  function selectLocation(id: number) {
    select(id);
    if (id === p.position && p.destination !== undefined) {
      edit((next) => {
        delete next.sides[0].destination;
      });
    }
  }
  const [plan, changePlan] = useState<CityPlan>();
  const [valley, setValley] = useState(
    () => river !== undefined || (!trial && startInValley()),
  );
  const MapView = valley ? ValleyMap : Atlas;
  const renownPage = useRef<((i: number) => void) | null>(null);
  const [journey, ride] = useState<
    Journey & { contact?: number; sheltered?: boolean }
  >();
  const [halt, setHalt] = useState<number>();
  const warning = useRef<HTMLDivElement>(null);
  const [treasure, reveal] = useState<string>();
  useEffect(() => {
    if (!treasure) return;
    const timer = setTimeout(() => reveal(undefined), 3500);
    return () => clearTimeout(timer);
  }, [treasure]);
  function done(next: World) {
    const who = next.sides[0];
    if (next.opened?.length) {
      const wind =
        who.save.runeBook?.includes("wind") &&
        !p.save.runeBook?.includes("wind");
      reveal(
        next.opened.map((o) => o.prize).join(" · ") +
          (wind ? " · Windrunner recipe · Forge → Runes" : ""),
      );
      delete next.opened;
    }
    const contact = journey?.next === next ? journey.contact : undefined;
    setHalt(contact);
    select(
      contact ??
        (journey?.next === next && journey.sheltered
          ? who.position
          : (who.destination ?? who.position)),
    );
    ride(undefined);
    commit(next);
  }
  function order(to: number, cover?: Cover) {
    if (journey || turn) return;
    const nav = navigation(w, 0);
    const stop = cover
      ? checkedStop(w, nav, to, cover)
      : nav.plan(to)?.today.at(-1);
    if (stop === undefined) return;
    const next = structuredClone(w),
      steps = [p.position];
    let contact: number | undefined;
    if (
      !march(next, 0, stop, steps, (at) => {
        contact = at;
      })
    )
      return;
    if (
      !cover?.withdraw &&
      (stop !== to || contact !== undefined) &&
      !next.pending
    )
      next.sides[0].destination = to;
    else delete next.sides[0].destination;
    ride({ side: 0, steps, next, contact, sheltered: !!cover });
  }
  type TurnSession = {
    next: World;
    steps: Generator<TurnStep>;
    phase: TurnStep;
  };
  const [turn, setTurn] = useState<TurnSession>();
  const planning =
    valley && tab === "Map" && !journey && !turn ? plan : undefined;
  function endTurn() {
    if (journey || turn) return;
    const next = structuredClone(w),
      steps = turnSteps(next);
    const first = steps.next();
    if (!first.done) setTurn({ next, steps, phase: first.value });
  }
  function advanceTurn(session: TurnSession) {
    const { next, steps } = session;
    for (let item = steps.next(); !item.done; item = steps.next()) {
      const phase = item.value;
      if (phase.travel) {
        if (tab !== "Map") continue;
        // Never connect separate glimpses of an enemy through the fog.
        const visible: number[] = [];
        for (const at of phase.travel) {
          if (observed(w, 0, at)) visible.push(at);
          else if (visible.length > 1) break;
          else visible.length = 0;
        }
        if (visible.length < 2) continue;
        ride({ side: 1, steps: visible, next });
      }
      setTurn({ next, steps, phase });
      return;
    }
    setTurn(undefined);
    done(next);
  }
  useEffect(() => {
    if (!turn || journey) return;
    const timer = setTimeout(
      () => advanceTurn(turn),
      turn.phase.rail || turn.phase.ash
        ? 1250
        : turn.phase.side === 1
          ? 410
          : 345,
    );
    return () => clearTimeout(timer);
  }, [turn, journey]);

  const pending = w.pending;
  if (result) {
    const reward = result.reward;
    const loot = save.gear.find((g) => g.id === reward?.item);
    const hoard = save.gear.find((g) => g.id === reward?.hoard);
    const jewel = save.gear.find((g) => g.id === reward?.jewel);
    const prize =
      result.commission?.kind === "jewel" ? jewel : (hoard ?? jewel);
    const focused = result.commission?.kind === "jewel" ? jewel : loot;
    return (
      <div
        className="game warSession"
        style={{ backgroundImage: "url(/" + scenery[w.chapter] + ".webp)" }}
      >
        <div className="veil">
          <div
            className="panel detail result"
            role="dialog"
            aria-label="Battle results"
          >
            <small>{result.title}</small>
            <h1>{result.fight.won ? "Victory" : "Defeat"}</h1>
            {result.fight.frames.at(-1)?.held && (
              <p>{result.fight.frames.at(-1)!.log}</p>
            )}
            {result.commission && focused && (
              <CommissionPrize order={result.commission} item={focused} />
            )}
            {prize && (prize.treasure || prize.jewel) && (
              <section className="vaultDrop">
                <small>
                  {prize.jewel
                    ? "Jewellery"
                    : result.fight.vault
                      ? "Ashwing’s hoard"
                      : "Dungeon relic"}
                </small>
                <h2>{gearName(prize)}</h2>
                <InspectTreasure
                  id={prize.treasure ?? prize.jewel!}
                  regalia={prize.regalia}
                  discovery
                />
              </section>
            )}
            {p.society?.bond &&
              (!p.society.bond.choice ||
                p.society.bond.day === w.day ||
                result.rematch) &&
              !pending &&
              w.winner === undefined && <OathCourt w={w} edit={edit} />}
            <Report fight={result.fight} />
            {pending?.breach && (
              <p className="risk">
                {pending.attacker ? "Rival" : "Your"} assault ·{" "}
                {pending.breach.health.filter(Boolean).length}/4 standing ·{" "}
                {pending.breach.health
                  .map((f) =>
                    f ? Math.max(1, Math.round(f * 100)) + "%" : "fallen",
                  )
                  .join(" · ")}
                <br />
                {w.cinder
                  ? "Clan medics restore 25% HP after the breach."
                  : w.karth
                    ? "Forge medics restore 25% HP after the breach."
                    : winterAid(w) && pending.attacker === 0
                      ? "Firekeepers restore " +
                        winterAid(w) +
                        "% HP after the breach."
                      : w.bells && pending.attacker === 0
                        ? "Survivors restore " +
                          survivorAid(w) +
                          "% HP after the breach."
                        : pending.breach.camp === undefined
                          ? "No siege camp. Gate losses carry into the keep."
                          : "Treated by surgeons from " +
                            w.map[pending.breach.camp].name +
                            " (+" +
                            campHealing +
                            "% HP)."}
              </p>
            )}
            {pending?.breach && (
              <Readiness
                w={w}
                atBreach
                side={pending.attacker ? 0 : 1}
                team={w.sides[pending.attacker ? 0 : 1].save.team}
              />
            )}
            {pending?.breach && !emergencyQuote(w) && (
              <ReliefReport w={w} side={pending.attacker ? 0 : 1} breach />
            )}
            <ParleyPanel w={w} edit={edit} />
            {reward && result.fight.won ? (
              <>
                <strong>
                  {!result.replay && (
                    <>
                      +{reward.gold} gold · +{reward.gems} gems ·{" "}
                    </>
                  )}
                  +{reward.ore} ore · +{reward.xp} XP
                </strong>
                {!!result.gained && (
                  <p className="warGain">+{result.gained} reputation</p>
                )}
                {reward.recipe && <RecipeFind pattern={reward.recipe} />}
                {reward.skillGem && (
                  <p className="warGain">
                    ◆ {reward.skillGem} · Rare skill gem · Socket in Mastery
                  </p>
                )}
                {reward.awakened?.map((name) => (
                  <p className="warGain" key={name}>
                    {name} awakened
                  </p>
                ))}
                {reward.honour && <p className="warGain">{reward.honour}</p>}
                {save.roster.some(
                  (id) =>
                    save.service?.[id]?.wins === 2 &&
                    save.service[id].path === undefined,
                ) && (
                  <p>
                    Promotion available in Knights → Legacy ·{" "}
                    {save.roster
                      .filter(
                        (id) =>
                          save.service?.[id]?.wins === 2 &&
                          save.service[id].path === undefined,
                      )
                      .map((id) => names[id])
                      .join(", ")}
                  </p>
                )}
                {reward.relic !== undefined && (
                  <p>
                    Legendary artifact · {legends[reward.relic].name} · Equip in
                    Knights → Legacy
                  </p>
                )}
                {[loot, hoard, jewel].map(
                  (item) =>
                    item && (
                      <Treasure
                        key={item.id}
                        g={item}
                        preferred={
                          item.id === loot?.id &&
                          result.commission?.kind === "weapon"
                            ? result.commission.knight
                            : undefined
                        }
                        featured={item.id === prize?.id}
                        save={save}
                        update={
                          pending || w.depths?.party || w.winner !== undefined
                            ? undefined
                            : update
                        }
                      />
                    ),
                )}
                {!!reward.captured?.length && (
                  <details className="capturedLoot" open>
                    <summary>
                      Captured from the rival · {reward.captured.length} items
                    </summary>
                    <div>
                      {save.gear
                        .filter((g) => reward.captured?.includes(g.id))
                        .map((g) => (
                          <Item key={g.id} g={g} />
                        ))}
                    </div>
                  </details>
                )}
              </>
            ) : (
              <p>
                {result.crisis
                  ? "The expedition failed. Your company stayed in place and has used its dispatch."
                  : result.commission
                    ? "Focused hunt lost. Your company stayed in place. Both attack points are spent."
                    : result.replay
                      ? "Gear hunt lost. Your company stayed in place. The attack point is spent."
                      : w.winner !== undefined && w.winner >= 2
                        ? nameOf(w, w.winner) +
                          (w.wonder?.complete
                            ? " completed the " + wonderOf(w, w.winner)[0] + "."
                            : " has claimed the frontier.")
                        : w.winner === 1
                          ? w.wonder?.complete
                            ? "The rival completed the " +
                              wonderOf(w, 1)[0] +
                              "."
                            : w.marches?.winner === 1
                              ? "Four frontier keeps have sworn to your rival."
                              : w.road?.ending === "Surrender"
                                ? "Your relief company has fallen. Ironhold surrenders."
                                : w.road?.ending === "Coronation"
                                  ? "The council has crowned your rival."
                                  : "The rival army has claimed your capital."
                          : pending?.type === "last"
                            ? "The gates have fallen. Your marching party returns to defend the keep."
                            : reward?.routed
                              ? (reward.routed.regroup
                                  ? "Two field defeats in seven days. Your company regrouped at "
                                  : "Your company fell back to ") +
                                w.map[reward.routed.at].name +
                                "." +
                                (reward.routed.lost
                                  ? " Gear lost · " +
                                    reward.routed.lost +
                                    " · Replacements fitted · " +
                                    reward.routed.fitted +
                                    "."
                                  : "") +
                                (p.nextRally && p.nextRally > w.day
                                  ? " The next rally is available on day " +
                                    p.nextRally +
                                    "."
                                  : "")
                              : "Your company retreats to the capital. The fallen will recover."}
              </p>
            )}
            {!result.fight.won && healing > 0 && (
              <p className="risk">{penalty}</p>
            )}
            {result.clash !== undefined && (
              <FieldReport w={w} at={result.clash} />
            )}
            {reward?.routed && <RallyPanel w={w} edit={edit} />}
            {reward?.routed && result.clash !== undefined && (
              <Pursuit
                w={w}
                at={result.clash}
                focus={(id) => {
                  end(undefined);
                  lead(id);
                  select(result.clash!);
                }}
              />
            )}
            {result.hunt !== undefined &&
              !pending &&
              w.winner === undefined && (
                <ReplaySite
                  w={w}
                  at={result.hunt}
                  apply={(next) => {
                    end(undefined);
                    commit(next);
                  }}
                />
              )}
            {result.fight.venue === 1 &&
              w.renown &&
              !restriction(w, 0, 1) &&
              w.renown[0].opened.length === (w.renown[0].announced ?? 1) && (
                <button
                  className="secondary"
                  onClick={() => {
                    const next = structuredClone(w);
                    if (enterTrial(next, 0, 1)) {
                      end(undefined);
                      commit(next);
                    }
                  }}
                >
                  Challenge rank #{w.renown[0].rank - 1} ·{" "}
                  {boutsLeft(w, w.renown[0])} left today
                </button>
              )}
            <button className="primary" onClick={() => end(undefined)}>
              {pending
                ? pending.incoming
                  ? "Defend the border"
                  : pending.attacker === 1
                    ? pending.type === "field"
                      ? "Hold the line"
                      : "Defend the keep"
                    : "Face the defending army"
                : w.winner !== undefined
                  ? w.road?.terms === "unsigned"
                    ? "Negotiate peace"
                    : "End campaign"
                  : river !== undefined && !w.wonder
                    ? "Finish trial"
                    : w.depths?.party
                      ? "Return underground"
                      : "Return to map"}
            </button>
            {!pending && !w.depths?.party && w.winner === undefined && loot && (
              <button
                className="link"
                onClick={() => {
                  end(undefined);
                  go("Knights");
                  gear(true);
                  showItem(loot.id);
                }}
              >
                View in Knights
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }
  const quote = pending?.attacker === 1 ? emergencyQuote(w) : undefined;
  if (quote) {
    const cost = [
      quote.gold && quote.gold + " gold",
      quote.ore && quote.ore + " ore",
    ]
      .filter(Boolean)
      .join(" · ");
    return (
      <div
        className="game warSession"
        style={{ backgroundImage: "url(/" + scenery[w.chapter] + ".webp)" }}
      >
        <div className="veil">
          <section
            className="panel detail result lastStand"
            role="dialog"
            aria-label="Last stand"
          >
            <small>
              {w.map[home[0]].name} · Day {w.day}
            </small>
            <h1>The gate has fallen</h1>
            <div className="faces">
              {quote.routed.map((id) => (
                <Face key={id} id={id} save={save} />
              ))}
            </div>
            <p>
              {quote.routed.map((id) => names[id]).join(", ")} · Still
              recovering from defeat
            </p>
            <div className="keepRelief">
              <header>
                <strong>Call the keep reserve</strong>
                <span>One battle</span>
              </header>
              <div>
                <Castle size={18} />
                <div>
                  <b>Halve the injury penalty</b>
                  <span>
                    {quote.gold ? quote.gold + " gold" : "Town medics · Free"}
                  </span>
                </div>
              </div>
              <div>
                <Hammer size={18} />
                <div>
                  <b>+25% base attack</b>
                  <span>
                    {quote.ore ? quote.ore + " ore" : "Iron reserves · Free"}
                  </span>
                </div>
              </div>
              <footer>
                Linked castle towns and mines send aid for free. Pay for the
                missing services now or keep your treasury for rebuilding.
              </footer>
            </div>
            <p className={quote.affordable ? "" : "risk"}>
              Available · {save.gold.toLocaleString("en")} gold ·{" "}
              {save.ore ?? 0} ore
            </p>
            <button
              className="primary"
              disabled={!quote.affordable}
              onClick={() => edit((next) => hireRelief(next, 0))}
            >
              Call reserves · {cost}
            </button>
            <button
              className="secondary"
              onClick={() =>
                edit((next) => {
                  if (next.pending?.breach)
                    next.pending.breach.emergency = false;
                })
              }
            >
              Defend without spending
            </button>
          </section>
        </div>
      </div>
    );
  }
  if (pending)
    return (
      <WarBattle
        w={w}
        control={control}
        finish={(fight) => {
          const next = structuredClone(w);
          const reward = finishBattle(next, fight);
          const before = p.society?.bond?.rematch,
            after = next.sides[0].society?.bond?.rematch;
          end({
            rematch: !!after && (!before || before.settled !== after.settled),
            fight,
            reward,
            title: battleTitle(w, pending),
            gained:
              next.renown && w.renown
                ? reputation(next.renown[0]) - reputation(w.renown[0])
                : 0,
            clash: pending.type === "field" ? pending.at : undefined,
            crisis: pending.crisis,
            replay: pending.replay,
            commission: pending.commission,
            hunt:
              pending.type === "neutral" &&
              !pending.trial &&
              !pending.crisis &&
              pending.drake === undefined &&
              pending.underground === undefined &&
              next.sides[0].firstClears?.includes(pending.at) &&
              ["D", "F"].includes(siteAt(next, pending.at)?.kind ?? "")
                ? pending.at
                : undefined,
          });
          select(next.sides[0].position);
          commit(next);
        }}
      />
    );
  if (w.depths?.party && w.winner === undefined)
    return w.karth ? (
      <DeepRails
        w={w}
        edit={(change) => {
          const next = structuredClone(w);
          change(next);
          done(next);
        }}
      />
    ) : expanded(w) ? (
      <GrandUnderkeep w={w} apply={done} />
    ) : (
      <Underkeep w={w} apply={done} />
    );
  const hasGareth =
    garethAvailable(w) && w.winner === undefined && !w.depths?.party;
  if (hasGareth && gareth && !journey && !turn)
    return (
      <GarethCourt
        w={w}
        apply={edit}
        close={() => summonGareth(false)}
        exit={trial ? back : undefined}
        locate={(at) => {
          summonGareth(false);
          locateWonder(at);
        }}
      />
    );
  const hasOak = oakAvailable(w) && w.winner === undefined;
  const meeting =
    (selected === w.opening?.mill ||
      (w.oak?.road?.lantern && selected === w.road?.seats[0])) &&
    selected === companyStop(w) &&
    p.position === selected;
  if (
    hasOak &&
    !journey &&
    !turn &&
    (oak ||
      blockade(w) ||
      (w.oak &&
        w.oak.state !== "pledge" &&
        w.oak.state !== "march" &&
        !w.oak.acknowledged))
  ) {
    return (
      <RowanCourt
        w={w}
        apply={commit}
        trial={trial}
        exit={trial ? back : undefined}
        close={() => petition(false)}
        locate={(at) => {
          petition(false);
          locateWonder(at ?? w.opening!.mill);
        }}
      />
    );
  }
  const scene =
    w.seenScenes && unlocked(w).find((i) => !w.seenScenes!.includes(i));
  const cinema = scene !== undefined && !journey && !council && !party && (
    <Story
      key={scene}
      w={w}
      scene={scene}
      close={() =>
        edit((draft) => {
          draft.seenScenes = [...(draft.seenScenes ?? []), scene];
        })
      }
    />
  );
  if (river !== undefined && !w.wonder && w.winner === undefined)
    return (
      <main
        className="warEnd"
        style={{
          backgroundImage:
            "linear-gradient(#06091266,#060912ee),url(/" +
            scenery[0] +
            ".webp)",
        }}
      >
        <Crown size={58} />
        <small>Ironhold · Day {w.day}</small>
        <h1>
          {river === 2
            ? "The Golden Hart’s works have fallen"
            : river === 1
              ? "The rival’s works have fallen"
              : "The works have fallen"}
        </h1>
        <p>
          {w.log.find((line) => line.includes(" is lost.")) ??
            "The estate changed hands before the last dawn."}
        </p>
        <button className="primary" onClick={back}>
          Return to wonders
        </button>
      </main>
    );
  if (w.winner === 0 && w.road?.terms === "unsigned")
    return <PeaceConference w={w} edit={edit} />;
  if (w.winner !== undefined)
    return (
      <main
        className="warEnd"
        style={{
          backgroundImage:
            "linear-gradient(#06091255,#060912ee),url(/" +
            scenery[w.chapter] +
            ".webp)",
        }}
      >
        {cinema}
        <Crown size={58} />
        <small>
          {chapters[w.chapter]} · Day {w.day}
        </small>
        <h1>{w.winner === 0 ? "Kingdom won" : "Kingdom lost"}</h1>
        {w.winner >= 2 && !w.wonder?.complete ? (
          <>
            <h2>{nameOf(w, w.winner)} won the frontier</h2>
            <p>
              Four keeps swore fealty for three consecutive dawns. The
              independent court at {w.map[w.sides[w.winner].court!.seat].name}{" "}
              now rules the marches.
            </p>
          </>
        ) : w.wonder?.complete ? (
          <>
            <h2>{wonderOf(w, w.wonder.side)[0]}</h2>
            <p>
              {wonderOf(w, w.wonder.side)[2]}{" "}
              {w.winner === 0
                ? "Your"
                : w.winner === 1
                  ? "The rival’s"
                  : nameOf(w, w.winner) + "’s"}{" "}
              wonder at {w.map[w.wonder.at].name} has won the kingdom.
            </p>
          </>
        ) : (
          <p>
            {w.renown?.[w.winner]?.deepVictory
              ? w.winner === 0
                ? "The three clans have crowned you beneath the mountain."
                : "The three clans have sworn to your rival beneath the mountain."
              : w.winner === 0
                ? (w.mandate?.peace
                    ? "On the third dawn, the western seats signed the accord. "
                    : w.marches?.winner === 0
                      ? "Four frontier keeps swore fealty at the third dawn. "
                      : w.cinder?.ending === "Chorus"
                        ? "Both drakes flew free. The bells woke every child in Emberfen. "
                        : w.cinder?.ending === "Ashes"
                          ? "Your company broke Mardok’s crown at Basalt Citadel. "
                          : w.karth?.ending === "Strike"
                            ? "The three guilds fell silent. Durgrim freed the First Smith. "
                            : w.karth?.ending === "Breach"
                              ? "The guild cannon broke Durgrim’s Keep. "
                              : w.emerald?.ending === "Concord"
                                ? "The three houses made peace under the Council Oak. "
                                : w.emerald?.ending === "Conquest"
                                  ? "Lethwyn Palace fell as the roots gave way. "
                                  : w.winter?.ending === "Exodus"
                                    ? "Both valleys reached Frosthaven. "
                                    : w.winter?.ending === "Thaw"
                                      ? "Winter Throne fell in the thaw. "
                                      : w.bells?.ending === "Silence"
                                        ? "The bell is broken. Briar Hold opened its gates. "
                                        : w.bells?.ending === "Coalition"
                                          ? "The survivors took Briar Hold. "
                                          : w.road?.ending
                                            ? w.road.ending +
                                              " secured your claim. "
                                            : c.citadel + " has fallen. ") +
                  "Second Reign, Veteran difficulty and " +
                  names[c.bonus] +
                  " as a starting reserve are unlocked."
                : w.marches?.winner === 1
                  ? "Your rival held four frontier keeps through three dawns."
                  : w.road?.ending
                    ? "Darius won by " + w.road.ending.toLowerCase() + "."
                    : names[c.enemy] + " has taken " + c.homeland + "."}
          </p>
        )}
        <strong>
          {p.wins} victories · {save.roster.length} recruits · {p.built.length}{" "}
          buildings
        </strong>
        {w.winner === 0 && (
          <div className="honours">{honours(w).join(" · ")}</div>
        )}
        {w.winner === 0 && river === undefined && (
          <button className="secondary" onClick={openDynasty}>
            <BookOpen size={16} /> Open dynasty chronicle
          </button>
        )}
        <StoryShelf w={w} />
        <RegionEnding w={w} />
        <MusterRoll w={w} />
        <button className="primary" onClick={back}>
          {river === undefined ? "Campaigns" : "Return to wonders"}
        </button>
        <VersionNotice />
      </main>
    );
  function locateCompany(id: number, company?: number) {
    if (company !== undefined && company !== activeId(p)) lead(company);
    navigate("Map");
    select(id);
    center((n) => n + 1);
    if (w.marches?.sites.includes(id))
      requestAnimationFrame(() =>
        document
          .querySelector(".warOrders .destination h2")
          ?.scrollIntoView({ block: "center" }),
      );
  }
  return (
    <div
      className="game warSession"
      style={{
        backgroundImage:
          "linear-gradient(#080e17ac,#080e17dd),url(/" +
          scenery[w.chapter] +
          ".webp)",
      }}
    >
      {cinema}
      {w.renown && !cinema && !turn && !journey && (
        <BorderOpening w={w} edit={edit} />
      )}
      {w.road && (
        <link rel="preload" as="image" href="/atlas/ironhold-tales.webp" />
      )}
      {!party && !turn && <VersionNotice />}
      {turn && <TurnBanner w={w} phase={turn.phase} />}
      <div aria-busy={!!turn} inert={party || !!council || !!journey || !!turn}>
        <header>
          <button
            className="realmBack"
            onClick={back}
            aria-label={river === undefined ? "Campaigns" : "Exit trial"}
          >
            <ArrowLeft size={17} />
            <img src="/crest.svg" alt="" />
            {river === undefined ? "Kingdoms" : "Exit trial"}
          </button>
          <nav>
            {tabs.map(([t, Symbol]) => (
              <button
                key={t}
                aria-label={t}
                className={tab === t ? "current" : ""}
                onClick={() => navigate(t)}
              >
                <Symbol />
                {t}
                {t === "Castle" && p.work && (
                  <em className="buildBadge" title={timeLeft(w)}>
                    {p.work.ready - w.day}d
                  </em>
                )}
              </button>
            ))}
          </nav>
          <div className="warResources">
            {(
              [
                [Coins, save.gold, "Gold"],
                [Trees, p.wood, "Wood"],
                [Mountain, p.stone, "Stone"],
                [Hammer, save.ore ?? 0, "Ore"],
                [Gem, save.shards, "Gems"],
              ] as const
            ).map(([Icon, n, title], i) => (
              <span
                key={title}
                title={title}
                aria-label={title + " " + n}
                className={"res" + i}
              >
                <Icon size={16} />
                {n.toLocaleString("en-US")}
              </span>
            ))}
          </div>
        </header>
        {tab === "Knights" ? (
          <Company
            legacy={(id) => <LegacyPanel {...{ w, id, edit }} />}
            kingdom
            garrison={p.garrison}
            otherCompany={deployedElsewhere(p)}
            {...{
              save,
              update,
              knight: save.roster.includes(knight) ? knight : save.team[0],
              choose,
              inventory,
            }}
            initial={item}
            open={gear}
            play={() => {
              navigate("Map");
              select(p.position);
              center((n) => n + 1);
            }}
          />
        ) : tab === "Summon" ? (
          <Summon
            order={(arrive) => <OrderHall w={w} edit={edit} arrive={arrive} />}
            assign={assign}
            save={p.save}
            update={update}
            inspect={(id) => {
              choose(id);
              navigate("Knights");
            }}
          />
        ) : (
          <main className="warRoom">
            <div className="warWorkspace">
              {treasure && (
                <div className="treasureReveal" role="status">
                  <i />
                  <span>
                    <small>Chest opened</small>
                    <br />+{treasure}
                  </span>
                </div>
              )}
              {!cinema && (tab === "Map" || (valley && parked === w)) && (
                <MapView
                  shelved={tab !== "Map"}
                  planning={planning}
                  changePlan={changePlan}
                  preview={select}
                  readVenue={(index: number) => renownPage.current?.(index)}
                  switchMap={() => {
                    changePlan(undefined);
                    setValley((v) => !v);
                  }}
                  town={() => navigate("Castle")}
                  select={selectLocation}
                  inspectPlan={(at) => {
                    select(at);
                    requestAnimationFrame(() =>
                      document
                        .querySelector(".warOrders .destination .fieldPlan")
                        ?.scrollIntoView({ block: "center" }),
                    );
                  }}
                  {...{ w, selected, recenter, journey, order, lead }}
                  review={
                    selected === halt
                      ? () =>
                          warning.current?.scrollIntoView({ block: "start" })
                      : undefined
                  }
                  arrive={() => {
                    if (turn) {
                      ride(undefined);
                      advanceTurn(turn);
                    } else if (journey) done(journey.next);
                  }}
                />
              )}
              {tab === "Map" ? null : tab === "Castle" ? (
                <Town
                  inspectGate={inspectGate}
                  w={w}
                  edit={edit}
                  manage={() => showCouncil(true)}
                  locate={(i) => {
                    navigate("Map");
                    select(i);
                    center((n) => n + 1);
                  }}
                />
              ) : tab === "Realm" ? (
                <RealmCouncil
                  locate={locateWonder}
                  w={w}
                  edit={edit}
                  power={(to) => {
                    const next = structuredClone(w);
                    if (usePower(next, 0, to)) {
                      if (next.sides[0].position !== p.position)
                        takeCommand(next);
                      else commit(next);
                    }
                  }}
                />
              ) : tab === "Diplomacy" ? (
                <DiplomacyPanel
                  first={embassy}
                  w={w}
                  edit={edit}
                  locate={(i) => {
                    navigate("Map");
                    select(i);
                    center((n) => n + 1);
                  }}
                />
              ) : (
                <Journal
                  deploy={deploy}
                  inspect={(id) => {
                    choose(id);
                    navigate("Knights");
                  }}
                  w={w}
                  edit={edit}
                  locate={(i) => {
                    navigate("Map");
                    select(i);
                    center((n) => n + 1);
                  }}
                />
              )}
            </div>
            <aside
              className="warOrders"
              data-construction={planning ? "true" : undefined}
            >
              <div className="warTime" key={w.day} aria-live="polite">
                <div>
                  <small>
                    {numerals[w.chapter]} · {chapters[w.chapter]}
                  </small>
                  <h2>
                    <Sun size={21} /> Day {w.day} <em>Week {week(w)}</em>
                  </h2>
                </div>
              </div>
              {planning ? (
                <CityOrders
                  plan={planning}
                  change={changePlan}
                  w={w}
                  edit={edit}
                  locate={locateCompany}
                />
              ) : (
                <>
                  {hasGareth && tab === "Map" && !journey && !turn && (
                    <GarethNotice
                      w={w}
                      open={() => summonGareth(true)}
                      trial={trial}
                    />
                  )}
                  {hasOak && !meeting && tab === "Map" && !journey && !turn && (
                    <OakNotice
                      trial={trial}
                      w={w}
                      open={() => petition(true)}
                    />
                  )}
                  {tab === "Map" && !journey && !turn && (
                    <WarNews w={w} edit={edit} locate={locateCompany} />
                  )}
                  {w.renown && tab === "Map" && !journey && !turn && (
                    <RenownPanel
                      openPage={renownPage}
                      w={w}
                      edit={edit}
                      selected={selected}
                      locate={locateCompany}
                    />
                  )}
                  {w.marches && !journey && (
                    <FrontierPanel
                      w={w}
                      locate={locateCompany}
                      key={[
                        frontierWatch(w).leader ?? "open",
                        w.marches.dawns,
                        w.marches.campaignUntil,
                      ].join("-")}
                    />
                  )}
                  {tab === "Map" && !journey && !turn && (
                    <>
                      <RivalCouncil
                        w={w}
                        edit={edit}
                        locate={(id) => {
                          select(id);
                          center((n) => n + 1);
                        }}
                      />
                      <ReignOrders w={w} edit={edit} />
                      <WesternThreat
                        w={w}
                        locate={(id) => {
                          select(id);
                          center((n) => n + 1);
                          requestAnimationFrame(() =>
                            document
                              .querySelector(".warOrders .destination")
                              ?.scrollIntoView({ block: "nearest" }),
                          );
                        }}
                        review={() => {
                          navigate("Castle");
                          openGate(true);
                        }}
                      />
                    </>
                  )}
                  {tab === "Map" &&
                    p.position === home[0] &&
                    selected === home[0] &&
                    w.opening &&
                    w.day <= 14 &&
                    !journey && (
                      <RoadStories
                        w={w}
                        locate={(id) => {
                          select(id);
                          center((n) => n + 1);
                        }}
                      />
                    )}
                  {tab === "Map" && !journey && !turn && (
                    <Courier
                      w={w}
                      edit={edit}
                      open={() => navigate("Chronicle")}
                    />
                  )}
                  <button
                    className="weekBadge"
                    onClick={() => navigate("Chronicle")}
                  >
                    <Sun size={14} />
                    {season(w)[0]} ·{" "}
                    {p.contract?.stage === "map" ? "Treasure map" : "Quests"}
                    {readyLetter(w) ||
                    (w.regions &&
                      stories(w).some(
                        (e) =>
                          w.regions?.[e.key] &&
                          !w.regions[e.key]?.close &&
                          optionsFor(w, e).length,
                      ))
                      ? " · Story ready"
                      : post && !post.next
                        ? " · Royal mail"
                        : null}
                  </button>
                  {(w.cinder || w.karth || w.emerald || w.bells || w.winter) &&
                    tab === "Map" &&
                    !journey &&
                    !turn && (
                      <ChapterPanel
                        w={w}
                        edit={edit}
                        locate={(i) => {
                          select(i);
                          center((n) => n + 1);
                          if (matchMedia("(max-width:920px)").matches)
                            requestAnimationFrame(() =>
                              document
                                .querySelector(".warOrders .destination")
                                ?.scrollIntoView({ block: "start" }),
                            );
                        }}
                      />
                    )}
                  {w.council && (
                    <button
                      className="envoys"
                      onClick={() =>
                        navigate(tab === "Diplomacy" ? "Map" : "Diplomacy")
                      }
                    >
                      <Crown size={15} />
                      {tab === "Diplomacy"
                        ? "Back to map"
                        : "Diplomacy · " +
                          w.sides.length +
                          " kingdoms" +
                          (w.sides.some((_, i) => envoy(w, i))
                            ? " · New offer"
                            : "")}
                    </button>
                  )}
                  {!journey && !turn && tab === "Map" && (
                    <RallyPanel w={w} edit={edit} />
                  )}
                  {!journey && <ParleyPanel w={w} edit={edit} />}
                  {!journey && (
                    <TavernPanel
                      assign={assign}
                      w={w}
                      apply={commit}
                      locate={(id) => {
                        navigate("Map");
                        select(id);
                        center((n) => n + 1);
                      }}
                      inspect={(id) => {
                        choose(id);
                        navigate("Knights");
                      }}
                    />
                  )}
                  {w.road && !journey && (
                    <CrownPanel w={w} edit={edit} locate={locateCompany} />
                  )}
                  {w.road && cutRoads(w, 0).length === 2 && !imported(w, 0) && (
                    <p className="risk">
                      Ironhold is blockaded. Keep Company I safe near your grain
                      villages. Reclaim a village or buy grain in the war
                      council.
                    </p>
                  )}
                  {!journey && !turn && (
                    <WonderClock
                      w={w}
                      locate={locateWonder}
                      offer={
                        tab === "Map" ? () => navigate("Realm") : undefined
                      }
                    />
                  )}
                  <Commands
                    w={w}
                    apply={takeCommand}
                    lead={lead}
                    open={() => showCouncil(true)}
                  />
                  {tab === "Map" ? (
                    <>
                      {p.destination !== undefined &&
                        selected === p.position &&
                        p.destination !== p.position &&
                        !journey &&
                        !turn && (
                          <div className="marchHalt" role="status">
                            <strong>Route saved · {left(p)} MP left</strong>
                            <button onClick={() => select(p.destination!)}>
                              Review route to {locationName(w, p.destination)}
                            </button>
                            <button onClick={() => selectLocation(p.position)}>
                              Clear route
                            </button>
                          </div>
                        )}
                      {selected === halt && !journey && !turn && (
                        <div ref={warning} className="marchHalt" role="status">
                          <strong>Scouts halted your march</strong>
                          <span>Enemy ahead · {left(p)} MP left</span>
                          {p.destination !== undefined &&
                            p.destination !== selected && (
                              <button onClick={() => select(p.destination!)}>
                                Review route to {locationName(w, p.destination)}
                              </button>
                            )}
                        </div>
                      )}
                      <Destination
                        meetRowan={
                          hasOak && meeting && !turn && !journey
                            ? () => petition(true)
                            : undefined
                        }
                        changeCaptain={() => showCouncil("counter")}
                        consult={(id) => navigate("Diplomacy", id)}
                        {...{ w, selected, edit }}
                        lead={(id) => {
                          lead(id);
                          select(selected);
                        }}
                        apply={commit}
                        locate={(id) => {
                          select(id);
                          center((n) => n + 1);
                        }}
                        marchTo={order}
                      />
                      <FieldOrders w={w} at={selected} edit={edit} />
                    </>
                  ) : (
                    <Goals w={w} />
                  )}
                  {tab === "Map" && (
                    <button
                      className="rivalSigil spyReport"
                      onClick={() => navigate("Chronicle")}
                    >
                      <Face id={c.enemy} />
                      <span>
                        <strong>{names[c.enemy]}</strong>
                        <br />
                        {holdings(w, 1)} estates · {w.sides[1].wins} victories ·{" "}
                        {w.road
                          ? w.road.intention +
                            " · " +
                            delegates(w, 1).length +
                            "/3 votes"
                          : w.cinder
                            ? w.cinder.crown +
                              "/" +
                              domination +
                              " crown · " +
                              w.sides[1].seals.length +
                              "/2 lairs"
                            : w.karth
                              ? royalForge(w) +
                                "/" +
                                quota.royal +
                                " siege · " +
                                w.sides[1].seals.length +
                                "/3 mines"
                              : w.emerald
                                ? hasFoothold(w)
                                  ? "Western seat taken"
                                  : "Needs Hart or Heron"
                                : w.winter && occupiedValleys(w).length
                                  ? campStatus(
                                      w,
                                      occupiedValleys(w).sort(
                                        (a, b) => campDay(w, a) - campDay(w, b),
                                      )[0],
                                    )
                                  : w.sides[1].seals.length +
                                    "/" +
                                    c.target +
                                    " goals"}
                        {w.scouts && w.scouts.day >= w.day - 2 && (
                          <div style={{ color: "var(--gold)" }}>
                            Day {w.scouts.day} · {w.scouts.intent} ·{" "}
                            {locationName(w, w.scouts.at)}
                          </div>
                        )}
                      </span>
                      <ChevronRight size={16} />
                    </button>
                  )}
                  <div className="warParty">
                    <div className="between">
                      <button className="link" onClick={() => pick(true)}>
                        Choose party <ChevronRight size={14} />
                      </button>
                      <Formation w={w} at={selected} edit={edit} />
                      <AutoBattle {...control} />
                    </div>
                    <div className="faces">
                      {save.team.map((id) => (
                        <button
                          key={id}
                          onClick={() => {
                            choose(id);
                            navigate("Knights");
                          }}
                          title={names[id]}
                        >
                          <Face id={id} save={save} />
                          {!!wounded(w, 0, id) && <em>{wounded(w, 0, id)}d</em>}
                        </button>
                      ))}
                    </div>
                    <Readiness w={w} side={0} team={save.team} />
                    {!pending && !journey && !turn && !w.depths?.party && (
                      <PrepareCompany
                        save={save}
                        house={readSociety(w, 0).house}
                        update={update}
                      />
                    )}
                    {save.team.some((id) => wounded(w, 0, id)) && (
                      <p className="risk">
                        {penalty ||
                          "Wounded knights fight with " +
                            injuryPenalty(p) +
                            "% less HP until healed."}
                      </p>
                    )}
                  </div>
                  <button
                    className="warNews"
                    onClick={() => navigate("Chronicle")}
                  >
                    {w.log[0]}
                  </button>
                  {p.work && (
                    <button
                      className="link workProgress"
                      onClick={() => navigate("Castle")}
                    >
                      <Hammer size={16} /> {project(p, p.work.id).name} ·{" "}
                      {timeLeft(w)}
                    </button>
                  )}
                </>
              )}
              <div className="turnDock">
                <button
                  className="travelPoints"
                  title="Find company"
                  aria-label={"Find company · " + left(p) + " movement points"}
                  onClick={() => {
                    navigate("Map");
                    select(p.position);
                    center((n) => n + 1);
                  }}
                >
                  <span>
                    <Flag size={15} />
                    {left(p)} MP
                  </span>
                  <span className="pointPips" aria-hidden="true">
                    <i
                      data-full="true"
                      style={{
                        width:
                          Math.min(100, (left(p) / allowance(p)) * 100) + "%",
                      }}
                    />
                  </span>
                  <small className={healing ? "woundSpeed" : undefined}>
                    {healing
                      ? "−50% · " +
                        Math.max(
                          ...save.team.map((id) =>
                            p.defeatedOn?.[id] !== undefined
                              ? wounded(w, 0, id)
                              : 0,
                          ),
                        ) +
                        "d"
                      : "Movement"}
                  </small>
                </button>
                <GearHunts
                  w={w}
                  apply={commit}
                  preview={(at) => {
                    changePlan(undefined);
                    locateCompany(at);
                  }}
                />
                {recall === w && !turn && !journey ? (
                  <div className="recallConfirm">
                    <strong>Teleport to {w.map[home[0]].name}?</strong>
                    <span>
                      {names[save.team[0]]}’s company keeps its MP. All armies
                      share one return per week.
                    </span>
                    <button onClick={() => askRecall(undefined)}>Cancel</button>
                    <button
                      className="primary"
                      onClick={() => {
                        const next = structuredClone(w);
                        askRecall(undefined);
                        if (recallToCastle(next)) takeCommand(next);
                      }}
                    >
                      Teleport
                    </button>
                  </div>
                ) : (
                  <>
                    <button
                      className="castleRecall"
                      disabled={
                        !!journey ||
                        !!turn ||
                        noRecall ||
                        spentRecall ||
                        p.position === home[0] ||
                        !!w.depths?.party
                      }
                      title={
                        noRecall
                          ? "No recall · You swore to return on foot."
                          : "Teleport the selected company to your castle once per week. Costs no MP."
                      }
                      onClick={() => askRecall(w)}
                    >
                      <Castle size={18} />
                      <span>
                        Castle recall
                        <small>
                          {noRecall
                            ? "Oath sworn"
                            : spentRecall
                              ? "Ready day " + (week(w) * 7 + 1)
                              : p.position === home[0]
                                ? "At home"
                                : "Free · 1 left"}
                        </small>
                      </span>
                    </button>
                    <button
                      className="primary endTurn"
                      disabled={!!turn || !!journey}
                      onClick={endTurn}
                    >
                      End turn <ChevronRight size={17} />
                    </button>
                  </>
                )}
              </div>
            </aside>
          </main>
        )}
      </div>
      {recruit !== undefined && (
        <RecruitOrders
          w={w}
          id={recruit}
          apply={commit}
          close={() => deploy(undefined)}
        />
      )}
      {council && (
        <Council
          w={w}
          editActive={council === "counter"}
          close={() => showCouncil(false)}
          apply={takeCommand}
        />
      )}
      {party && (
        <Party
          save={{
            ...save,
            roster: save.roster.filter(
              (id) =>
                !p.garrison?.includes(id) && !deployedElsewhere(p).includes(id),
            ),
          }}
          initial={0}
          previewVow={(ids) => vowPreview(w, ids)}
          close={() => pick(false)}
          apply={(ids) => {
            edit((next) => muster(next, 0, ids, activeId(p)));
            pick(false);
          }}
        />
      )}
    </div>
  );
}
function WarBattle({
  w,
  control,
  finish,
}: {
  w: World;
  control: ReturnType<typeof useAutoBattle>;
  finish: (f: LiveBattle) => void;
}) {
  const q = w.pending!;
  const [fight] = useState(() => makeBattle(w, q));
  useEffect(() => {
    if (fight.venue === 1) return acclamation();
  }, [fight]);
  const site =
    q.type === "neutral" &&
    q.attacker === 0 &&
    !q.trial &&
    !q.crisis &&
    q.drake === undefined &&
    q.underground === undefined
      ? siteAt(w, q.at)
      : undefined;
  const preview =
    site?.kind === "D" || site?.kind === "F"
      ? guaranteedTreasure(
          w.sides[0].save,
          site.kind === "D" ? -1 : hallIndex(w.chapter, q.at, site),
        )
      : undefined;
  const stage = q.trial?.step;
  const chapter = q.crisis
    ? crises[activeCrisis(w)!.kind].ground
    : q.trial?.venue === 0
      ? [7, 5, 6, 3, 9][Math.floor((q.trial.step - 1) / 20)]
      : q.trial
        ? q.trial.venue >= 2 && q.trial.venue <= 6
          ? adventure(w, q.attacker, q.trial.venue - 2).ground
          : q.trial.venue === 7
            ? 8
            : q.trial.venue === 8
              ? 5
              : 0
        : fight.mode === "Cathedral"
          ? 6
          : fight.mode === "Necropolis"
            ? 7
            : fight.mode === "Forge"
              ? 8
              : w.chapter;
  return (
    <div className="game">
      <Battle
        {...{ fight, chapter, control }}
        bossPreview={preview && <PrepareTreasure id={preview} />}
        mode={fight.mode === "Campaign" ? "Kingdoms" : fight.mode}
        title={battleTitle(w, q)}
        stage={(stage ?? w.day) - 1}
        finish={() => finish(fight)}
      />
    </div>
  );
}

function Scouting({
  w,
  at,
  lead,
}: {
  w: World;
  at: number;
  lead: (id: number) => void;
}) {
  const report = scoutClash(w, 0, at);
  if (!report) return null;
  const rallied = rallyOrder(w, 1, companyAt(w.sides[1], at)!.id);
  const rematch = report.rematch;
  const feud = duelLog(
    w,
    w.sides[0].save.team[0],
    companyAt(w.sides[1], at)!.team[0],
  ).at(-1);
  return (
    <section
      className="scoutClash"
      aria-label="Scouting report"
      data-risk={report.risk}
    >
      <div>
        Scouts’ estimate <strong>{report.risk}</strong>
      </div>
      {feud && <Reckoning w={w} d={feud} />}{" "}
      <table>
        <thead>
          <tr>
            <th>Company</th>
            <th>Avg. Lv</th>
            <th>Gear</th>
            <th>Hurt</th>
          </tr>
        </thead>
        <tbody>
          {[report.ours, report.theirs].map((r, i) => (
            <tr key={i}>
              <th scope="row">{i ? "Rival" : "Yours"}</th>
              <td>{r.level}</td>
              <td>{r.gear}</td>
              <td>{r.hurt}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <CompareOutfits
        ours={w.sides[0].save}
        rival={w.sides[1].save}
        defenders={companyAt(w.sides[1], at)!.team}
      />
      {rematch?.field && (
        <aside className="lastClash" aria-label="Previous clash">
          <b>
            Day {rematch.day} · Defeat
            {rematch.field.allies ? " with support" : ""}
          </b>
          <span>Rival finished with {rematch.field.remaining}% HP</span>
          <i>
            <i style={{ width: rematch.field.remaining + "%" }} />
          </i>
        </aside>
      )}
      <Readiness w={w} side={1} team={companyAt(w.sides[1], at)!.team} />
      <p>
        {report.guard !== undefined && (
          <strong>
            {report.guard === 0 ? "Your" : "Rival"} home guard · Defense up and
            Counterattack for 2 turns.{" "}
            {report.guard === 0
              ? "Protect both grain villages."
              : "Take a grain village to break the guard."}{" "}
          </strong>
        )}
        {rematch && !rematch.field && (
          <strong>
            This company lost to them on day {rematch.day}.{" "}
            {rematch.supported
              ? "Reinforcements are in range."
              : "No reinforcements in range."}{" "}
          </strong>
        )}
        {rallied && (
          <strong>
            Rival rallied · {rallyBenefits(rallied.order)} for 2 turns.{" "}
          </strong>
        )}
        {w.reign?.trials.includes("lone") && report.risk === "Outmatched"
          ? "Reinforce your company with reserves or seek help near an allied estate."
          : rematch?.failedSupport
            ? "Support fell short last time. Change the lineup or send a stronger company."
            : report.risk === "Outmatched"
              ? report.ours.hurt
                ? "Rest the wounded or send a fresh company."
                : report.ours.gear < report.theirs.gear
                  ? "Use Prepare company to fill empty slots before attacking."
                  : classicWar(w)
                    ? "Train at a nearby camp or take a safer road."
                    : "Bring a second company within seven tiles for support."
              : "Skills, formation and nearby allies can turn the fight."}{" "}
        {classicWar(w)
          ? "Win to take their equipped gear. Your knights keep theirs on defeat."
          : "The winner takes all equipped gear."}
      </p>
      {(rematch || report.plan || report.risk === "Outmatched") && (
        <Pursuit w={w} at={at} focus={lead} alternatives />
      )}
    </section>
  );
}
function ReliefReport({
  w,
  side,
  locate,
  breach = false,
}: {
  w: World;
  side: 0 | 1;
  locate?: (at: number) => void;
  breach?: boolean;
}) {
  if (!w.grand) return null;
  const own = side === 0;
  const { towns, mines } = keepRelief(w, side);
  const known = (at: number) => own || observed(w, 0, at);
  const services = [
    {
      label: "Town medics",
      Icon: Castle,
      sites: towns,
      effect: "Half the injury penalty",
    },
    {
      label: "Iron reserves",
      Icon: Hammer,
      sites: mines,
      effect: "+25% base attack",
    },
  ];
  const paid = breach && w.pending?.breach?.emergency;
  if (
    breach &&
    ((!paid && !towns.length && !mines.length) ||
      !w.sides[side].save.team.some(
        (id) =>
          w.sides[side].defeatedOn?.[id] !== undefined && wounded(w, side, id),
      ))
  )
    return null;
  return (
    <section className="keepRelief" aria-label="Keep relief" data-side={side}>
      <header>
        <strong>Keep relief</strong>
        <span>
          {paid
            ? "Reserves called"
            : breach
              ? "Last stand"
              : own
                ? "Home guard"
                : "Scout report"}
        </span>
      </header>
      {services.map(({ label, Icon, sites, effect }) => {
        const seen = sites.filter(known);
        const live = breach ? !!paid || sites.length > 0 : seen.length > 0;
        return (
          <div key={label} data-live={live}>
            <Icon size={17} aria-hidden />
            <div>
              <b>{label}</b>
              <span>
                {live ? effect : own || breach ? "No supply" : "Unconfirmed"}
              </span>
              {seen.map((at) =>
                locate ? (
                  <button key={at} className="link" onClick={() => locate(at)}>
                    {w.map[at].name} →
                  </button>
                ) : (
                  <em key={at}>{w.map[at].name}</em>
                ),
              )}
            </div>
          </div>
        );
      })}
      <footer>
        Applies to injured defenders after a rout.{" "}
        {breach
          ? "No permanent healing or gear."
          : own
            ? "Keep a road open to a castle town and an iron mine."
            : "Capture suppliers or cut their roads to force the rival to pay for aid."}
      </footer>
    </section>
  );
}

function Destination({
  meetRowan,
  changeCaptain,
  consult,
  lead,
  locate,
  apply,
  edit,
  w,
  selected,
  marchTo,
}: {
  w: World;
  selected: number;
  edit: Edit;
  locate: (i: number) => void;
  apply: (next: World) => void;
  meetRowan?: () => void;
  changeCaptain: () => void;
  consult: (id: number) => void;
  marchTo: (i: number) => void;
  lead: (id: number) => void;
}) {
  const v = siteAt(w, selected),
    p = w.sides[0],
    here = selected === p.position,
    capital = selected === home[1];
  const [preview, setPreview] = useState<{
    at: number;
    goal: number;
    day: number;
  }>();
  const back = preview?.at === selected && preview.day === w.day && (
    <button
      className="link returnToGoal"
      onClick={() => {
        setPreview(undefined);
        locate(preview.goal);
      }}
    >
      <ArrowLeft size={14} /> Back to {locationName(w, preview.goal)}
    </button>
  );
  const foreign = flag(w, selected);
  const known =
    observed(w, 0, selected) ||
    capital ||
    v?.kind === "P" ||
    foreign !== undefined;
  const nav = navigation(w, 0);
  const route = nav.plan(selected);
  const warning = iceWarning(w, nav.board, route);
  const closed = v?.kind === "P" && !openPass(w, selected);
  const provisions = (
    <>
      <RoadSign w={w} selected={selected} locate={locate} />
      {warning && <p className="risk">{warning}</p>}
      <Forage w={w} nav={nav} at={selected} route={route} edit={edit} />
    </>
  );
  const advice =
    here && nav.trappedBy !== undefined
      ? { kind: "guard" as const, at: nav.trappedBy }
      : !here && !route && !closed
        ? approach(w, nav, selected)
        : undefined;
  const redirect = (() => {
    if (!advice) return null;
    const { at, kind } = advice;
    const place = locationName(w, at);
    if (kind === "border") {
      const court = flag(w, at) ?? (w.map[at]?.owner === 1 ? 1 : undefined);
      if (court === undefined || !w.council) return null;
      const treaty = pact(w, 0, court);
      const status = treaty.status;
      const keep =
        selected === at &&
        w.marches?.sites.includes(at) &&
        w.map[at].owner === court;
      if ((!keep && status === "Alliance") || status === "War") return null;
      const vote =
        w.mandate?.path === "accord" &&
        w.mandate.sites.includes(at) &&
        w.map[at].owner === court;
      return (
        <div className="routeLead">
          <small>
            <Handshake size={15} /> {nameOf(w, court)} · {status}
          </small>
          <p>
            {keep
              ? status === "Truce"
                ? "You can challenge this keep when the truce ends" +
                  (treaty.expires ? " on day " + treaty.expires : "") +
                  "."
                : status === "Alliance"
                  ? "Allied keeps do not count toward your four. Ending the alliance now would start a truce through day " +
                    (w.day + 6) +
                    "."
                  : "Only keeps under your banner count. An alliance opens roads, but you must be at war to take this keep."
              : vote
                ? "An alliance will count this seat toward your accord while this house holds it."
                : court === 1
                  ? "The truce must expire before your armies can fight again."
                  : "The border at " +
                    place +
                    " is closed. An alliance opens passage through this land."}
          </p>
          <button
            className="secondary royalAction"
            onClick={() => consult(court)}
          >
            Review treaties <ChevronRight size={15} />
          </button>
        </div>
      );
    }
    const trip = nav.plan(at);
    if (!trip) return null;
    const obstacle = castleTown(w.chapter, at)
      ? "Castle Town · " + place
      : !siteAt(w, at)
        ? "Rival army"
        : place;
    const scout = kind === "scout";
    return (
      <div className="routeLead">
        <small>
          <Compass size={15} />{" "}
          {kind === "guard" ? "Road blocked" : scout ? "Scout" : "Advance"} ·{" "}
          {trip.cost} MP · {trip.days ? "Day " + (w.day + trip.days) : "Today"}
        </small>
        <p>
          {scout
            ? "The road disappears into the fog. Ride to the edge of your chart to scout ahead."
            : kind === "advance"
              ? "The full route is unknown. Defeat the guards at " +
                obstacle +
                " to explore beyond them."
              : (nav.board.region[nav.board.at(p.position)] === at
                  ? "Your army is inside guarded territory."
                  : "Guards block the route.") +
                " Defeat " +
                obstacle +
                " first."}
        </p>
        <button
          className="secondary royalAction"
          onClick={() => {
            setPreview({ at, goal: selected, day: w.day });
            locate(at);
          }}
        >
          {scout ? <Compass size={16} /> : <Swords size={16} />}
          {scout ? "Preview route" : "Show " + obstacle}
        </button>
      </div>
    );
  })();
  if (barred(w, 0, selected)) {
    const index = district(
      nav.board.at(selected) % nav.board.cols,
      0,
      nav.board.cols,
    );
    return (
      <section className="destination">
        <small>
          Sealed border · {thresholds[index].toLocaleString("en-US")} reputation
        </small>
        <h2>{regions[index]}</h2>
        <p>Open Reputation above to see the deeds required to cross.</p>
      </section>
    );
  }
  if (!v) {
    const prize =
      boardFor(w).finds.has(selected) && !w.taken?.includes(selected);
    const candidate = companyAt(w.sides[1], selected);
    const rival =
      candidate && observed(w, 0, selected) && !hidden(w.sides[1], candidate.id)
        ? candidate
        : undefined;
    return (
      <section className="destination">
        {back}
        <small>
          {here
            ? "Your company"
            : rival
              ? "Rival army"
              : prize
                ? "Unopened"
                : "Wilderness"}
        </small>
        <h2>{prize ? "Treasure chest" : locationName(w, selected)}</h2>
        <FieldReport w={w} at={selected} changeCaptain={changeCaptain} />
        {here ? (
          redirect || <Goals w={w} />
        ) : (
          <>
            {rival && (
              <div className="faces">
                {rival.team.map((id) => (
                  <Face key={id} id={id} save={w.sides[1].save} />
                ))}
              </div>
            )}
            {rival && <Scouting w={w} at={selected} lead={lead} />}
            {rival && (
              <CampaignPlan
                w={w}
                q={{ attacker: 0, type: "field", at: selected }}
                title="Rival army"
                edit={edit}
              />
            )}
            {rival && (
              <FavourPreview
                w={w}
                q={{ attacker: 0, type: "field", at: selected }}
              />
            )}
            {prize && <p>Ride here to open the chest.</p>}
            {provisions}
            {redirect || (
              <>
                <p>
                  {route
                    ? route.cost +
                      " movement points · Day " +
                      (w.day + route.days)
                    : "Scout closer or find another crossing."}
                </p>
                <button
                  className="secondary royalAction"
                  disabled={!route?.today.length}
                  onClick={() => marchTo(selected)}
                >
                  {!route
                    ? "No route"
                    : !route.today.length
                      ? "No moves left"
                      : route.days
                        ? "Continue march"
                        : rival
                          ? "Attack army"
                          : prize
                            ? "Open chest"
                            : "Ride here"}
                </button>
              </>
            )}
          </>
        )}
      </section>
    );
  }
  const cost = route?.cost ?? 0;
  const encounter = known ? encounterAt(w, 0, selected) : undefined;
  const type =
    encounter === "field" && !observed(w, 0, selected) ? undefined : encounter;
  const q = type ? { at: selected, attacker: 0 as const, type } : undefined;
  const change = estateChange(w, selected);
  const lost = known && lostBanner(w, selected);
  const opponents = q ? foes(w, q) : [];
  const loot = q ? rewards(w, q) : undefined;
  const visible = sight(w, 0).has(selected);
  const income = production[v.kind];
  const siteTitle = w.marches?.sites.includes(selected)
    ? "Frontier keep"
    : castleTown(w.chapter, selected)
      ? "Castle Town"
      : sites[v.kind];
  const active = weekly.includes(v.kind) && v.next > w.day;
  const defense =
    capital && w.road ? gateStats(w, 0, 0, selected, true) : undefined;

  const sortie = breakout(w);
  const gate = capital && !ready(w, 0);
  const affordable = !!cost && !route?.days;
  const partial = !!route?.today.length && !affordable;
  const action = closed
    ? "Snowbound · Day " + switchDay(w, selected)
    : protectedSite(w, 0, selected)
      ? foreign !== undefined && pact(w, 0, foreign).status === "Alliance"
        ? "Allied site"
        : "Border closed"
      : here
        ? "Company here"
        : gate
          ? "Siege locked"
          : !route
            ? "Clear the road"
            : !route.today.length
              ? "No moves left"
              : partial
                ? "March " + route.today.length + " steps"
                : type === "gate"
                  ? "Begin siege"
                  : type === "field"
                    ? "Attack army"
                    : type
                      ? "Fight for " + siteTitle
                      : income && v.owner !== 0
                        ? "Capture " + sites[v.kind]
                        : "March here";
  return (
    <section className="destination">
      {back}
      <small>
        {siteTitle} ·{" "}
        {here
          ? "Company here"
          : v.owner === 0
            ? "Yours"
            : foreign !== undefined
              ? nameOf(w, foreign)
              : v.owner === 1
                ? "Rival"
                : "Neutral"}
      </small>
      <h2>{v.name}</h2>
      {w.oak?.state === "hospital" && selected === w.road?.seats[0] && (
        <div className="loftNotice">
          <Face id={3} />
          <span>
            <b>House of lamps</b>
            {v.owner === 0
              ? "Station a wounded company here overnight to heal in full. Next treatment from day " +
                Math.max(w.day + 1, hospitalReady(w)!) +
                "."
              : "Recapture the village to restore free weekly treatment."}
          </span>
        </div>
      )}
      {meetRowan && <OakNotice w={w} open={meetRowan} trial={false} />}
      {change && (
        <p>
          {change.name} · {change.gold > 0 ? "+" : ""}
          {change.gold} daily gold for the holder
        </p>
      )}
      {lost && (
        <div className="lostStory">
          <small>Lost banner · {banners[lost.banner][1]}</small>
          <p>{banners[lost.banner][5]}</p>
          <strong>
            Defeat {names[banners[lost.banner][0]]} for{" "}
            {banners[lost.banner][2]} · Legendary ★5
          </strong>
          <p>First crown to win claims the weapon and 150 reputation.</p>
        </div>
      )}
      <FieldReport w={w} at={selected} changeCaptain={changeCaptain} />
      {capital && (visible || ready(w, 0)) && (
        <ReliefReport
          w={w}
          side={1}
          locate={(at) => {
            setPreview({ at, goal: selected, day: w.day });
            locate(at);
          }}
        />
      )}
      {capital &&
        (w.grand || w.mandate) &&
        !w.reign?.trials.includes("foot") && (
          <p className="beaconReport">
            <Castle size={15} />{" "}
            {w.sides[1].recalledWeek === week(w)
              ? "The rival beacon has sounded. No further recalls until day " +
                (week(w) * 7 + 1) +
                "."
              : "Once a week, the beacon can bring a support company home if scouts spot a siege force nearby. Conceal your approach or draw the company back early."}
          </p>
        )}
      {visible && income && (v.repairsUntil ?? 0) > w.day && (
        <p>Repairs until day {v.repairsUntil} · Production continues.</p>
      )}
      {w.grand &&
        v.owner === 0 &&
        income &&
        (nav.supply.isolated.includes(selected) ? (
          <p className="lostSupply">
            <strong>Cut off · {localYield(v.kind)} daily</strong>
            <br />
            Clear a road to the capital to restore full production.
          </p>
        ) : (
          <p>
            <strong>{income} daily</strong> ·{" "}
            {nav.supply.relays.has(selected)
              ? "Mounted relay · 40% less MP on linked roads"
              : "Supplied"}
          </p>
        ))}
      {(v.kind === "F" || v.kind === "D") && (
        <>
          <p className="warGain">
            {gemHint(
              w.sides[0].save,
              v.kind === "D" ? -1 : hallIndex(w.chapter, selected, v),
            )}
          </p>
          <ReplaySite w={w} at={selected} apply={apply} />
        </>
      )}
      {w.road?.supply.flat().includes(selected) && (
        <p className="risk">
          {w.road.supply[0].includes(selected) ? "Ironhold" : "Highcastle"}{" "}
          grain village ·{" "}
          {villageWatch(w, 0, selected)
            ? "Defeat its watch to weaken the gate and cut off reinforcements inside the keep."
            : v.owner !== null &&
                v.owner < 2 &&
                w.road.supply[1 - v.owner].includes(selected)
              ? (v.fortified
                  ? "Siege camp"
                  : "Fortify to establish a siege camp") +
                " · +" +
                campHealing +
                "% HP to all attackers after the breach."
              : "Hold to control the road."}
        </p>
      )}
      {sortie !== undefined && w.road?.supply[1].includes(selected) && (
        <p className="risk">
          {w.day < sortie
            ? "Expect a breakout from day " + sortie + "."
            : "Darius is trying to break out."}{" "}
          Hold both villages and defeat his first company nearby.
        </p>
      )}
      {w.road && type === "field" && reliefAtRisk(w, 0, selected) && (
        <p className="risk">A defeat here will force Ironhold to surrender.</p>
      )}
      {w.road &&
        type === "field" &&
        companyAt(w.sides[1], selected)?.id === 0 &&
        reliefAtRisk(w, 1, selected, 0) && (
          <p>Defeat the relief company here to force surrender.</p>
        )}
      <AtCrossroads {...{ w, selected, locate, edit }} />
      <AtEstate {...{ w, selected, locate, edit }} />
      {w.cinder && <AtAsh {...{ w, selected, locate, edit }} />}
      {w.emerald && <AtGrove {...{ w, selected, locate, edit }} />}
      {w.bells && <AtBell {...{ w, selected, locate, edit }} />}
      {w.winter && <AtPass {...{ w, selected, edit }} />}
      {q && <FavourPreview w={w} q={q} />}
      {q?.type === "gate" && <FavourPreview w={w} q={{ ...q, type: "last" }} />}
      {w.hall?.rescueAt === selected &&
        !w.hall.freed &&
        w.hall.rescued === undefined && (
          <p className="risk">
            Free the captives here to recruit an Epic knight at the tavern.
          </p>
        )}
      {foreign !== undefined &&
        !(advice?.kind === "border" && advice.at === selected && redirect) && (
          <p>
            {nameOf(w, foreign)} · {pact(w, 0, foreign).status}
            {w.sides[foreign].court?.seat === selected ? " · Capital" : ""}
          </p>
        )}
      {!redirect && protectedSite(w, 0, selected) && (
        <p>
          {foreign !== undefined && pact(w, 0, foreign).status === "Alliance"
            ? "Allied territory · Travel through the surrounding land without capturing this site."
            : "This border is closed. Review treaties in Diplomacy."}
        </p>
      )}
      {siteBoss(w, selected) !== undefined && (
        <p className="risk">
          Roaming · {names[siteBoss(w, selected)!]} · Win the Solar seal
        </p>
      )}
      {p.contract?.stage === "map" && p.contract.target === selected && (
        <p>Buried reliquary · Reach this site for the Moonshard.</p>
      )}
      {w.grand && keepTier(p) < 3 && (v.kind === "W" || v.kind === "S") && (
        <p>
          Builders’ guild · Link a sawmill and a quarry to the capital for a
          second rush order each week.
        </p>
      )}
      {w.grand && (castleTown(w.chapter, selected) || v.kind === "O") && (
        <p className="reliefHint">
          Keep relief · With a road to the capital,{" "}
          {v.kind === "O"
            ? "iron reserves give +25% base attack"
            : "town medics halve the injury penalty"}{" "}
          for routed knights still injured in the last stand.
        </p>
      )}
      {castleTown(w.chapter, selected) && (
        <p>
          <strong>Castle town</strong> · Extra 55 gold each day. Raise new
          armies here through the war council.
        </p>
      )}
      {(capital ||
        (foreign !== undefined && w.sides[foreign].court?.seat === selected) ||
        castleTown(w.chapter, selected)) &&
        !protectedSite(w, 0, selected) &&
        v.owner !== 0 &&
        !gate && (
          <div className="siegeChoice">
            <small>Siege engine</small>
            {(["Ram", "Catapult"] as const).map((engine) => (
              <button
                key={engine}
                aria-pressed={(p.engine ?? "Ram") === engine}
                onClick={() => edit((next) => (next.sides[0].engine = engine))}
              >
                {engine}
              </button>
            ))}
            <p>
              {baseForce(p.engine ?? "Ram") +
                (hasBranch(p, "Siege foundry") ? 30 : 0) +
                (w.karth?.cannon && selected === home[1] ? 90 : 0)}{" "}
              gate damage
              {p.engine === "Catapult"
                ? " and 9% max HP to all defenders."
                : ". Breach quickly to silence towers."}{" "}
              Walls block 28% of strikes until breached.
            </p>
            {w.cinder && selected === home[1] && (
              <p>
                Freed drakes grant Regeneration, slain drakes grant Attack up. A
                pair adds Defense up or Speed up respectively. Clan medics
                restore 25% HP after the breach. Defenders start at{" "}
                {siegeHealth(w, 1)}% HP. Each failed siege lowers that by 25
                percentage points, down to 25%.
              </p>
            )}
            {w.winter && selected === home[1] && (
              <p>
                Defenders start at {siegeHealth(w, 1)}% HP.{" "}
                {winterAid(w)
                  ? "Firekeepers restore " +
                    winterAid(w) +
                    "% HP after the breach."
                  : sentSignal(w)
                    ? "The firekeepers are away until day " +
                      (watchEnd(w.day) + 1) +
                      "."
                    : "Check Pass forecast for firekeeper supplies before attacking."}
                {w.winter.cracks?.[1] === 3 &&
                  " The defending army starts frozen for one turn inside the keep."}
              </p>
            )}
            {w.karth && selected === home[1] && (
              <p>
                Attack up for two turns. Control two forges for Speed up and all
                three for Crit up. Forge medics restore 25% HP after the breach.
                Defenders start at {siegeHealth(w, 1)}% HP. Each failed siege
                lowers that by 15 percentage points, down to 55%.
              </p>
            )}
            {w.bells && (
              <p>
                The families restore {survivorAid(w)}% HP after the breach. Each
                safe village adds 12%, up to 48%.
              </p>
            )}
            {defense && (
              <SiegeForecast
                w={w}
                defense={defense}
                locate={locate}
                edit={edit}
              />
            )}
          </div>
        )}
      {v.kind === "F" && (
        <p>
          <strong>{halls[hallIndex(w.chapter, selected, v)]}</strong> ·{" "}
          {spoils[hallIndex(w.chapter, selected, v)]
            .map((i) => sets[i])
            .join(" · ")}
        </p>
      )}
      {type === "neutral" &&
        (v.kind === "D" ||
          v.kind === "F" ||
          v.kind === "R" ||
          v.kind === "H") && (
          <p className="lootHint">
            Inscribed gear ·{" "}
            {
              {
                D: "Burn or hunter",
                F: "Execution or ward",
                R: "Poison or hunter",
                H: "Healing or ward",
              }[v.kind]
            }
            {v.kind === "D" || v.kind === "F" ? " · 65% chance" : ""}
          </p>
        )}
      {v.kind === "P" && (
        <p>
          {v.next
            ? "Crossing open to both armies."
            : "Elite bridge guard · Defeat this patrol to open the crossing for both armies."}
        </p>
      )}
      {here ? (
        <>
          <p>
            {p.moves
              ? "Ride on roads to save movement. Green arrows show today’s ride. Gold marks the next days."
              : "Movement spent. Manage your company or end the turn to collect income and move again."}
          </p>
          <RoadSign w={w} selected={selected} locate={locate} />
          {entrance(w) && (
            <button className="secondary" onClick={() => edit(descend)}>
              {w.karth ? "Descend to the deep rails" : "Enter Underkeep"}
            </button>
          )}
          {selected === home[0] && !w.opening && w.day <= 7 && w.hall && (
            <>
              {w.hall.rescueAt !== undefined &&
                !w.hall.freed &&
                w.hall.rescued === undefined && (
                  <button
                    className="link rescueLead"
                    onClick={() => locate(w.hall!.rescueAt!)}
                  >
                    ✦ Rescue an Epic · {w.map[w.hall.rescueAt].name}{" "}
                    <ChevronRight size={14} />
                  </button>
                )}
              <details className="roadRumors">
                <summary>Two rumours from the road</summary>
                <p>
                  “A broker brings the prison keys on day seven. He wants 450
                  gold. We could break them out ourselves.”
                </p>
                <p>
                  “Keep an eye on the tavern next week. Three legends are
                  sending terms. One wants proof we can clear the Underkeep.”
                </p>
              </details>
            </>
          )}
          <CommanderOrder {...{ w, edit }} />
          <Goals w={w} />
        </>
      ) : (
        <>
          {income && (!w.grand || v.owner !== 0) && (
            <p>
              <strong>{income} daily</strong> while held
              {w.cinder && clans[wind(w.day).index].at === selected
                ? " · −45 gold in ash until sworn"
                : w.cinder && clans[wind(w.day).shelter].at === selected
                  ? " · +45 gold from trade"
                  : ""}
            </p>
          )}
          {active && <p>Cleared · Returns on day {v.next}</p>}
          {gate ? (
            <>
              <Goals w={w} />
              <p className="risk">
                {w.road ? (
                  "Hold an iron mine or build a tier II Blacksmith to employ a siege engineer."
                ) : (
                  <>
                    Before the siege ·{" "}
                    {[
                      w.karth &&
                        !w.karth.cannon &&
                        "Capture the siege foundry and cast the cannon underground",
                      w.emerald &&
                        !palaceAccess(w, 0) &&
                        (w.emerald.roads[2].oath !== "Cut"
                          ? "Cut the Moth road and one other at their springs"
                          : "Cut a second royal road"),
                      w.winter &&
                        !gateExposed(w, 0) &&
                        "Gate exposed on day " + nextExposure(w),
                      w.bells &&
                        w.bells.rescued.length < 2 &&
                        2 - w.bells.rescued.length + " more evacuations",
                      w.cinder &&
                        broken(w) < 2 &&
                        "Free or slay both roaming drakes",
                      w.cinder &&
                        w.cinder.voices < voicesNeeded &&
                        voicesNeeded - w.cinder.voices + " more voices",
                      !w.cinder &&
                        campaignFor(w).target > p.seals.length &&
                        campaignFor(w).target -
                          p.seals.length +
                          " more chapter sites",
                      holdings(w, 0) < 5 &&
                        5 - holdings(w, 0) + " more estates",
                      p.wins < siegeWins(w, 0) &&
                        siegeWins(w, 0) - p.wins + " more victories",
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </>
                )}
              </p>
            </>
          ) : (
            <>
              {opponents.length > 0 && (
                <>
                  <div className="faces">
                    {opponents.map((id, i) => (
                      <Face
                        key={i}
                        id={id}
                        save={type === "field" ? w.sides[1].save : undefined}
                      />
                    ))}
                  </div>
                  <p>
                    {type === "field"
                      ? "Rival army"
                      : "Level " + difficulty(w, selected) + " guards"}
                    {["F", "D"].includes(v.kind) && type === "neutral"
                      ? " · Three waves"
                      : ""}{" "}
                    · {loot!.xp} XP · {loot!.gems} gems · gear
                  </p>
                  {q && (
                    <CampaignPlan
                      w={w}
                      q={q}
                      title={locationName(w, selected)}
                      edit={edit}
                    />
                  )}
                  {loot?.outgrown && (
                    <p>
                      {type === "field"
                        ? "Reduced XP · Your army outlevels this company. Captured gear is unaffected."
                        : "Reduced XP · Send a lower-level company to train against these guards."}
                    </p>
                  )}
                  {type === "field" && (
                    <Scouting w={w} at={selected} lead={lead} />
                  )}
                </>
              )}
              {!visible && !capital && (
                <p>Beyond your scouts’ current sight.</p>
              )}
              {w.patrols.includes(selected) && (
                <p className="risk">A roaming patrol blocks this road.</p>
              )}
              {provisions}
              {!redirect && (
                <p>
                  {route
                    ? cost +
                      " movement points" +
                      (type ? " · Battle ends movement" : "")
                    : closed
                      ? "A storm has sealed this crossing."
                      : "Scout closer or clear a path through the guards first."}
                </p>
              )}
            </>
          )}
          {redirect || (
            <button
              className="secondary royalAction"
              disabled={!affordable && !partial}
              onClick={() => marchTo(selected)}
            >
              {type && !partial ? <Swords size={16} /> : <Flag size={16} />}
              {action}
            </button>
          )}
        </>
      )}
    </section>
  );
}
function Goals({ w }: { w: World }) {
  if (w.road) return <CrownProgress w={w} />;
  const p = w.sides[0],
    c = campaignFor(w);
  return (
    <div className="warGoals">
      <h3>{ready(w, 0) ? "March on " + c.citadel : "Road to " + c.citadel}</h3>
      <p>
        {w.cinder ? "Break both dragon bonds" : objective(w.chapter)}{" "}
        <strong>
          {roadSeals(w)}/{c.target}
        </strong>
      </p>
      {w.cinder && (
        <p>
          Clan voices{" "}
          <strong>
            {w.cinder.voices}/{voicesNeeded}
          </strong>
        </p>
      )}
      {w.karth && (
        <>
          <p>
            {unionsReady(w)}/3 guilds <strong>{secured(w)}/3 switches</strong>
          </p>
          <p>
            {w.karth.strike
              ? "Strike until day " + w.karth.strike
              : w.karth.cannon
                ? "Siege cannon ready"
                : "Capture the foundry and cast the cannon, or unite the three guilds."}
          </p>
        </>
      )}
      {w.emerald && (
        <p>
          {pledged(w)}/3 pledges <strong>{cuts(w)} roads cut</strong>
        </p>
      )}
      {w.bells && (
        <p>
          Evacuate villages{" "}
          <strong>{Math.min(2, w.bells.rescued.length)}/2</strong>
        </p>
      )}
      <p>
        Hold estates <strong>{holdings(w, 0)}/5</strong>
      </p>
      <p>
        {w.renown ? "Win field battles" : "Win battles"}{" "}
        <strong>
          {p.wins}/{siegeWins(w, 0)}
        </strong>
      </p>
      {w.renown && (
        <p>
          Open the Royal Dominion <strong>{w.renown[0].opened.length}/5</strong>
        </p>
      )}
      {w.winter && (
        <p>
          {gateExposed(w, 0)
            ? "Siege window open"
            : "Gate exposed · Day " + nextExposure(w)}
          <strong>
            {w.winter.lanes.filter((l) => l.stage === 3).length}/2 safe
          </strong>
        </p>
      )}
      {ready(w, 1) && (
        <p className="risk">The rival can now besiege your capital.</p>
      )}
    </div>
  );
}
function timeLeft(w: World) {
  const days = (w.sides[0].work?.ready ?? w.day) - w.day;
  return days + (days === 1 ? " day left" : " days left");
}
function Garrison({
  w,
  edit,
  focus,
}: {
  w: World;
  edit: Edit;
  focus: boolean;
}) {
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    if (focus) {
      panel.current?.focus({ preventScroll: true });
      panel.current?.scrollIntoView({ block: "center" });
    }
  }, [focus]);
  const p = w.sides[0],
    save = p.save,
    guards = p.garrison ?? [];
  const reserves = save.roster
    .filter(
      (id) => !save.team.includes(id) && !deployedElsewhere(p).includes(id),
    )
    .sort(highestLevelFirst(save));
  const [choosing, choose] = useState(false);
  const lineup = guards.length
    ? gateTeam(p)
    : foes(w, { attacker: 1, at: home[0], type: "gate" });
  const militia = difficulty(w, home[0]);
  return (
    <section
      tabIndex={-1}
      ref={panel}
      className="garrison"
      aria-label="Castle garrison"
    >
      <div className="gateRow">
        <div>
          <small>
            {guards.length
              ? "Gate defense · " + guards.length + "/4"
              : "0/4 posted · Militia · Level " + militia}
          </small>
          <h3>Castle garrison</h3>
        </div>
        <div className="faces">
          {lineup.map((id, i) => {
            const hired = guards.length > 0 && i >= guards.length;
            return (
              <span
                key={i}
                title={
                  (hired
                    ? "Mercenary · "
                    : !guards.length
                      ? "Militia · "
                      : "") + names[id]
                }
                className={hired ? "hiredGuard" : ""}
              >
                <Face
                  id={id}
                  save={guards.length && !hired ? save : undefined}
                />
              </span>
            );
          })}
        </div>
        <button
          className="secondary"
          disabled={!reserves.length}
          onClick={() => choose(!choosing)}
        >
          {choosing ? "Done" : guards.length ? "Manage guards" : "Post guards"}
        </button>
      </div>
      <p>
        {!reserves.length
          ? "Summon a reserve knight to command the gate. The militia defends automatically until then."
          : guards.length
            ? "Your guards fight first if besieged. " +
              (guards.length < 4 ? "Mercenaries fill empty slots. " : "") +
              (guards.length === 4 && p.position !== home[0]
                ? "Return home to exchange parties."
                : "")
            : "Choose up to four reserves to fight at the gate. Your marching party returns if the gate falls."}
      </p>
      <ReliefReport w={w} side={0} />
      {w.road && <SignalReport w={w} defender={0} />}
      {guards.length > 0 && (
        <p className={matchesMilitia(w, 0, guards) ? "" : "risk"}>
          Posting guards replaces the level {militia} militia.{" "}
          {guards.length === 4 &&
            !matchesMilitia(w, 0, guards) &&
            "This squad falls below the militia’s level. Gear, skills and injuries also matter."}
        </p>
      )}
      {choosing && (
        <div className="guardPicker">
          <small>First guard leads · Select again to recall</small>
          <div>
            {reserves.map((id) => {
              const active = guards.includes(id);
              const days = wounded(w, 0, id);
              return (
                <button
                  key={id}
                  disabled={!active && guards.length === 4}
                  aria-pressed={active}
                  onClick={() =>
                    edit((next) =>
                      postGuards(
                        next,
                        active
                          ? guards.filter((i) => i !== id)
                          : [...guards, id],
                      ),
                    )
                  }
                >
                  <Face id={id} save={save} />
                  <span>
                    {names[id]} · Lv {knightLevel(save, id)}
                    <em>
                      {days
                        ? days + "d wounded"
                        : guards[0] === id
                          ? "Captain"
                          : active
                            ? "On duty"
                            : "Reserve"}
                    </em>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
      {guards.length > 0 && (
        <div className="guardActions">
          <button
            className="link"
            onClick={() => edit((next) => postGuards(next, []))}
          >
            Recall all
          </button>
          {guards.length === 4 && p.position === home[0] && (
            <button className="secondary" onClick={() => edit(swapCompanies)}>
              Swap with marching party
            </button>
          )}
        </div>
      )}
    </section>
  );
}
function Town({
  inspectGate,
  locate,
  w,
  edit,
  manage,
}: {
  w: World;
  edit: Edit;
  manage: () => void;
  inspectGate: boolean;
  locate: (id: number) => void;
}) {
  const [model, showModel] = useState(true);
  const [workshop, inspect] = useState<{ id: number; tier: number }>();
  const vista = useRef<HTMLDivElement>(null);
  const plans = useRef<HTMLDivElement>(null);
  const p = w.sides[0],
    income = daily(w, 0);
  const tier = keepTier(p),
    castle = project(p, keepId),
    plan = keepPlan(p),
    count = finishedAtTier(p);
  const upgrading = p.work?.id === keepId ? p.work : undefined,
    rushCost = laborCost(w, 0);
  return (
    <section className="royalTown">
      <div
        ref={vista}
        className={"keepVista" + (model ? " townScene" : "")}
        style={{ backgroundImage: "url(/" + scenery[w.chapter] + ".webp)" }}
      >
        {model && (
          <CastleView
            edit={edit}
            inspect={(id, tier) => inspect({ id, tier })}
            w={w}
            locate={locate}
            construct={(id) => edit((next) => build(next, 0, id))}
          />
        )}
        {workshop && (
          <WorkshopBook
            w={w}
            initial={workshop}
            close={() => inspect(undefined)}
            construct={(id) => {
              inspect(undefined);
              edit((next) => build(next, 0, id));
              vista.current?.scrollIntoView({ block: "nearest" });
            }}
          />
        )}
        <div>
          <small>
            {tierNames[tier]} · {count}/{buildings.length} at tier {tiers[tier]}
          </small>
          <h1>{campaignFor(w).homeland}</h1>
          <p>
            {p.work
              ? project(p, p.work.id).name +
                " · " +
                timeLeft(w) +
                " · Ready day " +
                p.work.ready
              : castle.available
                ? "Your keep is ready to upgrade."
                : count === buildings.length
                  ? "Stone citadel complete."
                  : tier === 1
                    ? "Select a plot to build."
                    : "Select a building to upgrade."}
          </p>
        </div>
        <button
          className="secondary townMode"
          onClick={() => showModel(!model)}
        >
          <Castle size={16} />
          {model ? "Landscape" : "3D town"}
        </button>
      </div>
      <button
        className="blueprintJump"
        onClick={() => plans.current?.scrollIntoView({ block: "start" })}
      >
        <Hammer size={16} /> Building plans <ChevronRight size={16} />
      </button>
      <section className="keepProgress" aria-label="Castle upgrades">
        <ol>
          {[1, 2, 3].map((n) => (
            <li
              key={n}
              aria-current={tier === n ? "step" : undefined}
              className={
                n < tier
                  ? "reached"
                  : upgrading && n === castle.target
                    ? "rising"
                    : ""
              }
            >
              <Castle size={18} />
              <span>
                {tiers[n]} · {tierNames[n]}
              </span>
            </li>
          ))}
        </ol>
        <div>
          <div>
            <strong>
              {upgrading
                ? castle.name + " · " + timeLeft(w)
                : plan.ready
                  ? tier === 3
                    ? "Citadel complete"
                    : "Upgrade to " + castle.name
                  : count +
                    "/" +
                    plan.required +
                    " buildings at tier " +
                    tiers[tier]}
            </strong>
            <p>
              {upgrading
                ? "Ready day " +
                  upgrading.ready +
                  " · Your buildings remain active."
                : tier === 3
                  ? count === 9
                    ? "All nine buildings are fully upgraded."
                    : "Upgrade the remaining buildings to stone."
                  : castle.available
                    ? castle.benefit
                    : p.grand
                      ? "Finish " +
                        plan.required +
                        " buildings at this tier." +
                        (plan.proven
                          ? ""
                          : " Also earn a campaign seal, specialize a town or win ten battles.")
                      : "Finish all nine at this tier to unlock the " +
                        castle.name +
                        "."}
            </p>
          </div>
          {upgrading ? (
            <progress
              aria-label="Castle upgrade progress"
              max={castle.time}
              value={castle.time - (upgrading.ready - w.day)}
            />
          ) : (
            tier < 3 && (
              <div className="keepCost">
                <span>
                  {castle.gold.toLocaleString()} gold · {castle.wood} wood ·{" "}
                  {castle.stone} stone
                </span>
                <button
                  className="secondary"
                  disabled={!canBuild(p, keepId)}
                  onClick={() => {
                    edit((next) => build(next, 0, keepId));
                    vista.current?.scrollIntoView({ block: "nearest" });
                  }}
                >
                  <Hammer size={15} /> Upgrade castle · {castle.time} days
                </button>
              </div>
            )
          )}
        </div>
      </section>
      <DistrictChoice
        w={w}
        edit={edit}
        onBuild={() => vista.current?.scrollIntoView({ block: "nearest" })}
      />
      <div className="dailyIncome">
        <strong>Daily income</strong>{" "}
        {Object.entries(income).map(([name, n]) => (
          <span key={name}>
            +{n} {name}
          </span>
        ))}
      </div>
      <BuilderGuild w={w} />
      {rushCost > 0 && (
        <button
          className="secondary"
          disabled={p.save.gold < rushCost}
          onClick={() => edit((next) => hireBuilders(next, 0))}
        >
          <Hammer size={15} />
          Hire builders · Finish tomorrow for {rushCost} gold
        </button>
      )}
      <div className="builderBar">
        <h2>Construction</h2>
        <button
          className="browseRooms"
          onClick={() => inspect({ id: 0, tier: buildingLevel(p, 0) || 1 })}
        >
          <BookOpen size={15} /> Workshops
        </button>
        <span>
          {p.work
            ? "Builders busy · " + timeLeft(w)
            : buildings.filter((_, i) => canBuild(p, i)).length + " available"}
        </span>
        <button
          className="link"
          onClick={() => vista.current?.scrollIntoView({ block: "start" })}
        >
          View castle ↑
        </button>
      </div>
      <div className="construction" ref={plans}>
        {buildings.map((_, i) => {
          const {
            name: label,
            benefit,
            gold,
            wood,
            stone,
            time,
            level,
            target,
            available,
          } = project(p, i);
          const done = !available && p.work?.id !== i;
          return (
            <button
              key={i}
              className={
                done ? "finished" : p.work?.id === i ? "buildingNow" : ""
              }
              disabled={!canBuild(p, i)}
              onClick={() => {
                edit((next) => build(next, 0, i));
                if (model) vista.current?.scrollIntoView({ block: "nearest" });
              }}
            >
              <BuildingArt id={i} />
              <small>
                {done
                  ? "Built · Tier " + tiers[level]
                  : p.work?.id === i
                    ? (level && !p.work.district
                        ? "Upgrading · "
                        : "Building · ") + timeLeft(w)
                    : (level ? "Upgrade to " + tiers[target] : "Build") +
                      " · " +
                      time +
                      "d"}
              </small>
              <h3>{label}</h3>
              <p>{benefit}</p>
              {p.work?.id === i ? (
                <progress
                  aria-label={label + " progress"}
                  max={time}
                  value={time - (p.work.ready - w.day)}
                />
              ) : (
                !done && (
                  <em>
                    <span className={p.save.gold < gold ? "shortage" : ""}>
                      {gold} gold
                    </span>{" "}
                    ·{" "}
                    <span className={p.wood < wood ? "shortage" : ""}>
                      {wood} wood
                    </span>{" "}
                    ·{" "}
                    <span className={p.stone < stone ? "shortage" : ""}>
                      {stone} stone
                    </span>
                  </em>
                )
              )}
            </button>
          );
        })}
      </div>
      <button className="secondary" onClick={manage}>
        <Flag size={16} />
        Field command · {armies(p).length}/{companyLimit(w, 0)} armies
      </button>
      <section className="charters">
        <small>
          Castle charters · Choose once per campaign at building tier II
        </small>
        <div>
          {charters.map(({ id, paths }) => {
            const chosen = p.branches?.[id];
            return (
              <article key={id}>
                <h3>{buildings[id][0]}</h3>
                {paths.map(
                  ([label, benefit]) =>
                    (!chosen || chosen === label) && (
                      <button
                        key={label}
                        disabled={!!chosen || buildingLevel(p, id) < 2}
                        aria-pressed={chosen === label}
                        onClick={() =>
                          edit((next) => specializeTown(next, 0, id, label))
                        }
                      >
                        {label}
                        <span>{benefit}</span>
                      </button>
                    ),
                )}
              </article>
            );
          })}
        </div>
        <p>
          Castle towns ·{" "}
          {strongholds(w, 0)
            .slice(1)
            .map((i) => w.map[i].name)
            .join(" · ") ||
            "Capture a fortified village to raise armies there."}
        </p>
      </section>
      <Garrison w={w} edit={edit} focus={inspectGate} />
    </section>
  );
}
function Journal({
  w,
  edit,
  locate,
  deploy,
  inspect,
}: {
  deploy: (id: number) => void;
  inspect: (id: number) => void;
  w: World;
  edit: Edit;
  locate: (i: number) => void;
}) {
  const c = campaignFor(w),
    r = w.sides[1],
    routes = supplies(w, 0),
    income = daily(w, 0);
  return (
    <section className="royalTown journal">
      <small>
        Campaign {numerals[w.chapter]} · {w.veteran ? "Veteran" : "Normal"} ·
        Autosaved locally
      </small>
      <h1>War chronicle</h1>
      {w.reign && <p>Second Reign · {summaryOf(w.reign)}</p>}
      <SeedLabel w={w} />
      <MusterRoll w={w} deploy={deploy} inspect={inspect} locate={locate} />
      <Dispatches w={w} locate={locate} />
      <RegionBook {...{ w, edit, locate }} />
      <RoadStories w={w} locate={locate} />
      <TalesPanel {...{ w, edit, locate }} />
      <p>
        {w.cinder
          ? "Mardok’s crown steals the breath of sleeping children. Break the bonds on Sarra and Orruk before the clans fall silent."
          : c.story}
      </p>
      <StoryShelf w={w} />
      <div className="rivalSigil">
        <Face id={c.enemy} />
        <div>
          <h3>
            {names[c.enemy]} · {houses[readSociety(w, 1).house].name} ·{" "}
            {c.citadel}
          </h3>
          <p>
            {holdings(w, 1)} estates · {r.wins} victories ·{" "}
            {w.road
              ? w.road.intention + " · " + delegates(w, 1).length + "/3 votes"
              : r.seals.length + "/" + c.target + " objectives"}{" "}
            · {tierNames[keepTier(r)]} · {r.built.length} buildings
          </p>
        </div>
      </div>
      <div className="dailyIncome">
        <strong>Daily income</strong>
        {Object.entries(income).map(([name, n]) => (
          <span key={name}>
            +{n} {name}
          </span>
        ))}
      </div>
      {w.grand && (
        <section className="supplyReport">
          <h3>Supply roads · {routes.isolated.length} cut off</h3>
          <p>
            Guards, enemy estates and hostile companies block wagons. Isolated
            estates keep only a third of their main yield.
          </p>
          {routes.isolated.map((i) => (
            <button key={i} className="link" onClick={() => locate(i)}>
              {w.map[i].name} · {localYield(w.map[i].kind)} daily →
            </button>
          ))}
          <p>
            Stables cut movement costs by 40% on roads around supplied villages
            and adjacent holdings. {routes.relays.size} sites served.
          </p>
          {w.bells && (
            <p>
              Foraging costs 20 extra MP per step in unprovisioned territory, or
              5 with tier III Stables. A dawn flame supplies your entire parish.
              The risen supply the king in theirs. Defeat them or light either
              flame to break that link.
            </p>
          )}
          {w.road && (
            <p>
              Outside the home districts, each step costs extra MP for foraging.
              Linked estates feed their own land. Linked villages and fortified
              estates also supply neighbouring sites. A fort can feed riders
              even when the road home is cut. Bridges and ferry crossings keep
              their usual price. Tier III Stables reduce foraging from 20 to 5
              MP per step.
            </p>
          )}
          {keepTier(w.sides[0]) === 1 && !w.reign?.trials.includes("lone") && (
            <p>
              Leave a captured village unoccupied to commission a second company
              for 320 gold.
            </p>
          )}
        </section>
      )}
      <p>
        On day one of every week, {c.event} grants both realms extra {c.yield}.{" "}
        {w.veteran
          ? "The rival marches every day."
          : w.road
            ? "Darius musters on days 2 and 4, then marches every day."
            : "The rival spends alternate days mustering reserves early in the campaign."}
      </p>
      <p>
        Your keep grants one attack point per tier at dawn, shared by all your
        companies. Clear a dragon lair or equipment dungeon in person, then open
        Gear hunts beside your MP to replay from anywhere. Each hunt costs 1 AP
        and no movement. Injuries still count. Unused points expire at dawn.
      </p>
      <p>
        Red territory blocks travel until its defenders fall. Elite guards hold
        each bridge. Defeating them opens that crossing for both armies. Both
        banks have dragon lairs and all three gear dungeons.
      </p>
      <p>
        Tap a location twice to ride. Roads and bridges cost 10 movement points,
        open ground 16 and rough ground 23. Diagonal steps cost about 40% more.
        Unspent movement expires at dawn. Stables add 125, 175 or 225 points
        each day as they improve. Explore the mist to reveal sites and caches.
        Capture mines and villages to fund your castle.{" "}
        {w.cinder ? (
          "Open Dragon bonds. Hold and pledge clan halls to gather voices. Free both drakes and rally the clans at the Bell House, or break the bonds by any means and attack Basalt Citadel with " +
          voicesNeeded +
          " voices, five estates and " +
          siegeWins(w, 0) +
          " victories. Mardok needs two lairs, " +
          domination +
          " crown power, five estates and " +
          siegeWins(w, 1) +
          " victories."
        ) : w.karth ? (
          "Open Deep rails. Descend at Copperhall or a captured lift. Free the three guilds and hold two rail switches for a three-day strike. Or capture the foundry and cast a cannon, then hold five estates, claim three mines and win " +
          siegeWins(w, 0) +
          " battles to besiege Durgrim."
        ) : w.emerald ? (
          "Open Living roads to pledge the three houses and summon the council. For a siege, cut the Moth road and one other at their springs, hold five estates, restore three shrines and win " +
          siegeWins(w, 0) +
          " battles. Aurelion needs a western house to attack Starfall."
        ) : w.winter ? (
          "Use Pass forecast to guide the two villages to safety or attack Winter Throne when its gate is exposed with five estates, two claimed towers and " +
          siegeWins(w, 0) +
          " victories. The Ice Queen needs a western camp. Spend a signal to burn her engines or send supplies to expose her gate early."
        ) : w.bells ? (
          "To break the bell, light all three sanctuaries and clear one ruin in each parish. For a siege, evacuate two villages, hold five estates, clear three ruins and win " +
          siegeWins(w, 0) +
          " battles. The king needs " +
          siegeWins(w, 1) +
          " wins, three ruins and five estates."
        ) : w.road ? (
          "Both grain villages protect the home districts with Defense up and Counterattack for two turns. Capture one to disrupt that protection. An iron mine or a tier II Blacksmith enables a siege."
        ) : w.mandate ? (
          <>
            Hold five estates, complete the chapter objective and win{" "}
            {siegeWins(w, 0)} battles to besiege {c.citadel}. {names[c.enemy]}{" "}
            needs {siegeWins(w, 1)} victories to attack {c.homeland}.{" "}
            {w.mandate.path !== "force" && (
              <>
                The accord offers another way to win. Earn {accordWins(w)}{" "}
                victories and {c.target} seals, then keep two western seats
                through three dawns. Your allies’ seats count while the alliance
                holds. Losing your second seat at dawn resets the talks.
              </>
            )}
          </>
        ) : (
          <>
            Each crown needs five estates, the chapter objective and{" "}
            {siegeWins(w, 0)} victories to siege.
          </>
        )}{" "}
        A siege requires breaking the gate and beating the returning army.
      </p>
      {fieldAttrition(w) && (
        <p>
          After winning in the field or defending the keep, survivors carry
          their remaining health into field fights
          {w.road ? ", gate assaults" : ""} and last stands until their side’s
          next turn. Each knight recovers to at least 25% of current maximum
          health between fights. Send a fresh company before the enemy regroups.
        </p>
      )}
      <p>
        {(w.grand || w.renown) && (
          <>
            The winner takes the defeated company’s equipped gear. The
            quartermaster fits compatible spares first. Each stripped knight can
            draw a basic weapon and chestplate once per campaign if needed.{" "}
          </>
        )}
        {allowsRally(w) && (
          <>
            Once a week each kingdom can rally one defeated company at its
            refuge. Within two days, spend 125 MP on the watch or pay 240 gold
            and 4 ore for surgeons to heal wounds and bolster the next field
            battle.{" "}
          </>
        )}
        {w.grand && (
          <>
            The company retreats to the nearest free stronghold. Two consecutive
            field defeats within seven days send it to the capital to regroup.
            For seven days, scouts remember how much health the opposing company
            had left. Use Review Company to compare a reserve that can reach
            them today without spending MP on the preview.{" "}
          </>
        )}
        When rival armies both survive {maxRounds} rounds, the defender holds
        and the attacker retreats. Defeating the rival army gives you every
        piece of equipment its four fighters wore. Fight at camps, shrines,
        ruins, dungeons and lairs for fresh spoils every seven days. Towers pay
        gems daily. Patrols leave war camps at the start of the week. Defeat
        sends the company home. Fallen units recover over three days. After a
        defeat each injured knight loses half their HP and slows their company
        to half movement. The penalty applies once per company. Healing and the
        Infirmary speed recovery.
      </p>
      <p>
        A hostile army marching beside your field company must fight it.
        Diagonal steps count if the ground is passable. A castle uses its own
        siege rules.{" "}
        {w.reign?.trials.includes("foot")
          ? "Your No recall oath prevents teleporting home."
          : "Choose Castle recall beside End turn to teleport the selected company home for free. Your companies share one use each week, even at zero MP."}
      </p>
      <p>
        In Castle, post up to four reserve knights at the gate. The first leads.
        Hirelings fill empty positions. If the garrison holds, the marching
        party stays in the field. At home you can swap two full parties.
      </p>
      <p>
        New recruits start with 85% of your party’s median XP. Duplicate summons
        give training XP in Knights. Forge equipment from the Knights screen.
        This campaign’s resources stay here.
      </p>
      <h2>Realm council</h2>
      <p>
        Your ruling faction sets the economy and faction power. Each campaign
        retains its own starting knights. Use Realm to manage taxation, trade
        and research. Villages expand your population limit and turn prosperity
        into gold. Relief restores loyalty. Tribute pays quickly at the cost of
        growth.
      </p>
      <h2>Territory and supply</h2>
      <p>
        Fortify an estate from the map to station militia and protect its roads.
        At the start of each week a caravan sets out from the most distant
        connected estate. It moves six steps each day. Ride within three steps
        to escort it or land on a rival caravan to intercept it. Unguarded
        wagons can also be taken by blocking the road.
      </p>
      <p>
        Armies within seven walking steps reinforce a fight with their
        commander’s effect for two turns and earn half XP on victory. On the
        forest edge, set an ambush to conceal your company until it marches or a
        rival comes within two steps. Hidden armies cannot reinforce allies.
      </p>
      {w.grand && (
        <p>
          Red arrows mark places visible enemies might reach on their next
          march. The estimate uses ordinary roads across explored ground. Hidden
          companies, special routes and supplies can change the outcome. Choose
          Preview shorter ride to check an earlier stop before committing. Stop
          short rides there and keeps your destination. Withdraw rides toward
          home and clears the route. Both avoid the estimated reach of visible
          companies. Hidden patrols can still intercept.
        </p>
      )}
      <h2>Field command</h2>
      <p>
        Open Manage armies to choose a commander and up to three companions. A
        reinforced keep allows two armies and a citadel allows three. Hirelings
        fill empty slots without earning XP. Each army scouts, rides and fights
        separately. Select a commander to continue their route. Army I defends
        the capital after a breach. Disband other armies at home before moving.
      </p>
      {w.grand && (
        <p>
          With Barracks, one company per day can drill before moving at the
          capital or a castle town. Spend 45 gold per trainee and all of that
          company’s movement to reach the next level. Tier II Barracks grant two
          levels to knights five or more levels below the drill limit. Open
          Manage armies to see who can train. Field victories earn less XP if
          the winning company averages at least three levels above its opponent.
        </p>
      )}
      {w.grand && (
        <p>
          Crossed swords mark a countermarch. Blue means your scouts can counter
          the last winning captain. Red warns that the rival knows your opening.
          If that captain leads the next field battle on this tile within seven
          days, their company suffers Shock and Speed down for two turns. Fight
          under another captain to foil the plan. If the same captain wins
          again, the scouts renew the plan for another seven days.
        </p>
      )}
      <h2>Castle upgrades</h2>
      <p>
        {w.grand
          ? "Build any five timber buildings to reinforce your keep. Six reinforced buildings and a campaign seal, town specialization or ten victories unlock the citadel."
          : "Finish all nine buildings at tier I to reinforce your keep in five days. Upgrade all nine to tier II to build a stone citadel in seven days."}{" "}
        Buildings keep their current bonuses until the upgrade finishes at dawn.
        For ordinary buildings you can hire extra builders at 65 gold per day
        saved to finish tomorrow.{" "}
        {w.grand &&
          "One crew is available each week. Connect a sawmill and a quarry for a second. At tier III you can hire daily."}
      </p>
      <h2>Campaign honours</h2>
      <p>
        Win to keep honours on this realm’s banner. Complete all nine buildings
        for Master builder, hold ten estates for High steward, or finish with
        ten knights for Recruiter.
      </p>
      <h2>Dispatches</h2>
      {w.log.map((t, i) => (
        <p key={i}>{t}</p>
      ))}
    </section>
  );
}
