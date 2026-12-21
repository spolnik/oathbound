import { chapters, scenery } from "./game";
import "./loading.css";

export function LoadingBadge({ children }: { children: React.ReactNode }) {
  return (
    <span className="loadingBadge" role="status">
      <i aria-hidden="true" />
      {children}
    </span>
  );
}

export function SceneLoading({
  chapter,
  castle = false,
}: {
  chapter: number;
  castle?: boolean;
}) {
  return (
    <div
      className={"sceneLoading " + (castle ? "capitalCurtain" : "survey")}
      role="status"
      style={{
        backgroundImage: `linear-gradient(180deg,#0b14249c 0%,#0a111c75 32%,#080e18de 76%,#080d17), url(/${scenery[chapter]}.webp)`,
      }}
    >
      <div className="watchSeal" aria-hidden="true">
        <img src="/crest.svg" alt="" />
      </div>
      <strong>{chapters[chapter]}</strong>
      <div className="watchLine" aria-hidden="true" />
      <span>
        {castle ? "Opening the castle gates…" : "Surveying the realm…"}
      </span>
    </div>
  );
}
