export const DEFAULT_CUSTOM_PRIMARY = '#3182F6';

export const CUSTOM_PRIMARY_PRESETS = {
  indigo: '#6366F1',
  cyan: '#0891B2',
  teal: '#14B8A6',
  lime: '#65A30D',
  amber: '#D97706',
  crimson: '#BE123C',
  magenta: '#D946EF',
  slate: '#64748B',
} as const;

export const CUSTOM_BACKGROUND_PRESETS = {
  pure: '#F8FAFC',
  warm: '#FDF9F3',
  cool: '#F5FAFF',
  graphite: '#1E232A',
  midnight: '#0F172A',
  black: '#000000',
} as const;

const legacyBackgrounds = { mint: '#F4FBF7', rose: '#FDF9FA', ...CUSTOM_BACKGROUND_PRESETS };
export const DEFAULT_CUSTOM_BACKGROUND = CUSTOM_BACKGROUND_PRESETS.pure;

type RGB = [number, number, number];
const WHITE: RGB = [255, 255, 255];
const BLACK: RGB = [0, 0, 0];

export function normalizeThemeColor(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const hex = value.replace(/^#/, '');
  return /^[0-9a-f]{6}$/i.test(hex) ? `#${hex.toUpperCase()}` : undefined;
}

export function normalizeThemeBackground(value: unknown): string | undefined {
  if (typeof value === 'string' && Object.hasOwn(legacyBackgrounds, value)) {
    return legacyBackgrounds[value as keyof typeof legacyBackgrounds];
  }
  return normalizeThemeColor(value);
}

function rgb(hex: string): RGB {
  const number = Number.parseInt(hex.slice(1), 16);
  return [number >> 16, (number >> 8) & 255, number & 255];
}

function hexString(color: RGB) {
  return `#${color
    .map((channel) => channel.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase()}`;
}

function rgbString(color: RGB) {
  return color.join(' ');
}

function mix([r1, g1, b1]: RGB, [r2, g2, b2]: RGB, amount: number): RGB {
  return [
    Math.round(r1 + (r2 - r1) * amount),
    Math.round(g1 + (g2 - g1) * amount),
    Math.round(b1 + (b2 - b1) * amount),
  ];
}

function linearize(channel: number) {
  const encoded = channel / 255;
  return encoded <= 0.04045 ? encoded / 12.92 : ((encoded + 0.055) / 1.055) ** 2.4;
}

function luminance([r, g, b]: RGB) {
  return 0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b);
}

function contrast(first: RGB, second: RGB) {
  const a = luminance(first);
  const b = luminance(second);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

function readableColor(color: RGB, surfaces: RGB[], ink: RGB, minimum: number): RGB {
  // Stay on the selected hue as far as possible, with a contrast-safe neutral endpoint.
  for (let step = 0; step < 100; step++) {
    const candidate = mix(color, ink, step / 100);
    if (surfaces.every((surface) => contrast(candidate, surface) >= minimum)) return candidate;
  }
  return ink;
}

function midChannel(color: RGB) {
  return (Math.min(...color) + Math.max(...color)) / 2;
}

export function backgroundBrightness(hex: string): number {
  return Math.round((midChannel(rgb(hex)) / 255) * 100);
}

export function backgroundAtBrightness(anchor: string, brightness: number): string {
  const color = rgb(anchor);
  const middle = midChannel(color);
  const target = (Math.min(100, Math.max(0, brightness)) / 100) * 255;
  if (target === middle) return anchor;
  if (target < middle) return hexString(mix(color, BLACK, (middle - target) / middle));
  return hexString(mix(color, WHITE, (target - middle) / (255 - middle)));
}

export function suggestedPrimaryColor(
  primaryHex: string,
  backgroundHex: string,
): string | undefined {
  const primary = rgb(primaryHex);
  const background = rgb(backgroundHex);
  if (contrast(primary, background) >= 2) return undefined;
  const ink = contrast(WHITE, background) > contrast(BLACK, background) ? WHITE : BLACK;
  return hexString(readableColor(primary, [background], ink, 2.05));
}

export function deriveCustomTheme(primaryHex: string, backgroundHex: string) {
  const primary = rgb(primaryHex);
  const background = rgb(backgroundHex);
  const dark = contrast(WHITE, background) > contrast(BLACK, background);
  const ink = dark ? WHITE : BLACK;
  const darkenSurfaces = dark && luminance(background) >= 0.11;
  const surfaceEnd = darkenSurfaces ? BLACK : WHITE;
  const surface = mix(background, surfaceEnd, dark ? 0.09 : 0.88);
  const elevated = mix(background, surfaceEnd, dark ? 0.14 : 0.48);
  const sunken = dark ? background : mix(background, WHITE, 0.17);
  const tint = readableColor(mix(surface, primary, 0.1), [ink], dark ? BLACK : WHITE, 4.5);
  const surfaces = [background, surface, elevated, sunken];
  const textAccent = readableColor(primary, surfaces, ink, 4.5);
  const textMuted = readableColor(mix(background, ink, 0.55), surfaces, ink, 4.5);
  const operatorText = readableColor(primary, [tint], ink, 4.5);
  const button = readableColor(primary, [WHITE], BLACK, 5.4);
  return {
    baseStyle: dark ? ('nitro' as const) : ('zen' as const),
    colors: {
      '--rw-theme-background': rgbString(background),
      '--rw-theme-surface': rgbString(surface),
      '--rw-theme-elevated': rgbString(elevated),
      '--rw-theme-sunken': rgbString(sunken),
      '--rw-theme-ink': rgbString(ink),
      '--rw-theme-muted': rgbString(textMuted),
      '--rw-theme-border': rgbString(mix(background, ink, 0.2)),
      '--rw-theme-accent': rgbString(textAccent),
      '--rw-theme-tint': rgbString(tint),
      '--rw-theme-operator': rgbString(operatorText),
      '--rw-theme-button': rgbString(button),
      '--rw-theme-hover': rgbString(mix(button, BLACK, 0.12)),
      '--rw-theme-active': rgbString(mix(button, BLACK, 0.24)),
    },
  };
}
