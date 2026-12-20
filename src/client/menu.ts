const menu = document.querySelector<HTMLButtonElement>("[data-menu]")!;
const header = document.querySelector<HTMLElement>(".site-header")!;
const theme = document.querySelector<HTMLButtonElement>("[data-theme-toggle]")!;
const root = document.documentElement;

function setExpanded(expanded: boolean) {
  header.classList.toggle("expanded", expanded);
  menu.setAttribute("aria-expanded", String(expanded));
}

function reflectTheme() {
  const dark = root.classList.contains("dark");
  theme.setAttribute("aria-label", dark ? "切换浅色模式" : "切换深色模式");
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#201f1c" : "#faf9f5");
}
menu.hidden = theme.hidden = false;
header.classList.add("interactive");
reflectTheme();
theme.addEventListener("click", () => {
  const dark = root.classList.toggle("dark");
  reflectTheme();
  try {
    localStorage.setItem("mira-theme", dark ? "dark" : "light");
  } catch {
    /* restricted storage */
  }
  document.dispatchEvent(new Event("tomz:theme"));
});
menu.addEventListener("click", () => {
  const opening = !header.classList.contains("expanded");
  setExpanded(opening);
  if (opening) header.querySelector<HTMLAnchorElement>("nav a")?.focus();
});
document.addEventListener("pointerdown", (event) => {
  if (!header.contains(event.target as Node)) setExpanded(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && header.classList.contains("expanded")) {
    setExpanded(false);
    menu.focus();
  }
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    const query = document.querySelector<HTMLInputElement>("#library-query");
    if (query) {
      query.focus();
      query.select();
    } else document.querySelector<HTMLAnchorElement>(".utilities a")?.click();
  }
});

const categories = document.querySelectorAll<HTMLAnchorElement>("[data-category]");
if (categories.length) {
  const selected = new URLSearchParams(location.search).get("category");
  const category = Array.from(categories).find((a) => a.dataset.category === selected) || categories[0];
  category.setAttribute("aria-current", "page");
  document.querySelectorAll<HTMLElement>("[data-group]").forEach((row) => {
    row.hidden = category !== categories[0] && row.dataset.group !== category.dataset.category;
  });
}

const directory = document.querySelector<HTMLDetailsElement>(".issue-directory");
if (directory) {
  const showContents = () => {
    if (location.hash === "#issue-contents") directory.open = true;
  };
  showContents();
  window.addEventListener("hashchange", showContents);
}

const share = document.querySelector<HTMLButtonElement>("[data-share]");
if (share) {
  share.hidden = false;
  const label = share.querySelector("span")!;
  share.addEventListener("click", async () => {
    const url = location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: document.title, url });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      label.textContent = "链接已复制";
    } catch {
      window.prompt("复制本页链接", url);
    }
    setTimeout(() => {
      label.textContent = "分享";
    }, 1800);
  });
}

if (document.querySelector(".topic-index")) {
  const showTopic = () => {
    if (!location.hash.startsWith("#topic-")) return;
    let id: string;
    try {
      id = decodeURIComponent(location.hash.slice(1));
    } catch {
      return;
    }
    const topic = document.getElementById(id)?.closest(".topic-row");
    if (topic instanceof HTMLDetailsElement) topic.open = true;
  };
  showTopic();
  window.addEventListener("hashchange", showTopic);
}
