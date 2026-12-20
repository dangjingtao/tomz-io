import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  comicAssetUrl,
  comicSrcSet,
  pageNumbers,
  pickComicSource,
  progressKey,
  type ComicManifest,
  type PageNumber,
  work,
} from "./work";
import manifest from "./published-manifest.json";

type Props = {
  initialPage: number;
  onClose: () => void;
};

type DragState = {
  pointerId: number;
  startX: number;
  startY: number;
  originX: number;
  originY: number;
};

type PageImageProps = {
  number: number;
  manifest: ComicManifest;
  className?: string;
  style?: CSSProperties;
  thumbnail?: boolean;
  zoomed?: boolean;
};

function PageImage({
  number,
  manifest,
  className = "",
  style,
  thumbnail = false,
  zoomed = false,
}: PageImageProps) {
  const [failed, setFailed] = useState(false);
  const page = manifest.pages.find((candidate) => candidate.number === number);
  if (!page) return null;
  const source = pickComicSource(page.sources, thumbnail ? 320 : 960);
  if (!source) return null;
  if (!thumbnail && failed)
    return (
      <div className="comic-error" role="status" onClick={(event) => event.stopPropagation()}>
        <p>第 {number} 页暂时无法载入。</p>
        <button type="button" onClick={() => setFailed(false)}>
          重新加载
        </button>
        <a href={comicAssetUrl(page.sources.at(-1)!.src)}>查看原图</a>
      </div>
    );
  return (
    <img
      onError={() => setFailed(true)}
      aria-label={`第 ${number} 页`}
      className={`comic-page-sprite ${className}`.trim()}
      src={comicAssetUrl(source.src)}
      srcSet={thumbnail ? undefined : comicSrcSet(page.sources)}
      sizes={thumbnail ? undefined : zoomed ? "1500px" : "(max-width: 900px) 100vw, 960px"}
      width={source.width}
      height={source.height}
      loading={thumbnail ? "lazy" : "eager"}
      draggable={false}
      alt={`《${work.title}》第 ${number} 页`}
      style={{
        aspectRatio: `${page.original.width} / ${page.original.height}`,
        ...style,
      }}
    />
  );
}

