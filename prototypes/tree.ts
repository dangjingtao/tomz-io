const toggle = document.querySelector<HTMLButtonElement>("[data-stars]")!;
const tree = toggle.closest("figure")!;
const lines = [...tree.querySelectorAll("polyline")].map((element) => ({
  element,
  points: Array.from(element.points),
}));

function pin(active: boolean) {
  tree.classList.toggle("lit", active);
  toggle.setAttribute("aria-pressed", String(active));
  clear();
}
function clear() {
  for (const { element } of lines) element.style.removeProperty("opacity");
}

toggle.hidden = false;
toggle.addEventListener("pointermove", (event) => {
  if (event.pointerType === "touch" || tree.classList.contains("lit")) return;
  const { left, top, width, height } = toggle.getBoundingClientRect();
  const x = ((event.clientX - left) * 825) / width;
  const y = ((event.clientY - top) * 550) / height;
  for (const { element, points } of lines) {
    const distance = Math.min(...points.map((star) => Math.hypot(star.x - x, star.y - y)));
    element.style.opacity = String(Math.max(0, Math.min(0.78, 1 - distance / 126)));
  }
});
toggle.addEventListener("pointerleave", clear);
toggle.addEventListener("pointercancel", clear);
toggle.addEventListener("click", event => {
  if (event.detail === 0 || (event as PointerEvent).pointerType !== "mouse") pin(!tree.classList.contains("lit"));
});
toggle.addEventListener("blur", () => pin(false));
toggle.addEventListener("keydown", (event) => {
  if (event.key === "Escape") pin(false);
});

export {};
