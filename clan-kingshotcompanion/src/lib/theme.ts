/** Generate a full dark palette from a single accent hex. */
export function applyTheme(accent: string) {
  const root = document.documentElement;
  const { h, s, l } = hexToHsl(accent);

  // Very dark tones of the same hue
  const bg = hslToHex(h, Math.min(s, 40), 6);
  const surface = hslToHex(h, Math.min(s, 35), 11);
  const surface2 = hslToHex(h, Math.min(s, 30), 16);
  const border = hslToHex(h, Math.min(s, 25), 28);
  const muted = hslToHex(h, 15, 65);
  const fg = "#fafaf9";

  // Primary text contrast
  const primaryFg = l > 55 ? "#0c0a09" : "#fafafa";

  root.style.setProperty("--color-primary", accent);
  root.style.setProperty("--color-primary-fg", primaryFg);
  root.style.setProperty("--color-bg", bg);
  root.style.setProperty("--color-surface", surface);
  root.style.setProperty("--color-surface-2", surface2);
  root.style.setProperty("--color-border", border);
  root.style.setProperty("--color-muted", muted);
  root.style.setProperty("--color-fg", fg);
}

function hexToHsl(hex: string): { h: number; s: number; l: number } {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
    else if (max === g) h = ((b - r) / d + 2) / 6;
    else h = ((r - g) / d + 4) / 6;
  }
  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
}

function hslToHex(h: number, s: number, l: number): string {
  s /= 100; l /= 100;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color).toString(16).padStart(2, "0");
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}
