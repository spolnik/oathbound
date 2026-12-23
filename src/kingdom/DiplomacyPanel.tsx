import { Crown, Handshake, Shield, Swords, MapPin } from "lucide-react";
import { Face } from "../ui";
import {
  wonderWar,
  courtCost,
  courtPlan,
  wonderOf,
  wonderCut,
} from "./wonders";
import { houses } from "./economy";
import {
  seatOf,
  negotiate,
  pact,
  fee,
  envoy,
  decline,
  nameOf,
  allowed,
  type Treaty,
} from "./diplomacy";
import type { World } from "./world";
import "./diplomacy.css";

export function DiplomacyPanel({
  w,
  edit,
  first,
  locate,
}: {
  w: World;
  first?: number;
  edit: (fn: (next: World) => void) => void;
  locate: (i: number) => void;
}) {
  const rivals = w.sides.slice(1).map((_, n) => n + 1);
  if (first) rivals.sort((a, b) => Number(b === first) - Number(a === first));
  return (
    <section className="royalTown diplomacy">
      <small>
        Day {w.day} · {w.sides.filter((p) => !p.court?.fallen).length} crowns
        still standing
      </small>
      <h1>Diplomacy</h1>
      <p>
        {w.mandate?.path === "accord"
          ? "Allied houses holding western seats count toward your accord."
          : wonderWar(w)
            ? "Win the campaign or supply a river wonder for seven dawns."
            : "Take " + nameOf(w, 1) + " to win the campaign."}{" "}
        The story rival can agree to a truce. Defeat any other house at its
        capital to dissolve its realm.
      </p>
      <div className="treatyTerms">
        <span>
          <Handshake size={18} /> Allies trade 35 gold daily, open roads, share
          scouting and grant Defense up and Regeneration in nearby fights.
        </span>
        <span>
          <Shield size={18} /> A truce closes both borders for seven days, then
          war resumes. Leaving an alliance starts a truce.
        </span>
        <span>
          <Swords size={18} /> At war you can attack armies and capture land.
          From week three a neutral neighbor may declare war.
        </span>
      </div>
      <div className="embassies">
        {rivals.map((i) => {
          const p = w.sides[i],
            r = pact(w, 0, i),
            seat = seatOf(w, i),
            name = nameOf(w, i);
          const bid = courtPlan(w, i);
          const keeps = w.marches?.sites
            .filter((id) => w.map[id].owner === i)
            .map((id) => w.map[id].name);
          const Banner =
            r.status === "Alliance"
              ? Handshake
              : r.status === "War"
                ? Swords
                : Shield;
          const others = w.sides.flatMap((king, k) =>
            k > 0 &&
            k !== i &&
            !king.court?.fallen &&
            pact(w, i, k).status !== "Neutral"
              ? [nameOf(w, k) + " · " + pact(w, i, k).status]
              : [],
          );
          return (
            <article
              data-requested={first === i || undefined}
              aria-label={name}
              key={i}
              style={{ borderTopColor: p.court?.color ?? "#b84740" }}
            >
              <div className="ambassador">
                <Face id={p.save.team[0]} />
                <div>
                  <small>
                    {p.society && houses[p.society.house].name} · {p.wins} wins
                  </small>
                  <h3>{name}</h3>
                  <strong data-relation={r.status}>
                    <Banner size={15} />
                    {p.court?.fallen ? "Fallen" : r.status}
                    {r.expires && " · " + (r.expires - w.day) + " days left"}
                  </strong>
                </div>
              </div>
              {!p.court?.fallen && (
                <>
                  <button className="findCourt" onClick={() => locate(seat)}>
                    <MapPin size={14} />
                    {w.map[seat].name} ·{" "}
                    {w.map.filter((v) => v.owner === i).length} holdings
                  </button>
                  {bid &&
                    (w.wonder?.side === i ? (
                      <button
                        className="courtClaim"
                        onClick={() => locate(w.wonder!.at)}
                      >
                        <b>
                          <Swords size={15} /> {wonderOf(w, i)[0]} ·{" "}
                          {wonderCut(w)
                            ? "Road cut"
                            : w.wonder.dawn - w.day + "d left"}
                        </b>
                        {w.map[w.wonder.at].fortified && (
                          <span className="courtWalls">
                            <Shield size={14} /> Fortified · +18% defender
                            health
                          </span>
                        )}
                        Take {w.map[w.wonder.at].name} or the capital. Cutting
                        supplies delays victory. No truce while building.
                      </button>
                    ) : (
                      !w.wonder && (
                        <p className="keepTerms">
                          <b>
                            {wonderOf(w, i)[0]} ·{" "}
                            {bid.regroup
                              ? "Regrouping"
                              : bid.ready && bid.sites.length
                                ? "Ready to build"
                                : bid.ready && bid.losses.length > 0
                                  ? "Seeking another site"
                                  : "Claim to the throne"}
                          </b>
                          {p.wins}/{courtCost.wins} wins · {bid.lands}/
                          {courtCost.lands} estates ·{" "}
                          {p.save.gold >= courtCost.gold
                            ? "Funded"
                            : "Needs 3,000 gold"}
                          <br />
                          {bid.losses.map((loss) => (
                            <button
                              key={loss.at}
                              className="courtLoss"
                              onClick={() => locate(loss.at)}
                            >
                              <MapPin size={16} />
                              <span>
                                Lost works · {w.map[loss.at].name}
                                <small>
                                  Avoiding this site until day {loss.until}
                                </small>
                              </span>
                            </button>
                          ))}
                          {bid.regroup
                            ? "Holding funds until the army recovers on day " +
                              bid.fit +
                              "."
                            : !bid.free
                              ? "A treaty with a crown prevents a bid."
                              : !bid.estates.length
                                ? "Needs a river estate open to both crowns."
                                : !bid.plots.length
                                  ? "River estate held. Supply road cut."
                                  : !bid.sites.length
                                    ? "No other supplied river estate."
                                    : "River estate secured."}{" "}
                          From day {courtCost.day}, a bid means war with both
                          crowns for seven supplied dawns.
                        </p>
                      )
                    ))}
                  {envoy(w, i) && (
                    <p style={{ color: "var(--gold)" }}>
                      {envoy(w, i)!.status === "Alliance"
                        ? "A shared enemy threatens our border. Stand with us."
                        : "We are losing ground. Grant us seven days of peace."}{" "}
                      <b>Offer expires in {envoy(w, i)!.until - w.day}d.</b>{" "}
                      <button
                        className="link"
                        onClick={() => edit((next) => decline(next, i))}
                      >
                        Decline
                      </button>
                    </p>
                  )}
                  {!!keeps?.length && (
                    <p className="keepTerms">
                      <b>{keeps.join(" · ")}</b>
                      {r.status === "War"
                        ? "Only captured keeps count. A truce closes the border."
                        : r.status === "Truce"
                          ? "You can attack when the truce ends" +
                            (r.expires ? " on day " + r.expires : "") +
                            "."
                          : "Only your own keeps count toward four. An alliance grants passage and protects their keeps."}
                    </p>
                  )}
                  <div className="treaties">
                    {(["Alliance", "Truce", "War"] as Treaty[])
                      .filter(
                        (label) =>
                          label !== r.status &&
                          (label !== "War" || r.status === "Neutral") &&
                          (label !== "Alliance" ||
                            (i !== 1 && r.status !== "War")) &&
                          (label !== "Truce" || r.status !== "Neutral"),
                      )
                      .map((label) => (
                        <button
                          key={label}
                          disabled={!allowed(w, i, label)}
                          onClick={() =>
                            edit((next) => negotiate(next, i, label))
                          }
                        >
                          {label === "War"
                            ? "Declare war"
                            : label === "Alliance"
                              ? "Ally"
                              : r.status === "Alliance"
                                ? "End alliance"
                                : "Truce"}
                          {envoy(w, i)?.status === label
                            ? " · Accept free"
                            : fee(w, i, label)
                              ? " · " + fee(w, i, label) + " gold"
                              : ""}
                        </button>
                      ))}
                  </div>
                  {others.length > 0 && (
                    <details>
                      <summary>
                        Other treaties and wars · {others.length}
                      </summary>
                      {others.map((x) => (
                        <p key={x}>{x}</p>
                      ))}
                    </details>
                  )}
                </>
              )}
            </article>
          );
        })}
      </div>
      <p>
        <Crown size={16} /> Capital banners show the ruling house. Select a
        holding above to center it on the map.
      </p>
    </section>
  );
}
