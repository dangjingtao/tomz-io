import { memo } from "react";
import { stars, type Library } from "../../content/library";
import { starLabel } from "./idea-copy";
import { place, type View } from "./orbit";

// One deterministic print behind the interactive stars. No animation loop or GPU context.
function stardust() {
  let seed = 1879;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const bands = ["", "", "", ""];
  for (let i = 0; i < 1900; i++) {
    const u = random(),
      v = random() + random() + random() + random() - 2;
    const t =
      i % 4 === 0
        ? random()
        : 0.51 - (u - 0.5) * 0.57 + Math.cos(7 * u) * 0.065 + v * (0.1 + 0.24 * random());
    if (t < 0 || t > 1) continue;
    const weight = Math.sin(Math.PI * u) * Math.sin(Math.PI * t) * random();
    bands[Math.floor(weight * 4)] +=
      "M" + Math.round(u * 600 - 300) + " " + Math.round(t * 400 - 200) + "h.15";
  }
  return bands;
}
const dust = stardust();
const Dial = memo(function Dial() {
  return (
    <svg
      aria-hidden="true"
      className="orbit-dial"
      viewBox="-300 -200 600 400"
      preserveAspectRatio="xMidYMid meet"
      fill="none"
      stroke="currentColor"
    >
      <g transform="rotate(-20)" strokeWidth=".7">
        {[158, 166, 176].map((r) => (
          <ellipse key={r} rx={r} ry={r * 0.94} opacity=".21" />
        ))}
        <g transform="scale(1 .94)">
          <circle r="171" strokeWidth="3" strokeDasharray=".65 8.304" opacity=".23" />
          <circle r="171" strokeWidth="8" strokeDasharray="1 88.535" opacity=".45" />
        </g>
        {Array.from({ length: 20 }, (_, i) => (
          <path
            key={i}
            opacity=".054"
            d={"M-326 " + (2 + i) + "Q-200 " + (143 + i * 1.8) + " 265 " + (25 - i * 2.5)}
          />
        ))}
      </g>
      {dust.map((d, i) => (
        <path
          key={i}
          d={d}
          strokeLinecap="round"
          opacity={[0.12, 0.28, 0.48, 0.78][i]}
          strokeWidth={[0.56, 0.84, 1, 1.4][i]}
        />
      ))}
    </svg>
  );
});

function Spark() {
  return (
    <svg className="orbit-spark" viewBox="-28 -28 56 56" aria-hidden="true" fill="none" stroke="currentColor">
      <g strokeWidth=".7" className="orbit-halo">
        <circle r="19" opacity=".63" />
        <circle r="22" strokeDasharray="84 60" opacity=".36" />
      </g>
      <g fill="currentColor" stroke="none">
        <path d="M-10-10Q0-2 10-10Q2 0 10 10Q0 2-10 10Q-2 0-10-10" opacity=".56" />
        <path d="M0-19C1-4 3-2 15 0C3 2 1 4 0 19C-1 4-3 2-15 0C-3-2-1-4 0-19" />
        <circle r="2.2" fill="var(--canvas)" />
      </g>
    </svg>
  );
}

type Props = { index: Library; view: View; pick?: (id: string) => void };
export function StarField({ view, index, pick }: Props) {
  const { nodes, more } = place(view, stars);
  const [origin, ...others] = nodes;
  const x = origin.x * 100,
    y = origin.y * 100;
  return (
    <div className="orbit-map" role="group" aria-label="作品星图">
      {pick && <Dial />}
      <svg
        className="orbit-lines"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden="true"
        fill="none"
      >
        {others.map((node) => {
          const dx = node.x * 100 - x,
            dy = node.y * 100 - y;
          const line = stars[view.center].links.find((link) => link.id === node.id)!;
          return (
            <path
              key={node.id}
              className={line.kind}
              data-lit={node.id === view.row.id}
              d={["M", x, y, "q", dx / 2 + dy * 0.115, dy / 2 - dx * 0.115, dx, dy].join(" ")}
              vectorEffect="non-scaling-stroke"
            />
          );
        })}
      </svg>
      {nodes.map(({ path, id, x, y }, i) => {
        const title = index.byPath.get(path)!.title;
        const lit = id === view.row.id;
        const style = { left: x * 100 + "%", top: y * 100 + "%" };
        const content = (
          <>
            <Spark />
            <span>{starLabel(path, title)}</span>
          </>
        );
        const attrs = {
          className: "orbit-star",
          style,
          "data-star": stars[path].key,
          "data-role": i === 0 ? "center" : lit ? "chosen" : "other",
          "data-above": y < 0.42,
        };
        return pick ? (
          <button
            type="button"
            {...attrs}
            key={path}
            onClick={() => pick(id)}
            aria-label={
              title +
              (i === 0 ? "，当前中心" : "") +
              (lit ? (view.open ? "，看关联" : "，对读原句") : "，查看关联")
            }
            aria-pressed={lit}
          >
            {content}
          </button>
        ) : (
          <a {...attrs} key={path} href={"#" + stars[path].key} aria-label={title}>
            {content}
          </a>
        );
      })}
      {more && pick && (
        <button className="orbit-more" type="button" onClick={() => pick(more.id)}>
          更多关联 →
        </button>
      )}
    </div>
  );
}
