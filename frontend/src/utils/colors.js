const HEX = /^#[0-9a-f]{6}$/i;
const channel = (value) => { const c = value / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
export const luminance = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
};
export const contrast = (a, b) => {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
/** Picks white or ink, whichever reads better on the given background. */
export const readableOn = (hex) => (contrast(hex, '#ffffff') >= contrast(hex, '#202b26') ? '#ffffff' : '#202b26');

export function applyBrandColors(colors, root = document.documentElement) {
  for (const key of ['primary', 'secondary', 'accent']) {
    const value = colors?.[key];
    if (HEX.test(value ?? '')) {
      root.style.setProperty(`--brand-${key}`, value);
      root.style.setProperty(`--on-${key}`, readableOn(value));
    } else {
      root.style.removeProperty(`--brand-${key}`);
      root.style.removeProperty(`--on-${key}`);
    }
  }
}
