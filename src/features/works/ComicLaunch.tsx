import { useEffect, useState } from "react";
import { comicSrcSet, readSavedPage, type Comic } from "./work";

type CoverProps = { work: Comic; fallback: string };

export function ComicCover({ work, fallback }: CoverProps) {
  return (
    <img
      data-comic-cover=""
      className="comic-cover"
      alt={work.title + " · " + work.subtitle + "，" + work.label + "封面"}
      src={fallback}
      srcSet={comicSrcSet(work.cover.sources)}
      sizes="(max-width: 880px) 90vw, 832px"
      width={work.cover.original.width}
      height={work.cover.original.height}
    />
  );
}

export function ComicLaunch({ work, fallback, hasNotes }: CoverProps & { hasNotes: boolean }) {
  const [page, setPage] = useState(0);
  useEffect(() => setPage(readSavedPage(work)), [work]);
  return (
    <section className="comic-launch" aria-label={work.label}>
      <ComicCover work={work} fallback={fallback} />
      <p>{work.description}</p>
      {page > 0 && (
        <button
          data-comic=""
          aria-haspopup="dialog"
          onClick={async (e) => {
            const button = e.currentTarget;
            const { openReader } = await import("./open");
            if (button.isConnected) openReader(button, work, () => setPage(readSavedPage(work)));
          }}
        >
          {page > 1 ? "继续第 " + page + " 页" : "开始阅读"} <span aria-hidden="true">→</span>
        </button>
      )}
      <details>
        <summary>逐页浏览 · 共 {work.availablePages} 页</summary>
        <nav aria-label="直接查看原画">
          {work.pages.map((p) => (
            <a
              key={p.number}
              href={p.sources.at(-1)!.src}
              aria-label={"第 " + p.number + " 页"}
            >
              {String(p.number).padStart(2, "0")}
            </a>
          ))}
        </nav>
      </details>
      {hasNotes && (
        <>
          <h2>实验版手记</h2>
          <p className="experimental-note">
            以下为早期试读版的原始记录。上方正式版已收齐 {work.availablePages} 页。
          </p>
        </>
      )}
    </section>
  );
}
