import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

// Apply saved theme before first paint to avoid flash
const saved = localStorage.getItem("winwi-theme");
const theme = saved === "light" ? "light" : "dark";
document.documentElement.classList.add(theme);

createRoot(document.getElementById("root")!).render(<App />);
