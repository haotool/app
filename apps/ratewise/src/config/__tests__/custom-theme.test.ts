import { describe, expect, it } from 'vitest';
import {
  CUSTOM_BACKGROUND_PRESETS,
  CUSTOM_PRIMARY_PRESETS,
  deriveCustomTheme,
  normalizeThemeBackground,
  normalizeThemeColor,
} from '../custom-theme';

function contrast(first: string, second: string) {
  function luminance(rgb: string) {
    const [red = 0, green = 0, blue = 0] = rgb.split(' ').map((channel) => {
      const scaled = Number(channel) / 255;
      return scaled <= 0.04045 ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  }
  const colors = [luminance(first), luminance(second)];
  return (Math.max(...colors) + 0.05) / (Math.min(...colors) + 0.05);
}

describe('custom theme tokens', () => {
  it('normalizes hex and restores historical background preferences', () => {
    expect(normalizeThemeColor('ffffff')).toBe('#FFFFFF');
    expect(normalizeThemeColor('#879aB2')).toBe('#879AB2');
    expect(normalizeThemeColor('#fff;display:none')).toBeUndefined();
    expect(normalizeThemeBackground('mint')).toBe('#F4FBF7');
    expect(normalizeThemeBackground('rose')).toBe('#FDF9FA');
    expect(normalizeThemeBackground('toString')).toBeUndefined();
  });

  it('preserves AA for text against each neutral surface and for filled buttons', () => {
    const accents = [...Object.values(CUSTOM_PRIMARY_PRESETS), '#FFFFFF', '#000000', '#F5F5F0'];
    const backgrounds = [
      ...Object.values(CUSTOM_BACKGROUND_PRESETS),
      '#777777',
      '#767676',
      '#FFFFFF',
      '#AE2304',
      '#188034',
      '#704FB8',
    ];
    for (const accent of accents) {
      for (const background of backgrounds) {
        const { colors } = deriveCustomTheme(accent, background);
        for (const surface of [
          colors['--rw-theme-background'],
          colors['--rw-theme-sunken'],
          colors['--rw-theme-surface'],
          colors['--rw-theme-elevated'],
        ]) {
          for (const ink of [
            colors['--rw-theme-accent'],
            colors['--rw-theme-ink'],
            colors['--rw-theme-muted'],
          ]) {
            expect(
              contrast(ink, surface),
              `${accent} on ${background}: ${ink} / ${surface}`,
            ).toBeGreaterThanOrEqual(4.5);
          }
        }
        expect(
          contrast(colors['--rw-theme-tint'], colors['--rw-theme-operator']),
        ).toBeGreaterThanOrEqual(4.5);
        for (const fill of [
          colors['--rw-theme-button'],
          colors['--rw-theme-hover'],
          colors['--rw-theme-active'],
        ]) {
          expect(contrast(fill, '255 255 255')).toBeGreaterThanOrEqual(4.5);
        }
      }
    }
  });
});
