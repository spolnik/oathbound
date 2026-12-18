import { Menu } from "./Menu";
import { recover, library } from "./storage";
import { createRoot } from "react-dom/client";
const root = createRoot(document.getElementById("root")!);
recover()
  .then(library)
  .then((initial) => root.render(<Menu initial={initial} />))
  .catch(() =>
    root.render(
      <p>Unable to load your save. Check browser storage and reload.</p>,
    ),
  );
