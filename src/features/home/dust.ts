// Share the exact ink pattern between the printed SVG and the 3D layer.
export const ink = [
  { color: "--rust", size: 1.25, alpha: 0.45 },
  { color: "--tide", size: 1.65, alpha: 0.44 },
  { color: "--amber", size: 2.1, alpha: 0.72 },
  { color: "--rust", size: 2.5, alpha: 0.65 },
];

export function scatterInk(add: (x: number, y: number, layer: number) => void) {
  let seed = 142;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const scatter = () => random() + random() + random() - 1.5;
  for (let i = 0; i < 2700; i++) {
    const r = Math.pow(random(), 0.83);
    const angle = (i % 3) * 2.0944 + 4.55 * r + scatter() * 0.56;
    const dx = Math.cos(angle) * r * 310 + scatter() * 50;
    const dy = Math.sin(angle) * r * 129 + scatter() * 48;
    const x = Math.round(400 + dx);
    const y = Math.round(214 + dy - dx * 0.19);
    if (y < 16 || y > 401) continue;
    const layer = Math.floor(random() ** 1.6 * ink.length);
    add(x, y, layer);
  }
}
