import { garethLetters } from "./garethLines";
import { oakLetters } from "./rowanLines";
import { wonderOf } from "./wonders";
import { readSociety, type House } from "./economy";
import { campaignFor, rivalScene } from "./counterclaim";
import { edicts } from "./reign";
import { gifts, letterOrigin } from "./dynasty";
import { AshArt } from "./CinderCouncil";
import { KarthArt } from "./DeepRails";
import { CourtScene } from "./HouseCouncil";
import { winterPainting } from "./WinterWatch";
import { bellPainting } from "./BellCouncil";
import { debt } from "./blackwood";
import { useEffect, useRef, useState } from "react";
import { BookOpen, ChevronRight, Play, X } from "lucide-react";
import { chapters, names } from "../game";
import { heraldry, otherCourt } from "./diplomacy";
import { illustration, portrait } from "../art";
import { campaign, objective } from "./realms";
import type { World } from "./world";
import { Narrator } from "./Narrator";
import "./story.css";

// Each row is a scene title, a stage direction read by the chronicler and
// a line from the rival or witness. Only victories unlock the fourth scene.
export const scripts = [
  [
    [
      "The king’s second seal",
      "At dawn, a tax wagon burns on the bridge. In the ashes, Rowan finds two decrees. Both bear the late king’s seal. One gives you the crown. The other gives it to Darius.",
      "Ask the river towns which decree they saw first. Ask before my collectors get there.",
    ],
    [
      "A penny under the tongue",
      "The ferryman pays you a single clipped penny. Beneath the new king’s face is an older stamp. The royal mint struck Darius’s coins three months before the king died.",
      "He had the dies ready. Now I need the hand that cut them.",
    ],
    [
      "The hand that cut the die",
      "The second town gives up the engraver. She sets her tools on your table and rolls up her sleeve. Your father’s signet hangs by a thread around her wrist.",
      "He made us both heirs. He thought we would keep each other honest.",
    ],
    [
      "An empty chair",
      "You carry two chairs into Highcastle. One is for the sovereign. The other is for a speaker elected by the river towns. By noon the speaker has vetoed your first tax.",
      "I think he’d have laughed at that.",
    ],
    [
      "The last toll",
      "Darius melts your seal into pennies. For years the ferrymen turn each one over before they put it away.",
      "They’re still looking for your face.",
    ],
  ],
  [
    [
      "A bell beneath the roots",
      "A bell rings under the floor of a roofless chapel. Osric hears his daughter counting the strokes. She has been dead nine winters.",
      "Every night I give her one more hour. What would you give?",
    ],
    [
      "The wrong verse",
      "In the ruins a choir of the dead sings an old lullaby. Osric’s daughter always muddled the second verse. Tonight every word is perfect.",
      "That isn’t her. Keep digging.",
    ],
    [
      "The names in the bronze",
      "Three broken seals reveal a single casting mould. The king has scraped the names off the graves and poured their voices into a bell.",
      "Break it, and you will never hear her again.",
    ],
    [
      "The second verse",
      "At Briar Hold, Osric breaks the bell. In the quiet, a little girl in the crowd sings the wrong words. He kneels and teaches her the rest.",
      "Let it be a song again.",
    ],
    [
      "The fourth bell",
      "Briar roots close over the road. At dawn a new voice calls from the chapel, asking for his daughter.",
      "One more hour, Osric.",
    ],
  ],
  [
    [
      "Lights in the pass",
      "A line of lamps climbs the mountain in a storm. Each morning there are fewer lights. Each evening the same little red lantern leads them.",
      "Keep your beacons dark. There are things in the snow that follow fire.",
    ],
    [
      "A message in the snow",
      "The first beacon melts a ring in the ice. Underneath lie hundreds of boot marks, all walking in the same circle.",
      "They’ve been walking past us for a month.",
    ],
    [
      "The red lantern",
      "Between the two fires a path appears. Far below, the woman with the red lantern lifts her veil. She has the Ice Queen’s face.",
      "My sister went out to guide them home. I froze the pass to keep her alive.",
    ],
    [
      "The thaw",
      "At the Winter Throne you open the shutters. The last traveller walks in on bleeding feet, puts down her lantern and takes her sister’s hand.",
      "Tomorrow we build shelters between the fires.",
    ],
    [
      "White night",
      "The last beacon gutters. In the valley the red lantern starts another circuit of the ice.",
      "She will find her way. She must.",
    ],
  ],
  [
    [
      "A forest without shadows",
      "At midday the exiles cast no shadows. Aurelion has cut the green roads and claimed even their reflections for his court.",
      "A tree remembers where it was planted. Do you?",
    ],
    [
      "The drowned orchard",
      "The spring gives back a memory. An orchard under water. Children tying their names to branches before the king’s riders arrive.",
      "I know that tree. I carved my name beside yours.",
    ],
    [
      "Roots of the palace",
      "The waters join beneath Lethwyn. Every white pillar is a living trunk. The names of the missing are still there beneath the paint.",
      "Those roots hold up the whole city. Will you pull them free?",
    ],
    [
      "A city in flower",
      "You strip the paint from the palace. As the exiles read their names aloud the columns blossom. The roof rises with the trees.",
      "For the first time in years I can see my shadow.",
    ],
    [
      "The white forest",
      "By spring a fresh coat of ivory covers the columns. No one sees the small green shoot above the throne.",
      "I can wait another century.",
    ],
  ],
  [
    [
      "The knocking shift",
      "The miners have been on strike for six days. Yet every night the forges roar. From behind a bricked-up shaft comes a tapping in the old rescue code.",
      "No one is trapped down there. I counted every man myself.",
    ],
    [
      "A hammer’s answer",
      "Your scouts tap back. The reply shakes the whole mountain. In the dust they find a bronze finger joint as long as a pickaxe.",
      "He counted every man. He forgot who dug the first tunnel.",
    ],
    [
      "The first smith",
      "When the last ore cart stops, the answering blows fall silent. A vast bronze hand slips through a crack and offers you the key to Durgrim’s Keep.",
      "I built my throne on his shoulders. So did my father.",
    ],
    [
      "Daylight below",
      "You turn the key. The first smith climbs out of the mountain and spends a long afternoon watching rain fall on his hands.",
      "He’s asked for a day off every week. I’ve given him two.",
    ],
    [
      "The night shift",
      "The furnaces light again. Under Copperhall the tapping slows to a single blow at midnight.",
      "He knows the count.",
    ],
  ],
  [
    [
      "The taste of ash",
      "At the clan feast Mardok makes each chief bite his crown. A sliver breaks off in your cup. It is warm, and there is a heartbeat inside it.",
      "Two drakes gave me their fire. Who here can take it back?",
    ],
    [
      "A borrowed heartbeat",
      "When the first drake falls, half the crown goes black. The oldest clan mother whispers that her stolen son has opened his eyes.",
      "It feeds on our sleeping children. The drakes were only the lock.",
    ],
    [
      "A crown of teeth",
      "The second drake dies. Across the marsh, hundreds of children wake at once. Mardok bars the gates as they begin to sing.",
      "I kept the clans at peace for twenty years. Listen to what you’ve started.",
    ],
    [
      "The loudest feast",
      "At the Basalt Citadel the children melt the crown into little bells. Every clan takes one home. The marsh is never quiet again.",
      "They’re still arguing about who sings first.",
    ],
    [
      "The quiet feast",
      "Mardok sets a place for you at the head of the table. Your cup is warm. Somewhere a child falls asleep.",
      "Bite down.",
    ],
  ],
];
export function sceneSpeaker(w: World, scene: number) {
  const c = campaignFor(w);
  if (w.mandate)
    return scene === 1 || scene === 4 ? c.enemy : campaign[w.chapter].enemy;
  return scene === 1 || scene === 3 ? c.team[0] : c.enemy;
}

