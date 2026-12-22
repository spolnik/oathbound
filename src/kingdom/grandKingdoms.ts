import { charterWar } from "./renown";
import { startWorld } from "./world";
import type { Geography } from "./epic";

export type EpicVictory = "keeps" | "story";
export type CampaignScale = "grand" | "epic" | "classic" | "renown";
export const formats: Record<CampaignScale, [string, string]> = {
  grand: [
    "Grand · 135 sites",
    "Four kingdoms · Five adventures · 100 Tower floors",
  ],
  epic: ["Epic · 247 sites", "Six kingdoms · Fourteen regions"],
  classic: ["Classic · 45 sites", "A short duel for the enemy capital"],
  renown: [
    "Wars of Renown · 45 sites",
    "Two kingdoms · Five adventures · 100 Tower floors",
  ],
};

export function newCampaign(
  chapter: number,
  scale: CampaignScale,
  veteran: boolean,
  seed = crypto.randomUUID().slice(0, 8),
  victory: EpicVictory = "keeps",
) {
  const large = scale === "grand" || scale === "epic";
  const regions: Geography[] = ["downs", "wilds", "crags"];
  const epic =
    scale === "epic"
      ? regions[
          Array.from(seed).reduce((n, c) => n + c.charCodeAt(0), 0) %
            regions.length
        ]
      : undefined;
  const w = startWorld(
    chapter,
    veteran,
    false,
    undefined,
    large ? seed : "",
    epic ? 6 : large ? 4 : 2,
    large,
    epic,
    !!epic && victory === "keeps",
  );
  return scale === "classic" ? w : charterWar(w);
}
