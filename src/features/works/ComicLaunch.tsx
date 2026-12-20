import { comicAssetUrl, comicSrcSet, work } from "./work";

export function ComicCover({ fallback }: { fallback: string }) {
  return (
    <img
      data-comic-cover=""
      className="comic-cover"
      alt={work.title + " · " + work.subtitle + "，正式版封面"}
      src={fallback}
      srcSet={comicSrcSet(work.cover.sources)}
      sizes="(max-width: 880px) 90vw, 832px"
      width={work.cover.original.width}
      height={work.cover.original.height}
    />
  );
}

export function ComicLaunch({ fallback }: { fallback: string }) {
  return (
    <section className="comic-launch" aria-label="正式发行版">
      <ComicCover fallback={fallback} />
      <p>{work.description}</p>
      <button data-comic="" hidden aria-haspopup="dialog">
        打开画册 <span aria-hidden="true">→</span>
      </button>
      <details>
        <summary>逐页浏览 · 共 {work.availablePages} 页</summary>
        <nav aria-label="直接查看原画">
          {work.pages.map((p) => (
            <a
              key={p.number}
              href={comicAssetUrl(p.sources.at(-1)!.src)}
              aria-label={"第 " + p.number + " 页"}
            >
              {String(p.number).padStart(2, "0")}
            </a>
          ))}
        </nav>
      </details>
      <h2>实验版手记</h2>
      <p className="experimental-note">以下为早期试读版的原始记录。上方正式版已收齐 32 页。</p>
    </section>
  );
}
