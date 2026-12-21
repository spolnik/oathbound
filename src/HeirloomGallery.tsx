import { gifts } from "./awakening";
import { useState } from "react";
import { InspectHeirloom } from "./Hoard";
import { HeirloomArt } from "./ui";
import { heirlooms, heirloomIndex } from "./kingdom/heirlooms";
import { inscriptions } from "./kingdom/treasure";
import { books, relicKind } from "./kingdom/campaignStories";
import { chronicles } from "./kingdom/chronicles";
import { campaign } from "./kingdom/realms";
import { type Save, type Gear, names, numerals, treasureNames } from "./game";

export function HeirloomGallery({
  save,
  initial,
}: {
  save: Save;
  initial?: Gear;
}) {
  const [preview, toggle] = useState<boolean>();
  const [index, show] = useState(() =>
    Math.max(0, heirloomIndex(initial?.regalia)),
  );
  const realm = Math.floor(index / 5),
    slot = index % 5;
  const [name, base, glyph] = heirlooms[index];
  const mark = inscriptions[glyph];
  const title = chronicles[realm - 1]?.[slot].title ?? books[slot];
  const owned = save.gear.find((g) => g.regalia === name);
  return (
    <section className="ashHoard heirloomCase" aria-label="Campaign heirlooms">
      <div className="realmChoices">
        {campaign.map((c, i) => (
          <button
            key={c.homeland}
            aria-pressed={i === realm}
            onClick={() => show(i * 5 + slot)}
          >
            {c.homeland}
          </button>
        ))}
      </div>
      <InspectHeirloom
        index={index}
        awakened={preview ?? owned?.awakening === 5}
      />
      <div className="relicStory">
        <small>
          {campaign[realm].homeland} · {relicKind(base)} · ★★★★
        </small>
        <h3>{name}</h3>
        <button
          className="secondary"
          aria-pressed={preview ?? owned?.awakening === 5}
          onClick={() => toggle(!(preview ?? owned?.awakening === 5))}
        >
          {(preview ?? owned?.awakening === 5)
            ? "View original"
            : "Preview awakening"}
        </button>
        <p className="giftText">
          <b>
            {owned?.awakening === 5
              ? "Awakened"
              : "Equipped wins · " + (owned?.awakening ?? 0) + "/5"}
          </b>{" "}
          · {gifts[index]}
        </p>
        <p className="relicLore">
          {numerals[slot]} · {title}
        </p>
        <strong>{mark[0]}</strong>
        <p>
          {mark[2]}% {mark[3]}.
        </p>
        <p className="relicPair">
          Inherits the power of {treasureNames[base]}.
        </p>
        <span>
          {owned
            ? owned.owner === null
              ? "In your inventory"
              : "Equipped by " + names[owned.owner]
            : "Wars of Renown · Defeat the stage 12 boss"}
        </span>
      </div>
      <div className="relicShelf">
        {heirlooms.slice(realm * 5, realm * 5 + 5).map(([label], i) => (
          <button
            key={label}
            aria-label={label}
            title={label}
            aria-pressed={i === slot}
            onClick={() => show(realm * 5 + i)}
          >
            <HeirloomArt index={realm * 5 + i} />
            <span>{label}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
