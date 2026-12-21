import { ink } from "./dust";

const limit = 3000;

// Display-only samples, never added to the document index or picking targets.
// Stable prefixes let the reader rewind without moving the older stars.
function canopy(count: number) {
  let seed = 457;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const spread = () => random() + random() + random() - 1.5;
  return Array.from({length: count}, (_, i) => {
    const t = i / count;
    const r = .16 + .82 * Math.sqrt(t) + spread() * .079;
    const arm = i % 3;
    const width = i % 4 === 0 ? 1.3 : .35;
    const angle = arm * Math.PI * 2 / 3 + 1.95 + 4.4 * r + spread() * width;
    const dx = 331 * r * Math.cos(angle) + spread() * 28;
    const dy = 152 * r * Math.sin(angle) + spread() * 17;
    const layer = random() < .78 ? [1, 2, 0][arm] : 3;
    const size = 1.65 + 2.54 * random() ** 2;
    return {
      x: 400 + dx, y: 214 + dy - dx * .185,
      layer, size, alpha: .48 + (size - 1.65) * .143,
    };
  });
}

export function previewGrowth(field: HTMLElement, actual: number, draw: (n: number) => void) {
  const url = new URL(location.href);
  const requested = url.searchParams.get("scale");
  if (!requested || !/^\d+$/.test(requested) || actual >= limit) return;
  const dots = canopy(limit - actual);
  const controls = document.querySelector<HTMLElement>("[data-growth]")!;
  const slider = controls.querySelector("input")!;
  const label = controls.querySelector("output")!;
  const [today, future] = controls.querySelectorAll("button");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const format = new Intl.NumberFormat("en-US");
  let count = 0;
  let frame = 0;

  // In reduced motion or without WebGL use a handful of paths, not one DOM
  // element per sample. Real article stars always stay above the simulation.
  const base = field.querySelector("[data-grains]")!;
  const paths = Array.from({length: ink.length * 2}, (_, i) => {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("stroke", "var(" + ink[i % ink.length].color + ")");
    path.setAttribute("stroke-width", i < ink.length ? "2" : "3.5");
    path.setAttribute("opacity", i < ink.length ? ".52" : ".78");
    base.append(path);
    return path;
  });
  function paintStatic() {
    const marks = paths.map(() => "");
    for (let i = 0; i < count; i++) {
      const {x, y, size, layer} = dots[i];
      marks[layer + (size < 2.8 ? 0 : ink.length)] += "M"+x.toFixed(1)+" "+y.toFixed(1)+"h.1";
    }
    paths.forEach((path, i) => path.setAttribute("d", marks[i]));
  }
  function show(total: number) {
    count = total - actual;
    slider.value = String(total);
    slider.setAttribute("aria-valuetext", format.format(total)+" 篇");
    controls.style.setProperty("--extent", 100 * count / dots.length + "%");
    label.textContent = count
      ? format.format(total) + " 篇　·　含 " + format.format(count) + " 颗模拟星"
      : format.format(actual) + " 篇　·　全部可阅读";
    if (!field.classList.contains("lit")) paintStatic();
    draw(count);
  }
  function save() {
    url.searchParams.set("scale", slider.value);
    history.replaceState(history.state, "", url);
  }
  function seek(end: number) {
    cancelAnimationFrame(frame);
    const start = actual + count;
    const time = performance.now();
    const duration = end > start ? 3000 : 850;
    function step(now: number) {
      const u = reduced.matches ? 1 : Math.max(0, Math.min(1, (now - time) / duration));
      show(Math.round(start + (end - start) * u * u * (3 - 2 * u)));
      if (u < 1) frame = requestAnimationFrame(step);
      else save();
    }
    if (start !== end) step(time);
  }
  slider.min = String(actual);
  slider.max = String(limit);
  slider.addEventListener("input", () => {
    cancelAnimationFrame(frame);
    show(slider.valueAsNumber);
  });
  slider.addEventListener("change", save);
  today.onclick = () => seek(actual);
  future.onclick = () => seek(limit);
  controls.hidden = false;
  show(Math.min(limit, Math.max(actual, Number(requested))));
  return { dots, paintStatic, get count() { return count; } };
}

export type Growth = NonNullable<ReturnType<typeof previewGrowth>>;
