import { openSearch } from "../src/shell";
import "./tree";

const lens = document.querySelector<HTMLButtonElement>("[data-lens]")!;
document.querySelector(".folio-static-mobile")!.before(lens);
lens.hidden = false;
lens.addEventListener("click", () => openSearch());
for (const group of document.querySelectorAll<HTMLElement>("[data-filter]")) {
  const options = group.querySelectorAll<HTMLButtonElement>("button");
  const entries = document.querySelectorAll<HTMLElement>("[data-writing]");
  group.hidden = false;
  for (const button of options) button.addEventListener("click", () => {
    for (const option of options) option.setAttribute("aria-pressed", String(option === button));
    let shown = 0;
    for (const row of entries) {
      row.hidden = (!!button.value && button.value !== row.dataset.writing) || shown >= 6;
      if (!row.hidden) shown++;
    }
  });
}
