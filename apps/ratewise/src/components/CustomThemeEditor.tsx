import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, ChevronDown, Home, Plus, Settings, Star, TrendingUp, X } from 'lucide-react';
import { HexColorPicker } from 'react-colorful';
import {
  backgroundAtBrightness,
  backgroundBrightness,
  CUSTOM_BACKGROUND_PRESETS,
  CUSTOM_PRIMARY_PRESETS,
  DEFAULT_CUSTOM_BACKGROUND,
  DEFAULT_CUSTOM_PRIMARY,
  normalizeThemeColor,
  suggestedPrimaryColor,
} from '../config/custom-theme';
import { applyTheme, type ThemeConfig } from '../config/themes';
import { ThemeResetButton } from './ThemeResetButton';
import './custom-theme-studio.css';

type PresetName = keyof typeof CUSTOM_PRIMARY_PRESETS | keyof typeof CUSTOM_BACKGROUND_PRESETS;

interface ThemeSwatchesProps {
  kind: 'primary' | 'background';
  value: string;
  presets: Partial<Record<PresetName, string>>;
  onChange: (value: string) => void;
}

function ThemeSwatches({ kind, value, presets, onChange }: ThemeSwatchesProps) {
  const { t } = useTranslation();

  return (
    <fieldset className="min-w-0" data-testid={`theme-${kind}-swatches`}>
      <legend className="text-sm font-semibold">{t(`customTheme.${kind}`)}</legend>
      <div className={`grid ${kind === 'primary' ? 'grid-cols-8' : 'grid-cols-6'} gap-1`}>
        {Object.entries(presets).map(([name, hex]) => (
          <button
            key={hex}
            type="button"
            className="grid min-h-11 place-items-center rounded-control focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-ring"
            aria-label={t(`customTheme.presets.${name as PresetName}`)}
            aria-pressed={value === hex}
            title={t(`customTheme.presets.${name as PresetName}`)}
            onClick={() => onChange(hex)}
          >
            <span
              className={`theme-studio__swatch size-7 rounded-full border border-border ${value === hex ? 'ring-2 ring-primary-ring ring-offset-2 ring-offset-surface' : ''}`}
              style={{ backgroundColor: hex }}
            />
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function ThemeHexField({
  kind,
  value,
  onChange,
}: Pick<ThemeSwatchesProps, 'kind' | 'value' | 'onChange'>) {
  const { t } = useTranslation();
  const [input, setInput] = useState<string | null>(null);
  return (
    <label className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 text-sm font-medium text-text-muted">
      <span>{t(`customTheme.${kind}Hex`)}</span>
      <span className="flex min-h-11 items-center gap-0.5 rounded-control border border-border px-2 font-mono text-sm text-text focus-within:ring-2 focus-within:ring-primary-ring">
        <span aria-hidden="true">#</span>
        <input
          type="text"
          value={input ?? value.slice(1)}
          size={6}
          autoCapitalize="characters"
          autoCorrect="off"
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="done"
          onFocus={(event) => event.target.select()}
          onChange={(event) => {
            const next = event.target.value.trim().toUpperCase();
            setInput(next.replace(/^#/, ''));
            const color = normalizeThemeColor(next);
            if (color) onChange(color);
          }}
          onBlur={() => setInput(null)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.currentTarget.blur();
          }}
          className="w-[6ch] bg-transparent text-text outline-none"
        />
      </span>
    </label>
  );
}

function ThemeColorSpectrum({
  color,
  onChange,
}: {
  color: string;
  onChange: (color: string) => void;
}) {
  const { t } = useTranslation();
  const picker = useRef<HTMLDivElement>(null);
  const lastValues = useRef<{ saturation: string; brightness: string } | null>(null);

  useLayoutEffect(() => {
    const hue = picker.current?.querySelector('.react-colorful__hue [role="slider"]');
    const saturation = picker.current?.querySelector('.react-colorful__saturation [role="slider"]');
    if (!hue || !saturation) return;
    hue.setAttribute('aria-label', t('customTheme.hue'));
    saturation.setAttribute('aria-label', t('customTheme.saturationBrightness'));
    const syncValueText = () => {
      const current = saturation.getAttribute('aria-valuetext') ?? '';
      // 沿用 react-colorful 在 aria-valuetext 中提供的四捨五入 HSV 百分比，只翻譯描述文字。
      const [, saturationValue, brightnessValue] =
        /^Saturation (\d+)%, Brightness (\d+)%$/.exec(current) ?? [];
      if (saturationValue !== undefined && brightnessValue !== undefined) {
        lastValues.current = { saturation: saturationValue, brightness: brightnessValue };
      }
      if (!lastValues.current) return;
      const localized = t('customTheme.saturationBrightnessValue', lastValues.current);
      if (current !== localized) saturation.setAttribute('aria-valuetext', localized);
    };
    syncValueText();
    const observer = new MutationObserver(syncValueText);
    observer.observe(saturation, { attributeFilter: ['aria-valuetext'] });
    return () => observer.disconnect();
  }, [t]);

  return (
    <div ref={picker}>
      <HexColorPicker
        className="theme-studio__picker"
        role="group"
        aria-label={t('customTheme.primaryPicker')}
        color={color}
        onChange={(value) => onChange(value.toUpperCase())}
      />
    </div>
  );
}

function ThemeStudioPreview() {
  const { t } = useTranslation();
  return (
    <div
      role="img"
      aria-label={t('customTheme.preview')}
      data-testid="theme-studio-preview"
      className="overflow-hidden rounded-card border border-border bg-background p-2"
    >
      <div className="flex items-center justify-between gap-1.5 rounded-control bg-surface p-2">
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-2">
          <span className="whitespace-nowrap text-xs text-text-muted">USD → TWD</span>
          <strong className="whitespace-nowrap text-sm tabular-nums text-text">32,215</strong>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <span className="theme-studio__trend items-center gap-1 rounded-full bg-primary-bg px-2 text-xs font-semibold text-[rgb(var(--color-calc-operator-text))]">
            <TrendingUp size={13} /> +0.42%
          </span>
          <span
            data-testid="theme-preview-cta"
            className="flex items-center gap-1 rounded-control bg-gradient-to-r from-primary to-primary-hover px-2 py-1 text-xs font-bold text-white"
          >
            <Plus size={14} /> <span>{t('singleConverter.addToHistory')}</span>
          </span>
        </div>
      </div>
      <div className="theme-studio__preview-nav mt-2 items-start justify-around border-t border-border pt-1.5 text-text-muted">
        <span className="grid justify-items-center text-primary">
          <Home size={15} />
          <i className="mt-1 h-[3px] w-4 rounded-full bg-[rgb(var(--color-primary-on-surface))]" />
        </span>
        <Star size={15} />
        <Settings size={15} />
      </div>
    </div>
  );
}

interface CustomThemeEditorProps {
  id: string;
  config: ThemeConfig;
  onApply: (primary: string, background: string) => void;
  onReset: () => void;
  onCancel: () => void;
}

export function CustomThemeEditor({
  id,
  config,
  onApply,
  onReset,
  onCancel,
}: CustomThemeEditorProps) {
  const { t } = useTranslation();
  const [primary, setPrimary] = useState(config.customPrimary ?? DEFAULT_CUSTOM_PRIMARY);
  const [background, setBackground] = useState(
    config.customBackgroundTone ?? DEFAULT_CUSTOM_BACKGROUND,
  );
  const [toneAnchor, setToneAnchor] = useState(background);
  const [advanced, setAdvanced] = useState(
    () =>
      primary !== DEFAULT_CUSTOM_PRIMARY &&
      !Object.values<string>(CUSTOM_PRIMARY_PRESETS).includes(primary),
  );
  const panel = useRef<HTMLDialogElement>(null);
  const finished = useRef(false);
  const pressedBackdrop = useRef(false);
  const suggested = suggestedPrimaryColor(primary, background);
  const brightness = backgroundBrightness(background);
  const track = `linear-gradient(to right, #000, ${backgroundAtBrightness(toneAnchor, 50)}, #fff)`;

  useLayoutEffect(() => {
    const dialog = panel.current;
    dialog?.showModal();
    return () => {
      dialog?.close();
      if (!finished.current) applyTheme(config);
    };
  }, [config]);

  useLayoutEffect(() => {
    applyTheme({ style: 'custom', customPrimary: primary, customBackgroundTone: background });
  }, [primary, background]);

  const chooseBackground = (hex: string) => {
    setToneAnchor(hex);
    setBackground(hex);
  };

  const finish = (commit: () => void) => {
    finished.current = true;
    panel.current?.close();
    commit();
  };

  const cancel = () => {
    panel.current?.close();
    onCancel();
  };

  return (
    <dialog
      id={id}
      ref={panel}
      aria-labelledby={`${id}-title`}
      data-testid="custom-theme-sheet"
      className="theme-studio fixed inset-x-0 bottom-0 top-auto mx-auto mt-0 w-full max-w-xl overflow-auto overscroll-contain rounded-t-card border border-border bg-surface p-0 text-text shadow-floating backdrop:bg-black/55 md:bottom-6 md:w-[calc(100%-2rem)] md:rounded-card"
      onCancel={(event) => {
        event.preventDefault();
        cancel();
      }}
      onPointerDown={(event) => {
        pressedBackdrop.current = event.target === event.currentTarget;
      }}
      onPointerUp={(event) => {
        if (pressedBackdrop.current && event.target === event.currentTarget) cancel();
        pressedBackdrop.current = false;
      }}
    >
      <div className="theme-studio__content space-y-2.5 px-3 pb-3 sm:px-5">
        <header className="flex items-center justify-between gap-2">
          <h2 id={`${id}-title`} className="text-lg font-bold">
            {t('customTheme.studioTitle')}
          </h2>
          <button
            type="button"
            onClick={cancel}
            aria-label={t('common.close')}
            className="grid size-11 shrink-0 place-items-center rounded-control text-text-muted hover:bg-surface-sunken"
          >
            <X size={20} />
          </button>
        </header>
        <ThemeStudioPreview />

        <ThemeSwatches
          kind="primary"
          value={primary}
          presets={CUSTOM_PRIMARY_PRESETS}
          onChange={setPrimary}
        />
        <button
          type="button"
          aria-expanded={advanced}
          aria-controls={advanced ? `${id}-advanced` : undefined}
          onClick={() => setAdvanced((value) => !value)}
          className="flex min-h-11 w-full items-center justify-center gap-2 rounded-control border border-border px-2 text-sm font-semibold hover:bg-surface-sunken"
        >
          {t('customTheme.advanced')}
          <ChevronDown aria-hidden="true" size={16} className={advanced ? 'rotate-180' : ''} />
        </button>
        {advanced && (
          <div id={`${id}-advanced`} className="space-y-2">
            <ThemeColorSpectrum color={primary} onChange={setPrimary} />
            <ThemeHexField kind="primary" value={primary} onChange={setPrimary} />
          </div>
        )}
        {suggested && (
          <div className="flex items-center gap-2 rounded-control bg-surface-sunken px-2 text-xs">
            <p role="status" className="flex-1 text-text-muted">
              {t('customTheme.contrastNotice')}
            </p>
            <button
              type="button"
              className="min-h-11 shrink-0 rounded-control px-1 text-xs font-bold text-[rgb(var(--color-text))]"
              onClick={() => setPrimary(suggested)}
            >
              {t('customTheme.useSuggestedColor')}
            </button>
          </div>
        )}

        <ThemeSwatches
          kind="background"
          value={background}
          presets={CUSTOM_BACKGROUND_PRESETS}
          onChange={chooseBackground}
        />
        <label className="block text-sm font-medium text-text-muted">
          <span className="flex justify-between gap-2">
            {t('customTheme.brightness')}{' '}
            <span aria-hidden="true" className="tabular-nums">
              {brightness}%
            </span>
          </span>
          <input
            type="range"
            min={0}
            max={100}
            value={brightness}
            className="theme-studio__brightness block w-full cursor-pointer"
            style={{ '--theme-tone-track': track } as CSSProperties}
            onChange={(event) =>
              setBackground(backgroundAtBrightness(toneAnchor, event.target.valueAsNumber))
            }
          />
        </label>
        <div className="flex flex-wrap items-center gap-x-3">
          <label className="grid size-11 shrink-0 cursor-pointer place-items-center">
            <span className="sr-only">{t('customTheme.backgroundPicker')}</span>
            <input
              type="color"
              value={background}
              onChange={(event) => chooseBackground(event.target.value.toUpperCase())}
              className="size-10 cursor-pointer rounded-control border border-border bg-surface p-1"
            />
          </label>
          <ThemeHexField kind="background" value={background} onChange={chooseBackground} />
        </div>

        <footer className="flex flex-wrap justify-end gap-2 border-t border-border pt-2">
          <ThemeResetButton
            onReset={() => finish(onReset)}
            className="mr-auto min-h-11 rounded-control px-2 text-left text-xs font-semibold text-text-muted hover:bg-surface-sunken"
          />
          <button
            type="button"
            className="min-h-11 rounded-control border border-border px-3 text-sm font-semibold"
            onClick={cancel}
          >
            {t('common.cancel')}
          </button>
          <button
            type="button"
            className="flex min-h-11 items-center gap-1 rounded-control bg-primary px-3 text-sm font-semibold text-white hover:bg-primary-hover"
            onClick={() => finish(() => onApply(primary, background))}
          >
            <Check size={16} aria-hidden="true" />
            {t('customTheme.apply')}
          </button>
        </footer>
      </div>
    </dialog>
  );
}
