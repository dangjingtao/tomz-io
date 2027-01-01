import { createRoot } from "react-dom/client";
import ComicReader from "./ComicReader";
import { readSavedPage, type Comic } from "./work";

export function openReader(trigger: HTMLElement, work: Comic, onClose: () => void) {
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
      onClose();
      trigger.focus({ preventScroll: true });
    },
    { once: true },
  );
  dialog.showModal();
  root.render(<ComicReader work={work} initialPage={readSavedPage(work)} onClose={() => dialog.close()} />);
}
