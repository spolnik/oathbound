import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/cinzel/latin-600.css";
import "@fontsource/inter/latin-400.css";
import "/src/style.css";
import "/src/company.css";
import { heroes, names, sets } from "/src/game.ts";
import { source } from "/src/ForgeCatalog.tsx";
import { ArmorStudy } from "/src/ArmorStudy.tsx";
function Studio() {
  const [id, choose] = useState(7),
    [set, pick] = useState(11);
  return (
    <>
      <header>
        <div>
          <small>Oathbound · The Armourer</small>
          <h1>Six houses of plate</h1>
        </div>
        <select
          value={id}
          onChange={(e) => choose(+e.target.value)}
          aria-label="Knight"
        >
          {heroes.map((i) => (
            <option key={i} value={i}>
              {names[i]}
            </option>
          ))}
        </select>
      </header>
      <ArmorStudy {...{ id, set }} source={source(set)}>
        <div className="setPicker">
          <button
            aria-label="Previous set"
            onClick={() => pick((set + sets.length - 1) % sets.length)}
          >
            ‹
          </button>
          <select
            value={set}
            onChange={(e) => pick(+e.target.value)}
            aria-label="Set"
          >
            {sets.map((x, i) => (
              <option key={i} value={i}>
                {x} · {i + 1} / {sets.length}
              </option>
            ))}
          </select>
          <button
            aria-label="Next set"
            onClick={() => pick((set + 1) % sets.length)}
          >
            ›
          </button>
        </div>
      </ArmorStudy>
    </>
  );
}
createRoot(document.getElementById("bench")).render(<Studio />);
