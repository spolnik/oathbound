import { useState } from "react";
import { Download, X } from "lucide-react";
import type { Save } from "./game";
import { parseBackup } from "./backup";

export function SettingsPanel({
  save,
  close,
  restore,
}: {
  save: Save;
  close: () => void;
  restore: (data: Save) => void;
}) {
  const [backup, setBackup] = useState<Save>();
  const [invalid, setInvalid] = useState(false);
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
      <div className="panel detail">
        <div className="between">
          <h2>Local save</h2>
          <button aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        <p>
          Progress is stored in this browser on this device. Clearing site data
          removes it.
        </p>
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
              {backup.roster.length} knights, {backup.cleared} cleared stages
              and {backup.gear.length} items.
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
