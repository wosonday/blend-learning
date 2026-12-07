import "./style.css";
import { mountGalaxyMode } from "./galaxy/mountGalaxyMode";

function renderFatalError(container: HTMLElement, message: string): void {
  const box = document.createElement("div");
  box.className = "fatal-fallback";
  box.textContent = message;
  container.replaceChildren(box);
}

function bootstrapApp(): void {
  const viewportEl = document.getElementById("viewport");
  const hudEl = document.getElementById("hud");
  if (viewportEl === null || hudEl === null) {
    return;
  }

  const cleanup = mountGalaxyMode(viewportEl, hudEl, renderFatalError);
  window.addEventListener("beforeunload", cleanup);
}

bootstrapApp();
