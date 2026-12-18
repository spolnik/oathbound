import { useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { getVolume, changeVolume } from "./music";

export function Sound({ compact = false }: { compact?: boolean }) {
  const [level, setLevel] = useState(getVolume);
  const title = level
    ? "Mute music, nature and battle sounds"
    : "Play music, nature and battle sounds";
  return (
    <div className={compact ? "soundControl compact" : "soundControl"}>
      <button
        aria-label={title}
        title={title}
        onClick={() => setLevel(changeVolume())}
      >
        {level ? <Volume2 size={18} /> : <VolumeX size={18} />}
      </button>
      {!compact && (
        <>
          <label htmlFor="volume">Game volume</label>
          <input
            id="volume"
            type="range"
            min="0"
            max="100"
            step="1"
            value={level}
            onChange={(event) =>
              setLevel(changeVolume(event.currentTarget.valueAsNumber))
            }
          />
          <span>{level}%</span>
        </>
      )}
    </div>
  );
}