export default function ComicReader({ initialPage, onClose }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const hideTimerRef = useRef<number | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const swipeRef = useRef<{ x: number; y: number } | null>(null);
  const suppressClickRef = useRef(false);
  const initialIndex = Math.max(0, pageNumbers.indexOf(initialPage as PageNumber));
  const [index, setIndex] = useState(initialIndex);
  const [directoryOpen, setDirectoryOpen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const page = pageNumbers[index];
  const directoryWasOpen = useRef(false);
  const directoryTrigger = useRef<HTMLButtonElement>(null);
  const directoryClose = useRef<HTMLButtonElement>(null);

  const directoryEntries = useMemo(
    () =>
      Array.from({ length: work.pageCount }, (_, offset) => {
        const number = offset + 1;
        const pageIndex = pageNumbers.indexOf(number);
        return { number, index: pageIndex, missing: pageIndex < 0 };
      }),
    [],
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(progressKey, String(page));
    } catch {
      /* private mode */
    }
  }, [page]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        if (directoryOpen) setDirectoryOpen(false);
        else if (zoom > 1) resetZoom();
        else void close();
        return;
      }
      if (directoryOpen || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key === "Home" || event.key === "End") {
        event.preventDefault();
        goToPage(event.key === "Home" ? 0 : pageNumbers.length - 1);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        showPrevious();
      } else if (
        event.key === "ArrowRight" ||
        (event.key === " " && !(event.target instanceof HTMLButtonElement))
      ) {
        event.preventDefault();
        showNext();
      } else if (event.key === "+" || event.key === "=") {
        setZoom(2);
      } else if (event.key === "-" || event.key === "0") {
        resetZoom();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  });

  useEffect(() => {
    revealControls();
    if (directoryOpen) directoryClose.current?.focus();
    else if (directoryWasOpen.current) directoryTrigger.current?.focus();
    directoryWasOpen.current = directoryOpen;
    return clearHideTimer;
  }, [directoryOpen]);

  function clearHideTimer() {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  }

  function hideControls() {
    clearHideTimer();
    setControlsVisible(false);
  }

  function revealControls() {
    clearHideTimer();
    setControlsVisible(true);
    if (!directoryOpen) {
      hideTimerRef.current = window.setTimeout(() => {
        hideTimerRef.current = null;
        setControlsVisible(false);
      }, 4000);
    }
  }

  function resetZoom() {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }

  function goToPage(nextIndex: number) {
    setIndex(Math.max(0, Math.min(nextIndex, pageNumbers.length - 1)));
    resetZoom();
    revealControls();
  }

  function showPrevious() {
    if (zoom <= 1) goToPage(index - 1);
  }

  function showNext() {
    if (zoom <= 1) goToPage(index + 1);
  }

  async function requestLandscapeFullscreen() {
    const node = rootRef.current;
    try {
      if (node?.requestFullscreen && !document.fullscreenElement) {
        await node.requestFullscreen({ navigationUI: "hide" });
      }
    } catch {
      // Fullscreen is progressive enhancement; 100dvh still provides a reader shell.
    }
    if (!document.fullscreenElement) return;
    try {
      const orientation = screen.orientation as ScreenOrientation & {
        lock?: (value: "landscape") => Promise<void>;
      };
      await orientation.lock?.("landscape");
    } catch {
      // iOS Safari and embedded browsers often reject orientation locking.
    }
  }

  async function close() {
    clearHideTimer();
    if (document.fullscreenElement) {
      try {
        await document.exitFullscreen();
      } catch {
        // The browser may already have left fullscreen.
      }
    }
    onClose();
  }

  function handleReaderPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse") revealControls();
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (controlsVisible) revealControls();
    if (zoom > 1) {
      dragRef.current = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        originX: pan.x,
        originY: pan.y,
      };
      event.currentTarget.setPointerCapture(event.pointerId);
      return;
    }
    swipeRef.current = { x: event.clientX, y: event.clientY };
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const image = event.currentTarget.querySelector("img");
    if (!image) return;
    const clamp = (distance: number, edge: number) => Math.min(edge, Math.max(-edge, distance));
    setPan({
      x: clamp(drag.originX + event.clientX - drag.startX, (image.clientWidth * (zoom - 1)) / 2),
      y: clamp(drag.originY + event.clientY - drag.startY, (image.clientHeight * (zoom - 1)) / 2),
    });
  }

  function handlePointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (drag?.pointerId === event.pointerId) {
      dragRef.current = null;
      event.currentTarget.releasePointerCapture(event.pointerId);
      return;
    }
    const start = swipeRef.current;
    swipeRef.current = null;
    if (!start || zoom > 1) return;
    const deltaX = event.clientX - start.x;
    const deltaY = event.clientY - start.y;
    if (Math.abs(deltaX) > 54 && Math.abs(deltaX) > Math.abs(deltaY) * 1.25) {
      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 0);
      if (deltaX < 0) showNext();
      else showPrevious();
    }
  }

  function handleClick(event: ReactMouseEvent<HTMLDivElement>) {
    if (suppressClickRef.current || zoom > 1) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = (event.clientX - rect.left) / rect.width;
    if (ratio < 0.25) showPrevious();
    else if (ratio > 0.75) showNext();
    else if (controlsVisible) hideControls();
    else revealControls();
  }

  return (
    <div
      ref={rootRef}
      className={`comic-reader${controlsVisible || directoryOpen || zoom > 1 ? " controls-visible" : ""}`}
      onPointerMove={handleReaderPointerMove}
    >
      <div
        className={`comic-stage${zoom > 1 ? " is-zoomed" : ""}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => {
          dragRef.current = null;
          swipeRef.current = null;
        }}
        onClick={handleClick}
        onDoubleClick={() => (zoom > 1 ? resetZoom() : setZoom(2))}
      >
        <PageImage
          key={page}
          zoomed={zoom > 1}
          number={page}
          manifest={manifest}
          style={{ transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})` }}
        />
      </div>

      <header
        inert={directoryOpen}
        className="comic-toolbar comic-toolbar-top"
        onPointerDown={() => revealControls()}
      >
        <button type="button" onClick={() => void close()}>
          退出阅读
        </button>
        <strong>
          {work.title}：{work.subtitle}
        </strong>
        <button type="button" onClick={() => void requestLandscapeFullscreen()}>
          全屏
        </button>
      </header>

      <footer
        inert={directoryOpen}
        className="comic-toolbar comic-toolbar-bottom"
        onPointerDown={() => revealControls()}
      >
        <button type="button" aria-label="上一页" disabled={zoom > 1 || index <= 0} onClick={showPrevious}>
          ←
        </button>
        <span className="comic-page-indicator" aria-live="polite">
          第 {page} 页 · {index + 1}/{pageNumbers.length}
        </span>
        <button ref={directoryTrigger} type="button" onClick={() => setDirectoryOpen(true)}>
          目录
        </button>
        <button type="button" onClick={() => (zoom > 1 ? resetZoom() : setZoom(2))}>
          {zoom > 1 ? "复原" : "放大"}
        </button>
        <button
          type="button"
          aria-label="下一页"
          disabled={zoom > 1 || index >= pageNumbers.length - 1}
          onClick={showNext}
        >
          →
        </button>
      </footer>

      {directoryOpen ? (
        <div className="comic-directory-backdrop" role="presentation" onClick={() => setDirectoryOpen(false)}>
          <aside
            className="comic-directory"
            role="dialog"
            aria-modal="true"
            aria-label="页码目录"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="comic-directory-head">
              <div>
                <h3>页码目录</h3>
              </div>
              <button ref={directoryClose} type="button" onClick={() => setDirectoryOpen(false)}>
                关闭
              </button>
            </div>
            <div className="comic-directory-grid">
              {directoryEntries.map((entry) => (
                <button
                  className={`${entry.index === index ? "active" : ""}${entry.missing ? " missing" : ""}`}
                  type="button"
                  key={entry.number}
                  aria-label={`第 ${entry.number} 页`}
                  aria-current={entry.index === index ? "page" : undefined}
                  disabled={entry.missing}
                  onClick={() => {
                    if (entry.index < 0) return;
                    goToPage(entry.index);
                    setDirectoryOpen(false);
                  }}
                >
                  {entry.missing ? (
                    <span>缺页</span>
                  ) : (
                    <PageImage number={entry.number} manifest={manifest} thumbnail />
                  )}
                  <small>{String(entry.number).padStart(2, "0")}</small>
                </button>
              ))}
            </div>
          </aside>
        </div>
      ) : null}
    </div>
  );
}
