import {stars as evidence} from "../../content/library";
import React, { memo, useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, History, Pause, Play } from "lucide-react";
import { folioStaticHref } from "@uichat-mira/folio";
import { publishedDay } from "../blog/writing";
import { ink, scatterInk } from "./dust";
import type { Doc } from "../../content/publication";

// Fixed coordinates for the poles of the spiral. Additional posts enter from
// the inside out. Article positions stay put when a newer post is published.
function positions(count: number) {
  const points: number[][] = [
    [393, 218],
    [557, 127],
    [222, 240],
    [342, 110],
    [472, 287],
    [671, 190],
    [120, 284],
    [307, 182],
    [456, 153],
    [268, 303],
    [461, 66],
    [605, 252],
    [376, 349],
    [197, 147],
  ];
  for (let i = points.length; i < count; i++) {
    // Stop testing a candidate once a closer star rules it out. No allocations
    // or distance matrix per pair, including when the archive grows.
    let best = [0, 0];
    let score = -1;
    for (let j = 0; j < 36; j++) {
      const n = i * 36 + j;
      const phi = n * 2.399963;
      const r = Math.sqrt((n * 0.75487766) % 1);
      const dx = 294 * r * Math.cos(phi);
      const dy = 143 * r * Math.sin(phi);
      const x = Math.round(400 + dx);
      const y = Math.round(215 + dy - 0.185 * dx);
      let distance = Infinity;
      const weight = (1.4 - 0.73 * r) ** 2;
      for (const [a, b] of points) {
        distance = Math.min(distance, (a - x) ** 2 + (b - y) ** 2);
        if (distance * weight <= score) break;
      }
      if (distance * weight > score) {
        score = distance * weight;
        best = [x, y];
      }
    }
    points.push(best);
  }
  return points.slice(0, count);
}

const grains = ink.map(() => "");
scatterInk((x, y, layer) => {
  grains[layer] += "M" + x + " " + y + "h.1";
});

const Field = memo(function Field() {
  return (
    <>
      <defs>
        <radialGradient id="haze">
          <stop stopColor="var(--amber)" stopOpacity=".35" />
          <stop offset=".44" stopColor="var(--rust)" stopOpacity=".1" />
          <stop offset="1" stopColor="var(--rust)" stopOpacity="0" />
        </radialGradient>
        <path id="flare" d="M0 -18 Q1 -1 13 0 Q1 1 0 18 Q-1 1 -13 0 Q-1 -1 0 -18Z" />
      </defs>
      <g transform="rotate(-12 400 212)" fill="url(#haze)">
        <ellipse cx="400" cy="212" rx="332" ry="154" />
        <ellipse cx="402" cy="220" rx="190" ry="60" />
      </g>
      <g fill="none" stroke="var(--tide)" strokeWidth={0.8} opacity=".52">
        <ellipse cx="394" cy="214" rx="361" ry="104" transform="rotate(-13 394 214)" strokeDasharray="1 5" />
        <ellipse cx="398" cy="213" rx="347" ry="76" transform="rotate(-13 398 213)" opacity=".57" />
        <ellipse
          cx="398"
          cy="213"
          rx="289"
          ry="133"
          transform="rotate(-24 398 213)"
          strokeDasharray="24 6 1 6 1 5"
          opacity=".5"
        />
        <ellipse cx="399" cy="425" rx="122" ry="12" opacity=".55" />
        <ellipse cx="399" cy="425" rx="175" ry="20" opacity=".6" strokeDasharray="1 4" />
      </g>
      <g data-grains="" fill="none" strokeLinecap="round">
        {grains.map((d, i) => (
          <path
            key={i}
            d={d}
            stroke={"var(" + ink[i].color + ")"}
            strokeWidth={ink[i].size}
            opacity={ink[i].alpha}
          />
        ))}
      </g>
      <g fill="none" stroke="var(--rust)" strokeWidth={0.78}>
        {Array.from({ length: 36 }, (_, i) => {
          const t = i / 35 - 0.5;
          const x = 400 + t * 570;
          const y = 110 + Math.abs(t) * 228 - t * 84 + Math.sin(i * 11) * 28;
          const side = Math.sin(i * 13.4);
          const round = Math.round;
          const d = [
            "M",
            round(380 + t * 206),
            round(424 + side * 9 - 25 * t * t),
            "C",
            round(355 + 52 * t),
            round(392 + side * 11),
            round(462 + 28 * t),
            round(377 + side * 10),
            round(395 + 52 * t),
            round(312 + side * 13),
            "S",
            round(x + side * 88),
            round(276 + side * 35),
            round(x),
            round(y),
          ].join(" ");
          return (
            <path
              key={i}
              d={d}
              opacity={0.18 + 0.11 * (1 + side)}
              stroke={i % 3 ? "var(--rust)" : "var(--tide)"}
            />
          );
        })}
      </g>
    </>
  );
});

