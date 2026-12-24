import { Swords } from "lucide-react";
import { names } from "../game";
import type { marchRisk, Cover } from "./exposure";

export function InterceptionRisk({
  watch,
  position,
  preview,
  ride,
}: {
  watch: NonNullable<ReturnType<typeof marchRisk>>;
  position: number;
  preview: (at: number) => void;
  ride: (offer: Cover) => void;
}) {
  const { report } = watch.threat;
  const alternative = watch.shorter ?? watch.fallback,
    cover = watch.cover;
  const guardLabel =
    report.guard === 0
      ? "Your home guard"
      : report.guard === 1
        ? "Rival home guard"
        : undefined;
  return (
    <div className="marchExposure" role="status" aria-label="Interception risk">
      <button
        title="Inspect rival company"
        onClick={() => {
          const at = watch.threat.a.position;
          preview(at);
        }}
      >
        <Swords size={16} />{" "}
        {report.risk === "Outmatched"
          ? "Outmatched by"
          : report.risk === "Advantage"
            ? "Advantage over"
            : "Even match with"}{" "}
        {names[watch.threat.a.team[0]]}
      </button>
      <span>
        {watch.at === position
          ? "Rival may reach you next turn"
          : "Rival may reach today’s stop"}
        {report.rematch && (
          <strong>
            {" · Lost day "}
            {report.rematch.day}
            {" · "}
            {report.rematch.failedSupport
              ? "Support fell short"
              : report.rematch.supported
                ? "Support in range"
                : "No support"}
          </strong>
        )}
        {report.plan &&
          (report.plan.victor === 1
            ? " · Your countermarch"
            : " · Rival countermarch")}
        {guardLabel && " · " + guardLabel}
      </span>
      {alternative !== undefined && (
        <button onClick={() => preview(alternative)}>
          {watch.shorter !== undefined
            ? "Preview shorter ride"
            : "Preview withdrawal"}
        </button>
      )}
      {cover && (
        <button
          className="rideCover"
          title={
            cover.withdraw
              ? "Ride toward home beyond the spotted rival’s reach"
              : "Stop before the exposed ground and keep your destination. Unseen enemies can still intercept."
          }
          onClick={() => ride(cover)}
        >
          {cover.withdraw ? "Withdraw" : "Stop short"} · {cover.spent} MP
        </button>
      )}
    </div>
  );
}
