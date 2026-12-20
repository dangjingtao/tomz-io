import { comicAssetUrl, work } from "./work";

export function ComicLaunch() {
  return (
    <section className="comic-launch" aria-label="正式发行版">
      <p>{work.description}</p>
      <button data-comic="" hidden aria-haspopup="dialog">
        打开画册 <span aria-hidden="true">→</span>
      </button>
      <details>
        <summary>逐页浏览 · 共 {work.availablePages} 页</summary>
        <nav aria-label="直接查看原画">
          {work.pages.map((p) => (
            <a key={p.number} href={comicAssetUrl(p.sources[0].src)} aria-label={"第 " + p.number + " 页"}>
              {String(p.number).padStart(2, "0")}
            </a>
          ))}
        </nav>
      </details>
      <h2>实验版手记</h2>
    </section>
  );
}
