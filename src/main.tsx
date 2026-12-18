import { App } from "./App";
import { loadGame } from "./storage";
import { createRoot } from "react-dom/client";
const root = createRoot(document.getElementById("root")!);
loadGame()
  .then((initial) => root.render(<App initial={initial} />))
  .catch(() =>
    root.render(
      <p>Unable to load your save. Check browser storage and reload.</p>,
    ),
  );
