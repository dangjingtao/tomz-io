import mermaid from "mermaid";

let revision = 0;
async function render() {
  const id = ++revision;
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: "strict",
    theme: document.documentElement.classList.contains("dark") ? "dark" : "neutral",
  });
  for (const [i, node] of Array.from(document.querySelectorAll<HTMLElement>("[data-mermaid]")).entries()) {
    const source = node.dataset.mermaidSource || "";
    try {
      const result = await mermaid.render(`tomz-chart-${id}-${i}`, source);
      if (id !== revision) return;
      node.innerHTML = result.svg;
    } catch {
      node.textContent = source;
    }
  }
}
document.addEventListener("tomz:theme", render);
void render();
