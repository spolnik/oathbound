import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Monitor, X } from "lucide-react";
import {
  chooseDragonLighting,
  dragonLighting,
  startInValley,
  chooseValleyStart,
  chooseGraphics,
  graphics,
  presets,
  type Preset,
} from "./graphics";
import { SignetPreview } from "./Hoard";
import { ArtDownloads } from "./ArtDownloads";
import { hosted } from "./artCache";
import "./display-options.css";

const notes = {
  Performance:
    "Lighter shadows and fewer pixels. Skips live floor reflections.",
  Balanced: "Detailed shadows and reflections on wet stone and ice.",
  Cinematic:
    "Sharper edges, sky reflections on armor and a soft glow around lights.",
};
export function DisplayOptions({ compact = false }: { compact?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [mode, set] = useState<Preset>();
  const [valley, setValley] = useState(false);
  const [valleySaved, saveValley] = useState(true);
  const [dragon, setDragon] = useState(false);
  const [dragonSaved, saveDragon] = useState(true);
  const [saved, persist] = useState(true);
  return (
    <>
      <button
        className={compact ? "displayOpen" : "displayOpen secondary"}
        aria-label="Graphics"
        title="Graphics"
        onClick={() => {
          set(graphics());
          setDragon(dragonLighting());
          setValley(startInValley());
          ref.current!.showModal();
        }}
      >
        <Monitor size={18} />
        {!compact && "Graphics"}
      </button>
      {createPortal(
        <dialog
          className="displayOptions"
          aria-label="Graphics"
          ref={ref}
          onClose={() => set(undefined)}
        >
          <div className="displayHeading">
            <div>
              <small>Oathbound</small>
              <h2>Graphics</h2>
            </div>
            <button
              aria-label="Close graphics"
              onClick={() => ref.current!.close()}
            >
              <X size={21} />
            </button>
          </div>
          {mode && (
            <>
              <div className="displayComparison">
                <div className="displaySample">
                  <SignetPreview key={mode} />
                  <span>Cinder Signet</span>
                </div>
                <div
                  className="modes"
                  role="group"
                  aria-label="Graphics quality"
                >
                  {presets.map((value) => (
                    <button
                      key={value}
                      aria-pressed={mode === value}
                      aria-label={value}
                      onClick={() => {
                        persist(chooseGraphics(value));
                        set(value);
                      }}
                    >
                      <strong>
                        {value}
                        {mode === value && <Check size={17} />}
                      </strong>
                      <span>{notes[value]}</span>
                    </button>
                  ))}
                </div>
              </div>
              <label className="displayToggle">
                <input
                  type="checkbox"
                  checked={valley}
                  onChange={(event) => {
                    const enabled = event.currentTarget.checked;
                    setValley(enabled);
                    saveValley(chooseValleyStart(enabled));
                  }}
                />
                <span>
                  <strong>Open campaigns in 3D</strong>
                  Go straight to the valley on start or resume. Switch views on
                  the map.
                </span>
              </label>
              <label className="displayToggle dragonLighting">
                <input
                  type="checkbox"
                  checked={dragon && !!navigator.gpu}
                  disabled={!navigator.gpu}
                  onChange={(event) => {
                    const enabled = event.currentTarget.checked;
                    setDragon(enabled);
                    saveDragon(chooseDragonLighting(enabled));
                  }}
                />
                <span>
                  <strong>WebGPU lighting for dragon battles</strong>
                  {navigator.gpu
                    ? "Glowing fire, reflective armor and drifting embers in Kingdoms and Adventure. Falls back to WebGL 2 if needed."
                    : "This browser currently uses WebGL 2."}
                </span>
              </label>
              {hosted && <ArtDownloads />}
              <div className="displayFooter">
                <p role="status">
                  {saved && valleySaved && dragonSaved
                    ? "Saved in this browser."
                    : "Storage unavailable. Applies for this session."}{" "}
                  Changes apply when you open a scene.
                </p>
                <button
                  className="primary"
                  onClick={() => ref.current!.close()}
                >
                  Done
                </button>
              </div>
            </>
          )}
        </dialog>,
        document.body,
      )}
    </>
  );
}