type Light = ReturnType<typeof import("./starlight").lightField>;
type Star = { x: number; y: number; post: Doc; day: string };

function constellation(posts: Doc[]) {
  const points = positions(posts.length);
  return posts
    .slice()
    .reverse()
    .map((post, i) => {
      const [x, y] = points[i];
      return { x, y, post, day: publishedDay(post) };
    });
}

function useLight(field: React.RefObject<HTMLElement | null>, selected?: Star, neighbors?: Star[]) {
  const light = useRef<Light>(undefined);
  const current = useRef({ selected, neighbors });
  useEffect(() => {
    current.current = { selected, neighbors };
    light.current?.select(selected, neighbors);
  }, [selected, neighbors]);
  useEffect(() => {
    const node = field.current!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let disposed = false;
    let explored = false;
    function stop() {
      light.current?.destroy();
      light.current = undefined;
    }
    async function start() {
      if (reduced.matches) return stop();
      if (!explored || light.current) return;
      try {
        const { lightField } = await import("./starlight");
        if (disposed || reduced.matches || light.current) return;
        light.current = lightField(node);
        light.current?.select(current.current.selected, current.current.neighbors);
      } catch (error) {
        console.warn("Using the static star field", error);
      }
    }
    // The resting SVG is complete on its own. Load optional WebGL only
    // when a reader actually explores it, including touch and keyboard.
    function explore() {
      if (explored) return;
      explored = true;
      void start();
    }
    reduced.addEventListener("change", start);
    node.addEventListener("webglcontextlost", stop, true);
    node.addEventListener("pointerenter", explore);
    node.addEventListener("pointerdown", explore);
    node.addEventListener("focusin", explore);
    return () => {
      disposed = true;
      reduced.removeEventListener("change", start);
      node.removeEventListener("webglcontextlost", stop, true);
      node.removeEventListener("pointerenter", explore);
      node.removeEventListener("pointerdown", explore);
      node.removeEventListener("focusin", explore);
      stop();
    };
  }, [field]);
  return light;
}

