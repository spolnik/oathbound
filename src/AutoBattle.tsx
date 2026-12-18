import { useState } from "react";

const key = "oathbound.autoBattle";
export function useAutoBattle() {
  const [auto, setAuto] = useState(() => {
    try {
      return localStorage.getItem(key) !== "off";
    } catch {
      return true;
    }
  });
  function toggleAuto() {
    setAuto(!auto);
    try {
      localStorage.setItem(key, auto ? "off" : "on");
    } catch {
      /* Browser storage is optional. */
    }
  }
  return { auto, toggleAuto };
}
export type BattleControl = ReturnType<typeof useAutoBattle>;
export function AutoBattle({ auto, toggleAuto }: BattleControl) {
  return (
    <button
      className="autoBattle"
      role="switch"
      aria-label="Auto battle"
      aria-checked={auto}
      onClick={toggleAuto}
      title={
        auto
          ? "Take control on the next ally turn"
          : "Let your knights choose skills and targets"
      }
    >
      <i aria-hidden="true" />
      Auto<span>{auto ? "On" : "Off"}</span>
    </button>
  );
}
