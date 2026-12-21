import { DisplayOptions } from "./DisplayOptions";
import { Sound } from "./Sound";
import { useState } from "react";
import { Download, X, Save as SaveIcon, Home } from "lucide-react";
import { checkpoint } from "./storage";
import { totalCleared, type Save } from "./game";
import { parseBackup } from "./backup";

export function SettingsPanel({
  save,
  close,
  restore,
  home,
}: {
  save: Save;
  home: () => Promise<void>;
  close: () => void;
  restore: (data: Save) => void;
}) {
  const [backup, setBackup] = useState<Save>();
  const [invalid, setInvalid] = useState(false);
  const [label, setLabel] = useState("");
  const [message, tell] = useState("");
  const [busy, wait] = useState(false);
  async function action(menu: boolean) {
    wait(true);
    tell("");
    try {
      if (menu) await home();
      else {
        await checkpoint(save, label);
        tell(
          "Checkpoint saved. Open Load game from the main menu to return to it.",
        );
        setLabel("");
      }
    } catch {
      tell("Could not save your game. Export a backup before reloading.");
    } finally {
      wait(false);
    }
  }
  function download() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(save)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "oathbound.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  return (
    <div className="veil">
      <div
        className="panel detail settingsPanel"
        role="dialog"
        aria-label="Settings"
      >
        <div className="between">
          <h2>Settings</h2>
          <button aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        <Sound />
        <DisplayOptions />
        <h3>Local save</h3>
        <p>
          Your campaign autosaves after every change. Progress is stored in this
          browser on this device. Clearing site data removes it.
        </p>
        <label htmlFor="checkpoint">Checkpoint name</label>
        <input
          id="checkpoint"
          maxLength={36}
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="Optional name"
        />
        <button
          className="primary"
          disabled={busy}
          onClick={() => action(false)}
        >
          <SaveIcon size={18} />
          Save game
        </button>
        {message && <p role="status">{message}</p>}
        <button
          className="secondary"
          disabled={busy}
          onClick={() => action(true)}
        >
          <Home size={18} />
          Main menu
        </button>
        <button className="secondary" onClick={download}>
          <Download size={18} />
          Export save
        </button>
        <label htmlFor="file">Import a backup</label>
        <input
          id="file"
          type="file"
          accept=".json"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            setBackup(undefined);
            setInvalid(false);
            if (!file) return;
            try {
              setBackup(parseBackup(await file.text()));
            } catch {
              setInvalid(true);
            }
          }}
        />
        {invalid && (
          <p>Unable to read this backup. Your current save is unchanged.</p>
        )}
        {backup && (
          <>
            <p>
              Replace your current progress with this backup? It contains{" "}
              {backup.roster.length} knights, {totalCleared(backup)} cleared
              stages and {backup.gear.length} items.
            </p>
            <button className="primary" onClick={() => restore(backup)}>
              Replace current save
            </button>
          </>
        )}
      </div>
    </div>
  );
}
