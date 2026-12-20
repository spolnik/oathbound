import { campaignFor } from "./counterclaim";
import {
  canSignal,
  campDay,
  campStatus,
  occupiedValleys,
  nextExposure,
} from "./winter";
import { belfry, clans, freed, sky, wind, wings } from "./cinder";
import {
  charterTargets,
  charterCost,
  replacementSeat,
  refusesVote,
} from "./crown";
import { home } from "./realms";
import { season } from "./tales";
import type { World } from "./world";
import { names, scenery } from "../game";
export type Dispatch = {
  day: number;
  title: string;
  report: string;
  target?: number;
  art: string;
  victories: number;
  estates: number;
  season: string;
  read?: boolean;
};
export function writeDispatch(w: World, cut: number[]) {
  if (
    !w.grand ||
    w.winner !== undefined ||
    w.day <= 1 ||
    w.day % 7 !== 1 ||
    w.dispatches?.[0]?.day === w.day
  )
    return;
  const [p] = w.sides,
    c = campaignFor(w),
    road = w.road,
    prior = w.dispatches?.[0];
  const estates = w.map.filter((v) => v.owner === 0 && v.kind !== "C").length;
  const edition = {
    day: w.day,
    victories: p.wins,
    estates,
    season: season(w)[0],
  };
  const file = (
    title: string,
    report: string,
    target?: number,
    art = scenery[w.chapter],
  ) => {
    (w.dispatches ??= []).unshift({ ...edition, art, report, target, title });
    w.dispatches.length = Math.min(12, w.dispatches.length);
  };
  const lost = road?.supply[0].find((i) => w.map[i].owner === 1);
  if (road?.ceremony) {
    const { side, dawn } = road.ceremony;
    const [town] = charterTargets(w, 0);
    if (town !== undefined)
      return file(
        "A letter from the watch",
        w.map[town].name +
          " offers to break with Darius. Before day " +
          dawn +
          ", pay " +
          charterCost +
          " gold in the war council to back its independence. The watch will hold the town against both armies.",
        town,
        "court",
      );
    return file(
      side ? "A crown for Darius" : "The bells of Ironhold",
      side
        ? "His delegates gather on day " +
            dawn +
            ". Check the war council for an appeal or seize a pledged town before the bells ring."
        : "Keep three delegates safe until dawn on day " +
            dawn +
            ". Post a company at a cut-off town to escort its delegate.",
      road.pledges[side][0],
      "court",
    );
  }
  if (lost !== undefined)
    return file(
      "Highcastle has our grain",
      "Rival soldiers have taken " +
        w.map[lost].name +
        ". Take it back to strengthen the gate. If both villages fall, a defeat for Company I near either village can end the war.",
      lost,
      "keep",
    );
  if (w.day === 8 && w.opening?.purse === "lost")
    return file(
      "A broken seal",
      "The paymaster slipped past the patrols with 520 gold for Darius. The ferrymen will still back you if you rebuild their landing.",
      road?.seats[0],
      "road",
    );
  if (w.winter) {
    const camp = occupiedValleys(w).sort(
      (a, b) => campDay(w, a) - campDay(w, b),
    )[0];
    if (camp !== undefined)
      return file(
        "Smoke in the west",
        w.map[camp].name +
          " · " +
          campStatus(w, camp) +
          ". Recapture the village to destroy the camp." +
          (canSignal(w, camp)
            ? " In Pass forecast you can burn the engines to buy time."
            : ""),
        camp,
        "keep",
      );
    if (cut.length)
      return file(
        "Snow on the road",
        "Reopen the road to " + w.map[cut[0]].name + " to restore deliveries.",
        cut[0],
        "road",
      );
    if (p.seals.length < 2) {
      const tower = w.winter.lanes
        .flatMap((l) => l.beacons)
        .find((id) => !p.seals.includes(id));
      return file(
        "Send a signal",
        "Claim any two towers. In Pass forecast, send firekeepers to supply the siege or burn the Queen’s engines.",
        tower,
      );
    }
    const convoy = w.winter.lanes.find((l) => l.stage === 1);
    if (convoy)
      return file(
        "Guard the sleds",
        "Protect the village and the crossing until the sleds reach the west bank.",
        convoy.village,
      );
    return file(
      "Winter Throne",
      "The gate is exposed " +
        (nextExposure(w) === w.day ? "today" : "on day " + nextExposure(w)) +
        ". Check Pass forecast to prepare a siege or evacuate the villages.",
      home[1],
      "keep",
    );
  }
  if (cut.length)
    return file(
      "The silent road",
      "No wagon came from " +
        w.map[cut[0]].name +
        ". The estate sends just a third of its main yield. Clear a road home to restore deliveries.",
      cut[0],
      "road",
    );
  if (p.contract?.stage === "map" && p.contract.target !== undefined)
    return file(
      "A road in faded ink",
      "Your allies have marked " +
        w.map[p.contract.target].name +
        " on the old chart. Search the site to recover the Moonshard.",
      p.contract.target,
      "book",
    );
  if (road) {
    if (road.intention === "Conquest")
      return file(
        "The siege train",
        "Darius has ordered the engines west. Post a garrison at Ironhold and keep both grain villages out of his hands.",
        home[0],
        "keep",
      );
    if (road.intention === "Surrender")
      return file(
        "A war of hunger",
        "Darius means to starve the capital. Guard your two supply villages before challenging him in the field.",
        road.supply[0][0],
        "road",
      );
    const replacement = replacementSeat(w);
    if (replacement !== undefined)
      return file(
        "The third company",
        "Darius needs a new vote. His third company is heading for " +
          w.map[replacement].name +
          ". " +
          (w.map[replacement].owner === 1
            ? "Seize the town before the escort arrives."
            : "Secure its roads and fortify the town to hold off his riders."),
        replacement,
        "court",
      );
    const seat =
      road.pledges[1].find((i) => !refusesVote(w, 0, i)) ??
      road.seats.find(
        (i) =>
          w.map[i].owner !== 0 &&
          !refusesVote(w, 0, i) &&
          !refusesVote(w, 1, i),
      );
    if (seat !== undefined)
      return file(
        "The price of a vote",
        "Darius is courting the towns. " +
          w.map[seat].name +
          " can deny him a delegate. Take the town, then fulfil its request in the war council.",
        seat,
        "court",
      );
  }
  if (w.portents?.boss) {
    const { at, id } = w.portents.boss;
    return file(
      "Tracks at dawn",
      names[id] +
        " was sighted at " +
        w.map[at].name +
        ". Check the latest sighting before setting out for the bounty.",
      at,
      "ashwing",
    );
  }
  if (w.cinder) {
    const c = w.cinder;
    if (c.rally)
      return file(
        "Guard the singers",
        "Hold the Bell House and two sworn halls until day " + c.rally + ".",
        belfry,
      );
    const i = c.bonds.findIndex((b) => !b.fate);
    if (i >= 0) {
      const { at, next, until } = sky(w, i);
      const safe = clans[wind(w.day).shelter];
      return file(
        "Wings over " + w.map[at].name,
        wings[i].name +
          " hunts here until day " +
          until +
          ", then flies to " +
          w.map[next].name +
          ". Trade is sheltered at " +
          safe.name +
          ". Open Dragon bonds to plan an interception.",
        at,
      );
    }
    if (freed(w) === 2)
      return file(
        "A song in the marsh",
        "Secure all three pledges and ring the bells at " +
          w.map[belfry].name +
          " to wake the children.",
        belfry,
      );
    return file(
      "The citadel waits",
      "Both bonds are broken. Check the siege requirements at Basalt Citadel and bring your strongest company.",
      home[1],
    );
  }
  const change = estates - (prior?.estates ?? 0);
  file(
    c.homeland + " sends word",
    change > 0
      ? "We hold " +
          change +
          " more estates than last week. Keep the roads open to protect their income."
      : c.story,
    home[0],
  );
}
