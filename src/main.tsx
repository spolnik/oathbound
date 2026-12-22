import { registerArt } from "./artCache";
import { Menu } from "./Menu";
import { recover, library } from "./storage";
import { createRoot } from "react-dom/client";
void registerArt().catch(() => {
  // Private or restricted browsers can still stream the game.
});
// Keep the inline retry link in place if a required stylesheet failed.
if (!document.querySelector("#vigil[data-failed]")) {
  const root = createRoot(document.getElementById("root")!);
  recover()
    .then(library)
    .then((initial) => root.render(<Menu initial={initial} />))
    .catch(() =>
      root.render(
        <p>Unable to load your save. Check browser storage and reload.</p>,
      ),
    );
}
