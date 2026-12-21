import React from "react";
import type { Doc } from "../src/content/publication";

// Fixed coordinates for the poles of the spiral. Additional posts enter from
// the inside out. Article positions stay put when a newer post is published.
function positions(count: number) {
  const points: number[][] = [
    [393,218],[557,127],[222,240],[342,110],[472,287],[671,190],[120,284],
    [307,182],[456,153],[268,303],[461,66],[605,252],[376,349],[197,147],
  ];
  for (let i = points.length; i < count; i++) {
    const candidates = Array.from({length: 36}, (_,j) => {
      const n = i * 36 + j;
      const phi = n * 2.399963;
      const r = Math.sqrt((n * .75487766) % 1);
      const dx = 294*r*Math.cos(phi);
      const dy = 143*r*Math.sin(phi);
      const x = Math.round(400+dx);
      const y = Math.round(215+dy-.185*dx);
      const distance = Math.min(...points.map(([a,b]) => Math.hypot(a-x,b-y)));
      return { x, y, score: distance * (1.4 - .73*r) };
    }).sort((a,b) => b.score-a.score);
    points.push([candidates[0].x,candidates[0].y]);
  }
  return points.slice(0,count);
}

// A field of ink grains, swept along three loose arms. Only the larger stars
// represent articles. This drawing is static and needs no frame loop.
function dust() {
  let seed = 142;
  const random = () => (seed = seed*16807 % 2147483647)/2147483647;
  const scatter = () => random()+random()+random()-1.5;
  const layers = ["","","",""];
  for (let i=0;i<2700;i++) {
    const r = Math.pow(random(),.83);
    const angle = (i%3)*2.0944 + 4.55*r + scatter()*.56;
    const dx = Math.cos(angle)*r*310 + scatter()*50;
    const dy = Math.sin(angle)*r*129 + scatter()*48;
    const x = Math.round(400+dx);
    const y = Math.round(214+dy-dx*.19);
    if (y<16||y>401) continue;
    const layer = Math.floor(random()**1.6 * layers.length);
    layers[layer] += "M"+x+" "+y+"h.1";
  }
  return layers;
}
const grains = dust();

function Field({ small }: { small: boolean }) {
  return <>
    <defs>
      <radialGradient id="haze">
        <stop stopColor="var(--amber)" stopOpacity=".35" />
        <stop offset=".44" stopColor="var(--rust)" stopOpacity=".1"/>
        <stop offset="1" stopColor="var(--rust)" stopOpacity="0"/>
      </radialGradient>
      <path id="flare" d="M0 -18 Q1 -1 13 0 Q1 1 0 18 Q-1 1 -13 0 Q-1 -1 0 -18Z"/>
    </defs>
    <g transform="rotate(-12 400 212)" fill="url(#haze)">
      <ellipse cx="400" cy="212" rx="332" ry="154"/>
      <ellipse cx="402" cy="220" rx="190" ry="60"/>
    </g>
    <g fill="none" stroke="var(--tide)" strokeWidth={small ? 2 : .8} opacity=".52">
      <ellipse cx="394" cy="214" rx="361" ry="104" transform="rotate(-13 394 214)" strokeDasharray="1 5"/>
      <ellipse cx="398" cy="213" rx="347" ry="76" transform="rotate(-13 398 213)" opacity=".57"/>
      <ellipse cx="398" cy="213" rx="289" ry="133" transform="rotate(-24 398 213)" strokeDasharray="24 6 1 6 1 5" opacity=".5"/>
      <ellipse cx="399" cy="425" rx="122" ry="12" opacity=".55"/>
      <ellipse cx="399" cy="425" rx="175" ry="20" opacity=".6" strokeDasharray="1 4"/>
    </g>
    <g fill="none" strokeLinecap="round">
      {grains.map((d,i)=><path key={i} d={d} stroke={["var(--rust)","var(--tide)","var(--amber)","var(--rust)"][i]}
        strokeWidth={(small ? 2 : 1)*[1.25,1.65,2.1,2.5][i]} opacity={[.45,.44,.72,.65][i]}/>)}
    </g>
    <g fill="none" stroke="var(--rust)" strokeWidth={small ? 1.6 : .78}>
      {Array.from({length: small ? 14 : 36},(_,i)=>{
        const t=i/(small ? 13 : 35)-.5;
        const x=400+t*570;
        const y=110+Math.abs(t)*228-t*84+Math.sin(i*11)*28;
        const side=Math.sin(i*13.4);
        const round = Math.round;
        const d = [
          "M",round(380+t*206),round(424+side*9-25*t*t),
          "C",round(355+52*t),round(392+side*11),round(462+28*t),round(377+side*10),round(395+52*t),round(312+side*13),
          "S",round(x+side*88),round(276+side*35),round(x),round(y),
        ].join(" ");
        return <path key={i} d={d} opacity={.18+.11*(1+side)} stroke={i%3?"var(--rust)":"var(--tide)"}/>;
      })}
    </g>
  </>;
}

export function Nebula({ posts, small=false }: { posts: Doc[]; small?: boolean }) {
  const stars=positions(posts.length);
  return <figure className="nebula">
    <svg viewBox="0 0 800 472" aria-hidden="true" focusable="false">
      <Field small={small}/>
      <path data-threads="" fill="none" stroke="var(--rust)" strokeWidth={small ? 4 : 1.3}/>
      {posts.slice().reverse().map((post,i)=>{
        const [x,y]=stars[i];
        const scale = (small ? 1.6 : 1) * (i === 0 ? 1.44 : i < 7 ? .94 : i % 4 ? .44 : .7);
        const tone = i%5 === 3 ? "var(--tide)" : i%5 === 4 ? "var(--amber)" : "var(--rust)";
        return <g key={post.path} transform={"translate("+x+" "+y+")"} fill={tone}
          data-star={post.path} data-name={post.title}>
          {i<7&&<circle r={i === 0 ? 25 : 13} opacity=".11"/>}
          {i<7||i%6===0 ? <use href="#flare" transform={"scale("+scale+")"}/>:<circle r={(i%4+2)*(small ? 1.7 : 1)}/>}
        </g>
      })}
      <circle data-ring="" cx="-100" cy="-100" r="16" fill="none" stroke="var(--rust)" strokeWidth="1.6"/>
    </svg>
    <button hidden data-stars="" aria-label={"探索 "+posts.length+" 篇文章的星云，左右键选择，回车阅读"} aria-expanded="false"/>
    <figcaption hidden aria-live="polite"><a></a></figcaption>
  </figure>;
}
