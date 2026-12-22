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
  retry,
}: {
  chapter: number;
  castle?: boolean;
  retry?: () => void;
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
      {retry ? (
        <>
          <span>Couldn’t load the landscape</span>
          <button className="primary" onClick={retry}>
            Retry map
          </button>
        </>
      ) : (
        <>
          <div className="watchLine" aria-hidden="true" />
          <span>
            {castle ? "Opening the castle gates…" : "Surveying the realm…"}
          </span>
        </>
      )}
    </div>
  );
}
