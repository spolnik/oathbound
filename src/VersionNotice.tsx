import { useEffect, useRef, useState } from "react";
import { RefreshCw } from "lucide-react";
import { pendingSaves } from "./storage";
import "./version.css";

const installed = document.querySelector<HTMLMetaElement>(
  'meta[name="oathbound-version"]',
)?.content;
// Hold the reminder across menu changes, without writing to the player's save.
let snooze: { version: string; until: number } | undefined;

export function VersionNotice() {
  const [available, setAvailable] = useState("");
  const [saving, setSaving] = useState(false);
  const notice = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!installed) return;
    let request: AbortController | undefined;
    async function check() {
      if (document.hidden || request) return;
      request = new AbortController();
      const { signal } = request;
      const timeout = window.setTimeout(() => request?.abort(), 8000);
      try {
        const response = await fetch("/version.json", {
          cache: "no-store",
          signal,
        });
        if (!response.ok) return;
        const { version } = await response.json();
        if (signal.aborted || typeof version !== "string" || !version) return;
        const deferred =
          snooze?.version === version && Date.now() < snooze.until;
        setAvailable(version !== installed && !deferred ? version : "");
      } catch {
        // Network failures, including offline play, say nothing about the build.
      } finally {
        clearTimeout(timeout);
        request = undefined;
      }
    }
    void check();
    const timer = window.setInterval(check, 60_000);
    const events = ["focus", "online", "vite:preloadError"];
    for (const event of events) window.addEventListener(event, check);
    document.addEventListener("visibilitychange", check);
    return () => {
      request?.abort();
      clearInterval(timer);
      for (const event of events) window.removeEventListener(event, check);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);

  if (!available) return null;
  async function refresh() {
    setSaving(true);
    try {
      await pendingSaves();
      // Starting a battle or leaving this screen unmounts the notice.
      if (notice.current?.isConnected) window.location.reload();
    } catch {
      // App displays the save error and keeps the current game open.
      setSaving(false);
    }
  }
  return (
    <div ref={notice} className="versionNotice" role="status">
      <img src="/crest.svg" alt="" />
      <div>
        <strong>New version available</strong>
        <p>Refresh to return to the main menu.</p>
      </div>
      <button className="primary" disabled={saving} onClick={refresh}>
        <RefreshCw size={15} />
        {saving ? "Saving…" : "Refresh"}
      </button>
      <button
        disabled={saving}
        onClick={() => {
          snooze = { version: available, until: Date.now() + 600_000 };
          setAvailable("");
        }}
      >
        Later
      </button>
    </div>
  );
}
