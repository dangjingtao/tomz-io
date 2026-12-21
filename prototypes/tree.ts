import { previewGrowth } from "./growth";

const field = document.querySelector<HTMLElement>(".nebula")!;
const button = field.querySelector<HTMLButtonElement>("[data-stars]")!;
const caption = field.querySelector("figcaption")!;
const link = caption.querySelector("a")!;
const ring = field.querySelector<SVGCircleElement>("[data-ring]")!;
const lines = field.querySelector<SVGPathElement>("[data-threads]")!;
const stars = Array.from(field.querySelectorAll<SVGGElement>("[data-star]"), (el) => {
  const {e:x, f:y} = el.transform.baseVal.getItem(0).matrix;
  return {x, y, title: el.dataset.name!, href: el.dataset.star!};
});
const atlas = document.body.dataset.edition === "c";
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let light: ReturnType<typeof import("./starlight").lightField>;
const growth = atlas ? previewGrowth(field, stars.length, n => light?.grow(n)) : undefined;
let selected = -1;
let pending = -1;
let timer = 0;

function cancelHover() {
  clearTimeout(timer);
  pending = -1;
}
function stopLight() {
  light?.destroy();
  light = undefined;
  growth?.paintStatic();
}
async function startLight() {
  if (reduced.matches) return stopLight();
  try {
    const { lightField } = await import("./starlight");
    if (reduced.matches || light || !field.isConnected) return;
    light = lightField(field, growth);
    if (selected >= 0) light?.select(stars[selected], neighbors(selected));
  } catch (error) {
    console.warn("Star field is using the static illustration", error);
  }
}
if (atlas) {
  reduced.addEventListener("change", startLight);
  field.addEventListener("webglcontextlost", stopLight, true);
  window.addEventListener("pagehide", event => { if (!event.persisted) stopLight(); });
  void startLight();
}
let pinned = false;

function clear() {
  cancelHover();
  if (selected < 0) return;
  light?.select();
  pinned = false;
  selected = -1;
  caption.hidden = true;
  button.setAttribute("aria-expanded","false");
  ring.setAttribute("cx","-100");
  lines.removeAttribute("d");
}
function neighbors(index: number) {
  const star = stars[index];
  const nearby = stars.filter(s=>s!==star).sort((a,b)=>
    Math.hypot(a.x-star.x,a.y-star.y) - Math.hypot(b.x-star.x,b.y-star.y)
  );
  // Vary the arc lengths instead of drawing an equal-spaced crosshair.
  return atlas ? nearby.filter((_, i) => i === 1 || i === 4 || i === 8) : nearby.slice(0, 4);
}

function highlight(index: number) {
  cancelHover();
  if (selected === index) return;
  selected = index;
  const star = stars[index];
  if (atlas) light?.select(star, neighbors(index));
  else lines.setAttribute("d", neighbors(index).map(s=>"M"+star.x+" "+star.y+"L"+s.x+" "+s.y).join(""));
  ring.setAttribute("cx",String(star.x));
  ring.setAttribute("cy",String(star.y));
  link.href=star.href;
  if (atlas && !reduced.matches && !caption.hidden) {
    link.animate([{ opacity: .3 }, { opacity: 1 }], { duration: 220, easing: "ease-out" });
  }
  link.textContent=star.title+"  ↗";
  caption.hidden=false;
  button.setAttribute("aria-expanded","true");
}
function nearestTo(event:MouseEvent) {
  const box=button.getBoundingClientRect();
  const x=(event.clientX-box.left)*800/box.width;
  const y=(event.clientY-box.top)*472/box.height;
  const distances=stars.map(s=>Math.hypot(s.x-x,s.y-y));
  const distance=Math.min(...distances);
  return {index:distances.indexOf(distance),distance,x,y};
}
button.hidden = !stars.length;
button.addEventListener("pointermove", event=>{
  if (pinned || event.pointerType==="touch") return;
  const {index, distance, x, y} = nearestTo(event);
  if (!atlas) {
    if (distance < 71) highlight(index);
    return;
  }
  light?.point(x, y);
  // Keep the current title stable while crossing a boundary or moving to its link.
  if (distance >= 59 || index === selected) return cancelHover();
  if (selected >= 0 && Math.hypot(stars[selected].x-x,stars[selected].y-y) < distance+8) return cancelHover();
  if (index === pending) return;
  cancelHover();
  pending = index;
  timer = window.setTimeout(() => highlight(index), 85);
});
button.addEventListener("pointerleave", cancelHover);
field.addEventListener("pointerleave", event=>{
  if(!pinned && event.pointerType!=="touch") clear();
});
button.addEventListener("click", event=>{
  if (event.detail===0 && selected>=0) return link.click();
  const {index, distance} = event.detail === 0
    ? {index: stars.length - 1, distance: 0}
    : nearestTo(event);
  if (distance > 88) return clear();
  if (pinned && selected===index) return clear();
  pinned=true;
  highlight(index);
});
button.addEventListener("keydown",event=>{
  if(!["ArrowLeft","ArrowRight"].includes(event.key)) return;
  event.preventDefault();
  pinned=true;
  const delta=event.key==="ArrowRight"?1:-1;
  highlight(selected<0?stars.length-1:(selected+delta+stars.length)%stars.length);
});
document.addEventListener("keydown",event=>{
  if (selected>=0 && event.key==="Escape") {
    if (document.activeElement === link) button.focus({preventScroll:true});
    clear();
  }
});
document.addEventListener("focusin",event=>{
  if (selected>=0 && !field.contains(event.target as Node)) clear();
});
document.addEventListener("pointerdown",event=>{
  if (selected>=0 && !field.contains(event.target as Node)) clear();
});
export {};
