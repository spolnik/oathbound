import { createRoot } from "react-dom/client";
import { useState, useEffect } from "react";
import "@fontsource/cinzel/latin-600.css";
import "@fontsource/inter/latin-600.css";
import "../src/style.css";
import "../src/kingdom/kingdom.css";
import { Story } from "../src/kingdom/Story";
import { startWorld, type World } from "../src/kingdom/world";
import { chapters, numerals } from "../src/game";
import { Sound } from "../src/Sound";
import { listen } from "../src/music";

function Readings() {
  useEffect(listen, []);
  const [world, setWorld] = useState<World>();
  return (
    <main className="readings">
      <small>Oathbound · The chronicler</small>
      <h1>Six tales of the March</h1>
      <p>Choose a prologue to listen. Your campaigns stay untouched.</p>
      <section>
        {chapters.map((chapter, i) => (
          <button
            key={chapter}
            style={{
              background: `linear-gradient(transparent 25%,#06090cfa),url(/atlas/chronicles.png) ${(i % 2) * 100}% ${Math.floor(i / 2) * 50}% / 200% 300%`,
            }}
            onClick={() => setWorld(startWorld(i))}
          >
            <small>Chapter {numerals[i]}</small>
            {chapter}
          </button>
        ))}
      </section>
      <Sound />
      {world && <Story w={world} scene={0} close={() => setWorld(undefined)} />}
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<Readings />);