const riverOaths: Record<House, string> = {
  human:
    "I heard my father’s bell among the others. They took it from our village when I was six.",
  elf: "Here. Put your ear to the bark. You can hear the rain on the far bank.",
  dwarf: "Leave the dent in the crown. That was my apprentice’s first blow.",
  goblin: "Cut the engine. Let them hear the little birds nesting in its ribs.",
  hobgoblin: "Take down the third lance. Let the children carry it home.",
  undead: "I knew the last voice. I buried her with my own hands.",
  elemental:
    "Open the east window. For once the wind will ask before it enters.",
};
export function endingScript(w: World, scene: number) {
  if (w.wonder?.complete && scene === (w.wonder.side === 0 ? 3 : 4)) {
    const s = w.wonder.side;
    const [title, , text] = wonderOf(w, s);
    return [
      s >= 2 ? w.sides[s].court!.name + " · " + title : title,
      text,
      riverOaths[readSociety(w, s).house],
    ];
  }
  if (w.marches?.winner === 0 && scene === 3)
    return [
      "The third dawn",
      "The watchfires burn through the rain. At sunrise a fourth flame answers from the hills. By noon the frontier riders have carried your writ to the capital.",
      "We left a chair for their king. He came on foot, with his seal in his hand.",
    ];
  if (w.marches?.winner !== undefined && w.marches.winner > 0 && scene === 4)
    return [
      w.marches.winner > 1
        ? w.sides[w.marches.winner].court!.name + " · The last watch"
        : "The last watch",
      "The last rider arrives from the frontier with an empty saddle behind him. Four gates have sworn to your rival.",
      "At first light, even the ferrymen turned us back.",
    ];
  if (w.mandate) return rivalScene(w, scene);
  if (w.cinder) {
    const lost = w.cinder.bonds.filter((b) => b.fate === "Slain").length;
    if (scene === 1)
      return [
        "A borrowed heartbeat",
        lost
          ? "The first drake falls. A tooth in Mardok’s crown turns black."
          : "The iron collar sinks into the reeds. The first free drake calls out. In a hut miles away a sleeping boy answers.",
        "I thought the beasts had stolen our children. They were prisoners too.",
      ];
    if (scene === 2)
      return [
        "The song beneath the ash",
        "Through every chimney in Emberfen comes the sound of humming. At the citadel Mardok bolts the windows. The sound comes up through the floor.",
        "Twenty years of peace. All you had to do was let them sleep.",
      ];
    if (scene === 3)
      return w.cinder.ending === "Chorus"
        ? [
            "The morning chorus",
            "The children finish the song together. Mardok’s crown crumbles into their mothers’ hands. High overhead, Sarra and Orruk turn for the open sea.",
            "Listen. The little ones have invented another verse.",
          ]
        : [
            "The last tooth",
            "On the steps of Basalt Citadel you break the crown. The children carry its pieces to the smith and wait until he returns with a basket of little bells.",
            lost
              ? "When the last bell rings, leave a little silence for the fallen."
              : "They’ve made two big ones for the drakes.",
          ];
  }
  if (w.karth && scene === 3) {
    if (w.karth.ending === "Strike")
      return [
        "The first rest day",
        "On the third dawn, every hammer stays on its hook. With no one left to wind the chains, Durgrim turns the key himself. The First Smith climbs into the rain and opens his hands.",
        "I asked him what he wanted. He said he’d like to hear it fall.",
      ];
    if (w.karth.ending === "Breach")
      return [
        "One last hammer blow",
        "The guild cannon splits the lock beneath Durgrim’s gate. The First Smith steps out with the bent iron in his hand. He sets it on the anvil and makes a bell for the shift change.",
        "From now on the workers ring it.",
      ];
  }
  if (w.karth && scene === 2)
    return [
      "A key as long as a boat",
      "A bronze palm rises between the rails. In it lies the key to the chains under the keep. The last lock will open when the forges stop, or when their own cannon breaks it.",
      "My father forged those chains. You won’t live to see them fall.",
    ];
  if (w.emerald && scene === 3) {
    if (w.emerald.ending === "Concord")
      return [
        "The fourth bench",
        "Hart, Heron and Moth each take a bench beneath the oak. Aurelion comes alone. There is no place for him until a woman from the drowned orchard shifts her basket and pats the wood beside her.",
        "My brother carved your name here. He thought you might come.",
      ];
    if (w.emerald.ending === "Conquest")
      return [
        "The long road home",
        "When the last root snaps, Lethwyn settles six feet into the earth. The first exile climbs through a palace window and opens the gates from within. At sunset the people start laying a road of ordinary stones.",
        "Pass me another. This one we can mend ourselves.",
      ];
  }
  if (w.winter && scene === 3) {
    if (w.winter.ending === "Exodus")
      return [
        "The red lantern comes home",
        "At Frosthaven the last sled rattles under the arch. The woman carrying the red lantern turns to count the tracks. Across the valley her sister raises a second light. For the first time in a winter, the two lights stand still.",
        "Take the doors off the great hall. We’ll need every table tonight.",
      ];
    if (w.winter.ending === "Thaw")
      return [
        "The shutters of Winter Throne",
        "At the broken gate Aldric hears a knock from the other side. The Ice Queen stands there with a lamp and a list of names. When he lowers his sword she shows him where the missing families sleep beneath the stone.",
        "We came for a crown. We left it on the step and carried the children down.",
      ];
  }
  if (w.bells && scene === 3) {
    const borrowed = debt(w.bells);
    if (w.bells.ending === "Silence")
      return [
        "The name left in the bell",
        "Osric puts his palm against the bronze. Three distant flames gutter. He strikes once for every name in the mould. At the last stroke, the roots draw back and an ordinary morning comes through the windows.",
        borrowed
          ? "The king lent me his fire. I promised him a voice. Take mine and leave hers in peace."
          : "I remember the verse she got wrong. That’s the part I’m keeping.",
      ];
    if (w.bells.ending === "Coalition")
      return [
        "A lantern in every window",
        "The gates of Briar Hold fall inwards. The families of " +
          w.bells.rescued.map((i) => w.map[i].name).join(", ") +
          " bring their lamps into the keep. One by one they speak the names of the missing until the bell can borrow no more voices.",
        borrowed
          ? "I owe the dark a little light. Leave my lantern burning here."
          : "One more name. Then we can all go home.",
      ];
  }
  const kind = w.road?.ending;
  if (!kind || scene < 3 || kind === "Conquest") return;
  if (scene === 3 && kind === "Surrender") {
    if (w.road?.terms === "wardens")
      return [
        "Two seals",
        "Darius brings his father's signet down beside yours. The first order bearing both seals opens the granaries. The second sends the new warden to Blackwood.",
        "He asked for a horse. I gave him the grey that threw me every spring. He knew her name.",
      ];
    if (w.road?.terms === "freeTowns")
      return [
        "The ferryman’s law",
        "The guilds cut the royal seal into five pieces. Each town keeps one. Darius boards the last ferry without a sword. Rowan unrolls a charcoal map of Blackwood.",
        "The ferrymen have marked two ruined chapels. They’ve been sending boats into that forest for years.",
      ];
  }
  if (kind === "Coronation")
    return scene === 3
      ? [
          "Five stools and a crown",
          "The ferrymen have carried a stool from each council hall. You kneel on the cobbles between them. The crown passes from hand to hand before it reaches your head.",
          "They made me swear to leave the square open. They’ll meet here again every spring.",
        ]
      : [
          "The bells of Highcastle",
          "Three bells sound across the water. By the time your riders reach the steps, the last council clerk has signed. Darius sends the crown guard home.",
          "They chose me. I can afford to let you live.",
        ];
  return scene === 3
    ? [
        "The price of bread",
        "At the old mill, Darius lays his sword beside a sack of flour. His last demand is safe passage for the bakers. You give him the keys to the granaries instead.",
        "By dawn we had the ovens going. His men ate beside ours.",
      ]
    : [
        "An empty granary",
        "You hear the scrape of a wooden scoop against stone. There is nothing left to divide. The last rider brings a fresh loaf and the terms of surrender.",
        "Feed them first. They can swear their oaths tomorrow.",
      ];
}
export function victoryScene(w: World) {
  return endingScript(w, 3) ?? scripts[w.chapter][3];
}
export function unlocked(w: World) {
  const count = w.sides[0].seals.length;
  const list = [0];
  if (w.cinder) {
    const bonds = w.cinder.bonds.filter((b) => b.fate);
    if (bonds.length) list.push(1);
    if (bonds.length === 2) list.push(2);
  } else if (w.karth) {
    if (w.depths?.cleared.some((id) => [2, 9, 16].includes(id)) || count)
      list.push(1);
    if (w.karth.cannon || w.karth.intercepted >= 2 || w.karth.strike)
      list.push(2);
  } else {
    if (count) list.push(1);
    if (count >= campaignFor(w).target) list.push(2);
  }
  if (w.winner !== undefined) list.push(w.winner === 0 ? 3 : 4);
  return list;
}
export function Story({
  w,
  scene,
  close,
}: {
  w: World;
  scene: number;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const memory = w.dynasty;
  const author = memory?.gareth ? 2 : 1;
  const letter = memory?.gareth
    ? garethLetters[memory.gareth]
    : memory?.oak && oakLetters[memory.oak];
  const [line, next] = useState(memory && scene === 0 ? (letter ? -2 : -1) : 0);
  const enclosure = letter && (line === -2 || line === 3) ? letter : undefined;
  const passage =
    memory && (line === -1 || (line === 2 && scene === 3))
      ? gifts[memory.gift]
      : undefined;
  const ruler = scene === 0 ? w.reign?.ruler : undefined;
  const ally = w.reign?.ally;
  const last =
    letter && scene === 3 ? 3 : ruler || (memory && scene === 3) ? 2 : 1;
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  const chapter = w.chapter,
    c = campaignFor(w),
    speaker = sceneSpeaker(w, scene);
  const [title, narration, quote] =
    endingScript(w, scene) ?? scripts[chapter][scene];
  const alliance =
    ally === undefined
      ? []
      : [
          heraldry[ally][0] + " rides with you.",
          heraldry[otherCourt(ally)][0] +
            " has sworn to " +
            names[c.enemy] +
            ".",
        ];
  const passages = enclosure
    ? [enclosure[line === -2 ? 1 : 2]]
    : line === 2 && ruler
      ? [edicts[ruler][3], ...alliance]
      : passage
        ? [passage[line === -1 ? 2 : 3]]
        : [line === 0 ? narration : quote];
  return (
    <dialog
      className={"storyTheatre theatre" + chapter}
      ref={ref}
      aria-label="Campaign story"
      onCancel={close}
    >
      <div className="storyFrame">
        <Narrator
          key={"voice-" + line}
          passages={passages}
          speaker={
            line === -2
              ? author
              : line === 1
                ? speaker
                : line === -1
                  ? memory?.sender
                  : line === 2
                    ? ruler
                    : undefined
          }
        />
        {w.cinder ? (
          <div aria-hidden className="storyVista groveVista">
            <AshArt
              scene
              cell={
                scene === 3
                  ? w.cinder.ending === "Chorus"
                    ? 2
                    : 3
                  : scene === 1 || scene === 2
                    ? 1
                    : 0
              }
            />
          </div>
        ) : w.karth ? (
          <div aria-hidden className="storyVista groveVista">
            <KarthArt
              scene
              cell={
                scene === 3
                  ? w.karth.ending === "Breach"
                    ? 3
                    : 2
                  : scene === 0 || scene === 4
                    ? 0
                    : 1
              }
            />
          </div>
        ) : w.emerald ? (
          <div aria-hidden className="storyVista groveVista">
            <CourtScene
              cell={
                scene === 3
                  ? w.emerald.ending === "Conquest"
                    ? 3
                    : 2
                  : scene === 0
                    ? 0
                    : scene === 2
                      ? 3
                      : 1
              }
            />
          </div>
        ) : (
          <div
            aria-hidden
            className="storyVista"
            style={
              w.winter
                ? winterPainting(
                    scene === 3
                      ? w.winter.ending === "Thaw"
                        ? 3
                        : 2
                      : scene === 1
                        ? 1
                        : scene === 2
                          ? 2
                          : 0,
                  )
                : w.bells
                  ? bellPainting(
                      scene === 3
                        ? w.bells.ending === "Silence"
                          ? 2
                          : 1
                        : scene === 1
                          ? 1
                          : scene === 4
                            ? 3
                            : 0,
                    )
                  : {
                      backgroundPosition:
                        (chapter % 2) * 100 +
                        "% " +
                        Math.floor(chapter / 2) * 50 +
                        "%",
                    }
            }
          />
        )}
        <div aria-hidden className="storyWeather">
          {Array.from({ length: 42 }, (_, i) => (
            <i
              key={i}
              style={{
                left: ((i * 37) % 100) + "%",
                animationDelay: -(i * 1.35) + "s",
                animationDuration: 4 + (i % 7) + "s",
              }}
            />
          ))}
        </div>
        {line === 2 && ruler && (
          <div
            className="coronationArt"
            aria-hidden
            style={illustration(ruler, true)}
          />
        )}
        {line === 1 && w.mandate && (
          <div
            className="coronationArt"
            aria-hidden
            style={illustration(speaker, true)}
          />
        )}
        <div
          className={
            "storyWords" + (line === 1 && w.mandate ? " rivalText" : "")
          }
          key={line}
          aria-live="polite"
        >
          {enclosure ? (
            <>
              <small>
                {memory?.gareth
                  ? line === -2
                    ? "An enclosure from Frosthaven"
                    : "Word from the orchard"
                  : line === -2
                    ? "An enclosure from Ironhold"
                    : "Word from the chapel"}
              </small>
              <h1>{enclosure[0]}</h1>
              {line === -2 ? (
                <div className="storyQuote">
                  <div style={portrait(author)} />
                  <p>
                    <strong>{names[author]}</strong>“{enclosure[1]}”
                  </p>
                </div>
              ) : (
                <p>{enclosure[2]}</p>
              )}
            </>
          ) : line === 2 && ruler ? (
            <div className="coronationText">
              <small>Second Reign · {c.homeland}</small>
              <h1>{names[ruler]} takes the crown</h1>
              <p>“{edicts[ruler][3]}”</p>
              {alliance.length > 0 && <p>{alliance.join(" ")}</p>}
            </div>
          ) : passage && memory ? (
            <>
              <small>
                {line === -1
                  ? "A letter from " + letterOrigin(memory.gift)
                  : "The letter answered"}
              </small>
              <h1>{passage[1]}</h1>
              {line === -1 ? (
                <div className="storyQuote">
                  <div style={portrait(memory.sender)} />
                  <p>
                    <strong>
                      {names[memory.sender]} to {names[memory.captain]}
                    </strong>
                    “{passage[2]}”
                  </p>
                </div>
              ) : (
                <p>{passage[3]}</p>
              )}
            </>
          ) : (
            <>
              <small>
                {chapters[chapter]} ·{" "}
                {
                  ["Prologue", "Discovery", "Reckoning", "Epilogue", "Lament"][
                    scene
                  ]
                }
              </small>
              <h1>{title}</h1>
              {line === 0 ? (
                <p>{narration}</p>
              ) : (
                <div className="storyQuote">
                  <div style={portrait(speaker)} />
                  <p>
                    <strong>{names[speaker]}</strong>“{quote}”
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      </div>
      <div className="storyNav">
        <button className="link" onClick={close}>
          <X size={15} /> Skip story
        </button>
        <span>
          {line === 1 && scene < 3
            ? scene === 2
              ? w.cinder
                ? "Ring the bells or besiege Basalt Citadel"
                : w.karth
                  ? "Unite the guilds or cast the cannon"
                  : w.emerald
                    ? "Unite the houses or cut the roads"
                    : w.winter
                      ? "Guide the sleds or strike in the thaw"
                      : w.bells
                        ? "Choose the bell or Briar Hold"
                        : w.mandate?.path === "accord"
                          ? "Defend the western seats"
                          : "Prepare the siege of " + c.citadel
              : w.cinder
                ? "Open Dragon bonds to find the drakes"
                : objective(chapter)
            : ""}
        </span>
        <button
          className="primary"
          onClick={() => (line < last ? next(line + 1) : close())}
        >
          {line === -2
            ? "Read the letter"
            : line === 2 && last === 3
              ? "Read the postscript"
              : line === -1
                ? "Read prologue"
                : line === 1 && last >= 2
                  ? ruler
                    ? "Take the crown"
                    : "Read the reply"
                  : line === 0
                    ? "Continue"
                    : scene === 0
                      ? "Take command"
                      : "Close scene"}{" "}
          <ChevronRight size={17} />
        </button>
      </div>
    </dialog>
  );
}
export function StoryShelf({ w }: { w: World }) {
  const [view, setView] = useState<number>();
  return (
    <section className="storyShelf">
      <h3>
        <BookOpen size={16} /> The tale of {campaignFor(w).homeland}
      </h3>
      {unlocked(w).map((i) => (
        <button key={i} className="link" onClick={() => setView(i)}>
          <Play size={14} />
          {(endingScript(w, i) ?? scripts[w.chapter][i])[0]}
        </button>
      ))}
      {view !== undefined && (
        <Story w={w} scene={view} close={() => setView(undefined)} />
      )}
    </section>
  );
}
