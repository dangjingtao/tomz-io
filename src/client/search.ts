type Fragment = {
  url: string;
  meta: { title?: string; author?: string; date?: string };
  excerpt: string;
};
type Match = { id: string; data(): Promise<Fragment> };
type Pagefind = {
  search(query: string): Promise<{ results: Match[] }>;
  options(options: {
    baseUrl: string;
    excerptLength: number;
    ranking: { metaWeights: Record<string, number> };
  }): Promise<void>;
};

const base = import.meta.env.BASE_URL;
const form = document.querySelector<HTMLFormElement>("[data-search]")!;
const field = form.querySelector("input")!;
const status = form.querySelector<HTMLElement>("[role=status]")!;
const results = document.querySelector<HTMLOListElement>("#search-results")!;
const more = document.querySelector<HTMLButtonElement>("[data-more-results]")!;
const suggestions = document.querySelector<HTMLElement>("[data-search-suggestions]")!;
const batch = 8;
let version = 0;
let timer: number | undefined;
let engine: Promise<Pagefind> | undefined;
let composing = false;

async function loadEngine() {
  const url = base + "pagefind/pagefind.js";
  const module: Pagefind = await import(/* @vite-ignore */ url);
  await module.options({
    baseUrl: base,
    excerptLength: 35,
    ranking: { metaWeights: { title: 15, author: 5 } },
  });
  return module;
}

function render({ url, meta, excerpt }: Fragment) {
  const destination = new URL(url, location.origin);
  if (destination.origin !== location.origin || !destination.pathname.startsWith(base)) {
    throw Error("Search index includes an invalid destination");
  }
  const row = document.createElement("li");
  const title = document.createElement("h2");
  const link = document.createElement("a");
  link.href = destination.pathname;
  link.textContent = meta.title || destination.pathname;
  title.append(link);
  row.append(title);
  const byline = [meta.author, meta.date?.replaceAll("-", ".")].filter(Boolean).join("　");
  if (byline) {
    const line = document.createElement("small");
    line.textContent = byline;
    row.append(line);
  }
  // Only interpret Pagefind's highlight delimiters. Markdown and query text
  // must never become executable HTML in the result list.
  // Pagefind can start a snippet at the indexed metadata, which is already
  // displayed immediately above. Retain only the following body text.
  const plain = excerpt.replace(/<\/?mark>/g, "");
  if (meta.date) {
    const dateStart = plain.indexOf(meta.date);
    const compact = (value: string) => value.replace(/[.\s]/gu, "");
    const printed = [meta.title, meta.author].filter(Boolean).join("");
    if (dateStart >= 0 && compact(plain.slice(0, dateStart)) === compact(printed)) {
      const start = excerpt.indexOf(meta.date + ". ");
      excerpt =
        start >= 0
          ? excerpt.slice(start + meta.date.length + 2)
          : plain.slice(dateStart + meta.date.length).replace(/^\.\s*/, "");
    }
  }
  const snippet = document.createElement("p");
  for (const [i, part] of excerpt.split(/<\/?mark>/g).entries()) {
    const node = i % 2 ? document.createElement("mark") : document.createTextNode("");
    node.textContent = part;
    snippet.append(node);
  }
  row.append(snippet);
  return row;
}

function failed(id: number) {
  if (version !== id) return;
  engine = undefined;
  suggestions.hidden = false;
  status.textContent = "暂时无法读取索引。可以重试，或按年月、主题浏览。";
  results.removeAttribute("aria-busy");
  more.hidden = true;
}

async function search(query: string, id: number) {
  try {
    const api = await (engine ??= loadEngine());
    if (version !== id) return;
    // Pagefind's default prefix fallback may return a shorter term (even
    // one letter) for a nonexistent word. Intersect a contiguous query
    // with its phrase hits without losing the title-weighted order.
    let { results: matches } = await api.search(query);
    if (version !== id) return;
    if (matches.length && /^[\p{L}\p{N}_-]{2,}$/u.test(query)) {
      const exact = await api.search('"' + query + '"');
      const ids = new Set(exact.results.map((item) => item.id));
      matches = matches.filter((match) => ids.has(match.id));
    }
    if (version !== id) return;
    let cursor = 0;
    async function next() {
      results.setAttribute("aria-busy", "true");
      more.disabled = true;
      const page = matches.slice(cursor, cursor + batch);
      const fragments = await Promise.all(page.map((match) => match.data()));
      if (version !== id) return;
      const nodes = fragments.map(render);
      results.append(...nodes);
      if (cursor) nodes[0]?.querySelector("a")?.focus();
      cursor += nodes.length;
      status.textContent =
        cursor === 0
          ? "没有找到相符的内容。"
          : cursor === matches.length
            ? `找到 ${cursor} 条结果`
            : `找到 ${matches.length} 条结果，已显示 ${cursor} 条`;
      more.hidden = cursor >= matches.length;
      more.disabled = false;
      suggestions.hidden = !!matches.length;
      results.removeAttribute("aria-busy");
    }
    more.onclick = () => void next().catch(() => failed(id));
    await next();
  } catch {
    failed(id);
  }
}

function update(delay = 0) {
  window.clearTimeout(timer);
  const query = field.value.trim().slice(0, 120);
  const id = ++version;
  const url = new URL(location.href);
  if (query) url.searchParams.set("q", query);
  else url.searchParams.delete("q");
  try {
    history.replaceState(null, "", url);
  } catch {
    /* sandboxed readers */
  }
  results.replaceChildren();
  more.hidden = true;
  suggestions.hidden = !!query;
  results.removeAttribute("aria-busy");
  status.textContent = query ? "正在查找…" : "";
  if (query) timer = window.setTimeout(() => void search(query, id), delay);
}

form.hidden = false;
field.value = (new URLSearchParams(location.search).get("q") || "").slice(0, 120);
form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!composing) update();
});
field.addEventListener("compositionstart", () => {
  composing = true;
});
field.addEventListener("compositionend", () => {
  composing = false;
  update(170);
});
field.addEventListener("input", () => {
  if (!composing) update(170);
});
field.addEventListener("keydown", (event) => {
  if (composing || event.isComposing) return;
  if (event.key === "Escape") {
    event.preventDefault();
    field.value = "";
    update();
  }
  if (event.key === "ArrowDown" && results.firstChild) {
    event.preventDefault();
    results.querySelector("a")?.focus();
  }
});
results.addEventListener("keydown", (event) => {
  if (!(event.target instanceof HTMLAnchorElement)) return;
  const row = event.target.closest("li");
  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    const sibling = event.key === "ArrowDown" ? row?.nextElementSibling : row?.previousElementSibling;
    const next = sibling?.querySelector("a") ?? (event.key === "ArrowUp" ? field : more.hidden ? null : more);
    next?.focus();
  } else if (event.key === "Escape") field.focus();
});
field.focus({ preventScroll: true });
if (field.value) update();
export {};
