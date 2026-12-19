import { useState, useEffect } from "react";
import { VersionNotice } from "./VersionNotice";
import { Kingdoms } from "./kingdom/Kingdoms";
import { Sound } from "./Sound";
import { listen } from "./music";
import {
  ArrowLeft,
  ChevronRight,
  BookOpen,
  Images,
  Plus,
  Play,
  Castle,
  HardDrive,
} from "lucide-react";
import { Gallery } from "./Gallery";
import { App } from "./App";
import { type Save, stages, totalCleared, difficulties, cleared } from "./game";
import { enter, library, type Slot } from "./storage";
import { Face } from "./ui";
import "./menu.css";

function Summary({ slot }: { slot: Slot }) {
  const s = slot.data;
  return (
    <span className="saveInfo">
      <small>
        {slot.manual ? "Checkpoint" : "Autosave"}
        {slot.savedAt
          ? " · " +
            new Date(slot.savedAt).toLocaleString(undefined, {
              dateStyle: "medium",
              timeStyle: "short",
            })
          : ""}
      </small>
      <b>{slot.name}</b>
      <span>
        {difficulties[s.difficulty ?? 0]} {cleared(s)}/{stages.length} · Tower{" "}
        {s.towerHard ? "Hard " + (s.hardTower ?? 0) : (s.tower ?? 0)}/100 ·
        Dragon {s.dragonHard ? "Hard " + (s.hardDragon ?? 0) : (s.dragon ?? 0)}
        /15
      </span>
      <span>
        {s.roster.length} knights · {totalCleared(s)} stages cleared
      </span>
    </span>
  );
}
type Library = Awaited<ReturnType<typeof library>>;
export function Menu({ initial }: { initial: Library }) {
  const [{ saves, current }, setLibrary] = useState(initial);
  const [game, play] = useState<Save>();
  useEffect(listen, []);
  const [kingdoms, rule] = useState(false);
  const [gallery, browse] = useState(false);
  const [listing, list] = useState(false);
  const [busy, wait] = useState(false);
  const [error, warn] = useState("");
  async function launch(key?: string) {
    if (busy) return;
    wait(true);
    warn("");
    try {
      play(await enter(key));
      list(false);
    } catch {
      warn("Could not open this campaign. Check browser storage.");
    } finally {
      wait(false);
    }
  }
  async function home() {
    setLibrary(await library());
    play(undefined);
  }
  if (kingdoms) return <Kingdoms leave={() => rule(false)} />;
  if (gallery)
    return (
      <div className="titleGallery">
        <Sound compact />
        <button className="link" onClick={() => browse(false)}>
          <ArrowLeft size={17} />
          Main menu
        </button>
        <Gallery save={current?.data} />
        <VersionNotice />
      </div>
    );
  if (game) return <App initial={game} home={home} />;
  return (
    <main className="mainMenu">
      {!busy && <VersionNotice />}
      <Sound compact />
      <section className={listing ? "saveLibrary" : "titleMenu"}>
        <div className="titleCrest">
          <img src="/crest.svg" alt="" />
        </div>
        {listing ? (
          <>
            <h1>Load game</h1>
            <p>
              Loading a checkpoint starts a separate campaign. The checkpoint
              stays here.
            </p>
            <div className="saveList">
              {saves.map((s) => (
                <button
                  key={s.key}
                  disabled={busy}
                  onClick={() => launch(s.key)}
                >
                  <Face id={s.data.team[0]} save={s.data} />
                  <Summary slot={s} />
                  <ChevronRight size={18} />
                </button>
              ))}
            </div>
            <button
              className="secondary"
              disabled={busy}
              onClick={() => list(false)}
            >
              <ArrowLeft size={17} />
              Back
            </button>
          </>
        ) : (
          <>
            <h1>Oathbound</h1>
            <small>Knights of the March</small>
            {current && (
              <div className="recentSave">
                <Summary slot={current} />
              </div>
            )}
            <div className="menuButtons">
              <button
                className="secondary kingdomsLaunch"
                disabled={busy}
                onClick={() => rule(true)}
              >
                <Castle size={18} /> Kingdoms
              </button>
              {current && (
                <button
                  className="primary"
                  disabled={busy}
                  onClick={() => launch(current.key)}
                >
                  <Play size={18} />
                  Continue
                </button>
              )}
              {saves.length > 0 && (
                <button
                  className="secondary"
                  disabled={busy}
                  onClick={() => list(true)}
                >
                  <BookOpen size={18} />
                  Load game
                </button>
              )}
              <button
                className={current ? "secondary" : "primary"}
                disabled={busy}
                onClick={() => launch()}
              >
                <Plus size={18} />
                New game
              </button>
              <button
                className="secondary"
                disabled={busy}
                onClick={() => browse(true)}
              >
                <Images size={18} />
                Gallery
              </button>
            </div>
            <p>
              <HardDrive size={14} /> Saved in this browser · Each new game has
              its own save
            </p>
          </>
        )}
        {error && <p role="alert">{error}</p>}
      </section>
    </main>
  );
}
