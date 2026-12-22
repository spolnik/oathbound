import { createRoot } from "react-dom/client";
import "@fontsource/cinzel/latin-600.css";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-600.css";
import "../src/style.css";
import "../src/kingdom/kingdom.css";
import { WonderTour } from "../src/kingdom/WonderTour";
createRoot(document.getElementById("root")!).render(<WonderTour />);
