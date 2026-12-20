// Optional enhancements. Hash links, details and both originals are served
// by the static page even if this module never arrives.
const chart = document.querySelector<HTMLElement>("[data-sky]")!;
const stars = [...chart.querySelectorAll<HTMLAnchorElement>("[data-star]")];
const lines = [...chart.querySelectorAll<SVGLineElement>("[data-start]")];
const hint = chart.querySelector<HTMLElement>("[data-star-caption]")!;
const original = hint.textContent;
const directions: Record<string, [number, number]> = {
  ArrowDown: [0, 1],
  ArrowUp: [0, -1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
};
function light(star?: HTMLAnchorElement) {
  const key = star?.dataset.star;
  const related = new Set<string>();
  for (const line of lines) {
    const { start, end } = line.dataset;
    const on = !!key && (start === key || end === key);
    line.classList.toggle("on", on);
    if (on) related.add(start === key ? end! : start!);
  }
  chart.classList.toggle("examining", !!star);
  for (const other of stars) other.classList.toggle("on", other === star || related.has(other.dataset.star!));
  hint.textContent = star?.getAttribute("aria-label") || original;
}

function direction(from: HTMLAnchorElement, [dx, dy]: [number, number]) {
  const a = from.getBoundingClientRect();
  let next: HTMLAnchorElement | undefined;
  let best = Infinity;
  for (const star of stars) {
    const b = star.getBoundingClientRect();
    const x = b.x - a.x,
      y = b.y - a.y;
    const ahead = dx * x + dy * y;
    if (ahead < 1) continue;
    const distance = Math.hypot(x, y) + Math.abs(x * dy - y * dx) * 1.8;
    if (distance < best) {
      next = star;
      best = distance;
    }
  }
  next?.focus({ preventScroll: true });
}

for (const [i, star] of stars.entries()) {
  star.tabIndex = i === 0 ? 0 : -1;
  star.addEventListener("pointerenter", () => light(star));
  star.addEventListener("pointerleave", () => light(stars.find((row) => row === document.activeElement)));
  star.addEventListener("focus", () => {
    for (const other of stars) other.tabIndex = other === star ? 0 : -1;
    light(star);
  });
  star.addEventListener("blur", () => light());
  star.addEventListener("keydown", (event) => {
    if (event.metaKey || event.altKey || event.ctrlKey) return;
    if (directions[event.key]) {
      event.preventDefault();
      direction(star, directions[event.key]);
    }
    if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      stars[event.key === "Home" ? 0 : stars.length - 1].focus();
    }
  });
}
chart.classList.add("navigable");

function reveal() {
  const name = location.hash.slice(1);
  if (!/^(?:read-|star-)/.test(name)) return;
  const node = document.getElementById(name);
  if (!node) {
    hint.textContent = "这条线索已不在当前版本中。请从全景重新选择。";
    return;
  }
  const parent = node.closest("details");
  if (parent && !parent.open) {
    parent.open = true;
    node.scrollIntoView();
  }
}
window.addEventListener("hashchange", reveal);
reveal();
export {};
