import { Swords } from "lucide-react";
import { names } from "../game";
import type { marchRisk } from "./exposure";

export function InterceptionRisk({
  watch,
  position,
  preview,
}: {
  watch: NonNullable<ReturnType<typeof marchRisk>>;
  position: number;
  preview: (at: number) => void;
}) {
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
        {watch.threat.report.risk === "Outmatched"
          ? "Outmatched by"
          : watch.threat.report.risk === "Advantage"
            ? "Advantage over"
            : "Even match with"}{" "}
        {names[watch.threat.a.team[0]]}
      </button>
      <span>
        {watch.threat.report.plan
          ? (watch.threat.report.plan.victor === 1 ? "Your" : "Rival") +
            " countermarch if intercepted"
          : watch.at === position
            ? "Rival may reach you next turn"
            : "Rival may reach today’s stop"}
      </span>
      {watch.shorter !== undefined && (
        <button
          onClick={() => {
            preview(watch.shorter!);
          }}
        >
          Preview shorter ride
        </button>
      )}
    </div>
  );
}
