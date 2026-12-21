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
let selected = -1;
let pinned = false;

function clear() {
  pinned = false;
  selected = -1;
  caption.hidden = true;
  button.setAttribute("aria-expanded","false");
  ring.setAttribute("cx","-100");
  lines.removeAttribute("d");
}
function highlight(index: number) {
  if (selected === index) return;
  selected = index;
  const star = stars[index];
  const nearest = stars.filter(s=>s!==star).sort((a,b)=>
    Math.hypot(a.x-star.x,a.y-star.y) - Math.hypot(b.x-star.x,b.y-star.y)
  ).slice(0,4);
  lines.setAttribute("d",nearest.map(s=>"M"+star.x+" "+star.y+"L"+s.x+" "+s.y).join(""));
  ring.setAttribute("cx",String(star.x));
  ring.setAttribute("cy",String(star.y));
  link.href=star.href;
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
  return {index:distances.indexOf(distance),distance};
}
button.hidden = !stars.length;
button.addEventListener("pointermove", event=>{
  if (pinned || event.pointerType==="touch") return;
  const {index,distance}=nearestTo(event);
  if (distance < 71) highlight(index);
});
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