function StarField({ stars, base, ready }: { stars: Star[]; base: string; ready: boolean }) {
  const field = useRef<HTMLElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const link = useRef<HTMLAnchorElement>(null);
  const [index, setIndex] = useState(-1);
  const pinned = useRef(false);
  const pending = useRef(-1);
  const timer = useRef<number>(0);
  const chosen = stars[index];
  const near = useMemo(() => {
    if (!chosen) return [];
    const linked = new Set(evidence[chosen.post.path]?.links.map(link=>link.to));
    return stars.filter(s=>linked.has(s.post.path)).slice(0,3);
  }, [chosen, stars]);
  const light = useLight(field, chosen, near);

  function cancelHover() {
    clearTimeout(timer.current);
    pending.current = -1;
  }
  function clear() {
    cancelHover();
    pinned.current = false;
    setIndex(-1);
  }
  function pin(i: number) {
    cancelHover();
    pinned.current = true;
    setIndex(i);
  }
  useEffect(() => {
    clear();
    return cancelHover;
  }, [stars]);
  useEffect(() => {
    function outside(event: Event) {
      if (!field.current?.contains(event.target as Node)) clear();
    }
    function escape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      if (document.activeElement === link.current) button.current?.focus({ preventScroll: true });
      clear();
    }
    const events = new AbortController();
    const { signal } = events;
    document.addEventListener("pointerdown", outside, { signal });
    document.addEventListener("focusin", outside, { signal });
    document.addEventListener("keydown", escape, { signal });
    return () => events.abort();
  }, []);
  function nearest(e: React.MouseEvent<HTMLButtonElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - box.left) * 800) / box.width;
    const y = ((e.clientY - box.top) * 472) / box.height;
    let i = -1,
      distance = Infinity;
    stars.forEach((star, j) => {
      const d = Math.hypot(star.x - x, star.y - y);
      if (d < distance) {
        i = j;
        distance = d;
      }
    });
    return { i, distance, x, y };
  }
  function hover(e: React.PointerEvent<HTMLButtonElement>) {
    if (pinned.current || e.pointerType === "touch") return;
    const { i, distance, x, y } = nearest(e);
    light.current?.point(x, y);
    if (distance >= 59 || i === index || (chosen && Math.hypot(chosen.x - x, chosen.y - y) < distance + 8))
      return cancelHover();
    if (i === pending.current) return;
    cancelHover();
    pending.current = i;
    timer.current = window.setTimeout(() => setIndex(i), 85);
  }
  return (
    <figure
      ref={field}
      className="nebula"
      onPointerLeave={(e) => {
        if (!pinned.current && e.pointerType !== "touch") clear();
      }}
    >
      <svg viewBox="0 0 800 472" aria-hidden="true" focusable="false">
        <Field />
        {stars.map(({ post, x, y }, i) => {
          const scale = i === 0 ? 1.44 : i < 7 ? 0.94 : i % 4 ? 0.44 : 0.7;
          const tone = i % 5 === 3 ? "var(--tide)" : i % 5 === 4 ? "var(--amber)" : "var(--rust)";
          return (
            <g key={post.path} transform={"translate(" + x + " " + y + ")"} fill={tone} data-star={post.path}>
              {i < 7 && <circle r={i === 0 ? 25 : 13} opacity=".11" />}
              {i < 7 || i % 6 === 0 ? (
                <use href="#flare" transform={"scale(" + scale + ")"} />
              ) : (
                <circle r={(i % 4) + 2} />
              )}
            </g>
          );
        })}
        {chosen && <circle data-ring="" cx={chosen.x} cy={chosen.y} r="16" />}
      </svg>
      {ready && stars.length > 0 && (
        <button
          ref={button}
          type="button"
          aria-label={"探索 " + stars.length + " 篇文章的星云，左右键选择，回车阅读"}
          aria-expanded={!!chosen}
          onPointerMove={hover}
          onPointerLeave={cancelHover}
          onClick={(e) => {
            if (e.detail === 0) return chosen ? link.current?.click() : pin(stars.length - 1);
            const { i, distance } = nearest(e);
            if (distance > 88 || (pinned.current && index === i)) return clear();
            pin(i);
          }}
          onKeyDown={(e) => {
            if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
            e.preventDefault();
            const delta = e.key === "ArrowRight" ? 1 : -1;
            pin(index < 0 ? stars.length - 1 : (index + delta + stars.length) % stars.length);
          }}
        />
      )}
      <figcaption hidden={!chosen} aria-live="polite">
        {chosen && (
          <a key={chosen.post.path} ref={link} href={folioStaticHref(base, chosen.post.path)}>
            {chosen.post.title} <ArrowUpRight size={15} />
          </a>
        )}
      </figcaption>
    </figure>
  );
}

export function Nebula({ posts, base, ready }: { posts: Doc[]; base: string; ready: boolean }) {
  const stars = useMemo(() => constellation(posts), [posts]);
  const days = useMemo(() => [...new Set(stars.map((s) => s.day).filter(Boolean))], [stars]);
  const last = days.length - 1;
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(last);
  const [playing, setPlaying] = useState(false);
  const visible = useMemo(
    () => (!open || step === last ? stars : stars.filter((s) => s.day && s.day <= days[step])),
    [stars, step, open, last, days],
  );
  useEffect(() => {
    if (!playing) return;
    if (step >= last) return setPlaying(false);
    const timer = window.setTimeout(() => setStep(step + 1), 650);
    return () => clearTimeout(timer);
  }, [playing, step, last]);

  return (
    <div className="sky">
      <StarField stars={visible} base={base} ready={ready} />
        <div className="chronicle">
          <a className="map-link" href={folioStaticHref(base,"/ideas")}>思想星图 ↗</a>
          {ready && last>0 && <>
          <button
            type="button"
            aria-expanded={open}
            aria-controls="writing-history"
            onClick={() => {
              setPlaying(false);
              setStep(last);
              setOpen(!open);
            }}
          >
            <History size={14} />
            {open ? "收起时间轴" : "回看写作历程"}
          </button>
          <div id="writing-history" hidden={!open}>
            <button
              type="button"
              aria-label={playing ? "暂停" : "播放写作历程"}
              onClick={() => {
                if (step === last) setStep(0);
                setPlaying(!playing);
              }}
            >
              {playing ? <Pause size={15} /> : <Play size={15} />}
            </button>
            <input
              type="range"
              min={0}
              max={last}
              value={step}
              aria-label="截至发表日期"
              aria-valuetext={days[step] + "，共 " + visible.length + " 篇"}
              style={{ "--extent": (step / last) * 100 + "%" } as React.CSSProperties}
              onChange={(e) => {
                setPlaying(false);
                setStep(Number(e.target.value));
              }}
            />
            <output>
              {days[step].replaceAll("-", ".")} · {visible.length} 篇
            </output>
          </div>
          </>}
        </div>
    </div>
  );
}
