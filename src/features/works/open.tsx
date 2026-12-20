import { createRoot } from "react-dom/client";
import ComicReader from "./ComicReader";
import { readSavedPage, work } from "./work";
import "./comic.css";

export function openReader(trigger: HTMLElement) {
  if (document.querySelector(".comic-dialog")) return;
  const dialog = document.createElement("dialog");
  dialog.className = "comic-dialog";
  dialog.setAttribute("aria-label", work.title + " · 连环画");
  document.body.append(dialog);
  const root = createRoot(dialog);
  dialog.addEventListener(
    "close",
    () => {
      root.unmount();
      dialog.remove();
      trigger.focus({ preventScroll: true });
    },
    { once: true },
  );
  dialog.showModal();
  root.render(<ComicReader initialPage={readSavedPage()} onClose={() => dialog.close()} />);
}
