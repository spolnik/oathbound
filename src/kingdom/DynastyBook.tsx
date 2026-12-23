import { sizeLabel } from "./epic";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, BookOpen, Crown, Feather, X } from "lucide-react";
import { chapters, names, numerals, scenery } from "../game";
import { illustration, portrait } from "../art";
import { aura } from "../talents";
import { campaign } from "./realms";
import {
  dynasty,
  gifts,
  letterOrigin,
  keepsake,
  nextChapter,
  type Gift,
} from "./dynasty";
import { honours, type Chronicle, type World } from "./world";
import { Story, victoryScene } from "./Story";
import "./dynasty.css";

export function DynastyBook({
  book,
  initial,
  close,
  choose,
}: {
  book: Chronicle;
  initial: number;
  close: () => void;
  choose: (id: number, gift?: Gift) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [id, select] = useState(initial);
  const [picked, pick] = useState<Gift>();
  const [replay, watch] = useState(false);
  useEffect(() => {
    const d = dialog.current!;
    d.showModal();
    return () => d.close();
  }, []);
  const pages = campaign.map((_, i) => dynasty(book, i));
  const options = pages[id];
  const w = (picked && options.get(picked)) ?? options.values().next().value;
  const gift = w && keepsake(w);
  const captain = w?.mandate
    ? campaign[id].enemy
    : (w?.sides[0].save.team[0] ?? campaign[id].team[0]);
  const next = nextChapter(id);
  const current = book.games[id];
  const record = book.records[id];
  const history = pages.filter((m) => m.size).length;
  const [title, body] = w
    ? victoryScene(w)
    : [chapters[id], campaign[id].story];
  return (
    <dialog
      className="dynastyBook"
      ref={dialog}
      onCancel={(e) => {
        if (e.target === e.currentTarget) close();
      }}
      aria-label="Dynasty chronicle"
    >
      <header>
        <h1>
          <Feather />
          Dynasty chronicle
        </h1>
        <span>{history} of 6 realms</span>
        <button aria-label="Close dynasty" onClick={close}>
          <X />
        </button>
      </header>
      <div className="dynastyLeaf" key={id + "-" + gift} aria-live="polite">
        <div
          className="dynastyPainting"
          style={{ backgroundImage: "url(/" + scenery[id] + ".webp)" }}
        >
          <div
            className="dynastyHero"
            role="img"
            aria-label={names[captain]}
            style={illustration(captain)}
          />
          <div className="dynastySigner">
            <small>{w ? "Victorious captain" : "Founding captain"}</small>
            <b>{names[captain]}</b>
            {w && (
              <span>
                {sizeLabel(w)} · {w.veteran ? "Veteran" : "Normal"} · Day{" "}
                {w.day}
              </span>
            )}
          </div>
        </div>
        <div className="dynastyText">
          <small>
            {numerals[id]} ·{" "}
            {w?.mandate ? campaign[id].citadel : campaign[id].homeland}{" "}
            {w && " · " + honours(w)[0]}
          </small>
          <h2>{title}</h2>
          {options.size > 1 && (
            <label>
              Recorded ending
              <select
                value={gift}
                onChange={(e) => pick(e.target.value as Gift)}
              >
                {[...options].map(([key, war]) => (
                  <option key={key} value={key}>
                    {victoryScene(war)[0]} · Day {war.day}
                  </option>
                ))}
              </select>
            </label>
          )}
          <p>{body}</p>
          {w && gift ? (
            <>
              <div className="dynastyLetter">
                <small>
                  <Feather size={14} />
                  {gifts[gift][1]} · To {campaign[next].homeland}
                </small>
                <blockquote>“{gifts[gift][2]}”</blockquote>
              </div>
              <div className="dynastyAwards">
                <Crown size={16} />
                {honours(w).join(" · ")}
              </div>
              <button className="primary" onClick={() => choose(next, gift)}>
                Carry to {campaign[next].homeland} <ArrowRight size={17} />
              </button>
              <button className="link" onClick={() => watch(true)}>
                <BookOpen size={15} /> Replay epilogue
              </button>
            </>
          ) : (
            <>
              <div className="dynastyLetter">
                <small>
                  {current?.road?.terms === "unsigned"
                    ? "Peace awaits your signature"
                    : current?.winner === undefined && current
                      ? "Campaign in progress"
                      : "An unwritten page"}
                </small>
                <blockquote>
                  {record
                    ? record.honours?.join(" · ")
                    : "Win this realm to record its captain and ending. Your choices decide what reaches " +
                      campaign[next].homeland +
                      "."}
                </blockquote>
              </div>
              <button className="primary" onClick={() => choose(id)}>
                View {campaign[id].homeland} <ArrowRight size={17} />
              </button>
            </>
          )}
        </div>
      </div>
      <nav aria-label="Dynasty realms">
        {campaign.map((c, i) => (
          <button
            key={i}
            aria-pressed={id === i}
            onClick={() => {
              select(i);
              pick(undefined);
            }}
          >
            <span>{numerals[i]}</span>
            {c.homeland}
            {pages[i].size > 0 && <Crown size={14} aria-label="Recorded" />}
          </button>
        ))}
      </nav>
      {replay && w && <Story w={w} scene={3} close={() => watch(false)} />}
    </dialog>
  );
}

import { garethLetters } from "./garethLines";
import { oakLegacy, garethLegacy } from "./dynasty";
import { oakLetters } from "./rowanLines";
export function DynastyStart({
  options,
  gift,
  setGift,
  captain,
  lead,
  id,
}: {
  options: Map<Gift, World>;
  gift?: Gift;
  setGift: (gift?: Gift) => void;
  captain: number;
  lead: (id: number) => void;
  id: number;
}) {
  if (!options.size) return null;
  const oak = gift && oakLegacy(options.get(gift));
  const gareth = gift && garethLegacy(options.get(gift));
  return (
    <div className="dynastyStart">
      <label>
        Dynasty letter
        <select
          value={gift ?? ""}
          onChange={(e) =>
            setGift((e.target.value || undefined) as Gift | undefined)
          }
        >
          <option value="">Independent campaign</option>
          {[...options.keys()].map((k) => (
            <option key={k} value={k}>
              {gifts[k][1]} · {letterOrigin(k)}
            </option>
          ))}
        </select>
      </label>
      {gift && (
        <>
          <p>
            Choose who receives the letter and leads Company I. Only the story
            travels.
          </p>
          {gareth && (
            <p>Gareth’s enclosed letter · {garethLetters[gareth][0]}</p>
          )}
          {oak && <p>Rowan’s enclosed letter · {oakLetters[oak][0]}</p>}
          <div role="group" aria-label="Starting captain">
            {campaign[id].team.map((i) => (
              <button
                key={i}
                aria-label={"Lead with " + names[i]}
                aria-pressed={captain === i}
                onClick={() => lead(i)}
              >
                <span style={portrait(i)} />
                {names[i]}
              </button>
            ))}
          </div>
          <strong>
            {names[captain]} · {aura(captain)?.[0]} for the company
          </strong>
        </>
      )}
    </div>
  );
}
