import { useId, useState, type CSSProperties, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import {
  CUSTOM_BACKGROUND_PRESETS,
  CUSTOM_PRIMARY_PRESETS,
  deriveCustomTheme,
  normalizeThemeColor,
} from '../config/custom-theme';

type PresetName = keyof typeof CUSTOM_PRIMARY_PRESETS | keyof typeof CUSTOM_BACKGROUND_PRESETS;

interface ThemeColorFieldProps {
  kind: 'primary' | 'background';
  value: string;
  presets: Partial<Record<PresetName, string>>;
  onChange: (value: string) => void;
}

function ThemeColorField({ kind, value, presets, onChange }: ThemeColorFieldProps) {
  const { t } = useTranslation();
  const id = useId();
  const [input, setInput] = useState(value);
  const valid = normalizeThemeColor(input) !== undefined;
  const choose = (hex: string) => {
    setInput(hex);
    onChange(hex);
  };

  return (
    <fieldset className="min-w-0 space-y-1">
      <legend className="text-sm font-semibold">{t(`customTheme.${kind}`)}</legend>
      <div className={`grid ${kind === 'primary' ? 'grid-cols-8' : 'grid-cols-6'} gap-1`}>
        {Object.entries(presets).map(([name, hex]) => (
          <button
            key={hex}
            type="button"
            className="grid min-h-11 place-items-center rounded-control focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary-ring"
            aria-label={t(`customTheme.presets.${name as PresetName}`)}
            aria-pressed={value === hex}
            onClick={() => choose(hex)}
          >
            <span
              className={`h-6 w-6 rounded-full border border-border ${value === hex ? 'ring-2 ring-primary-ring ring-offset-2 ring-offset-surface' : ''}`}
              style={{ backgroundColor: hex }}
            />
          </button>
        ))}
      </div>
      <div className="flex items-center gap-2">
        <input
          type="color"
          aria-label={t(`customTheme.${kind}Picker`)}
          value={value}
          onChange={(event) => choose(event.target.value.toUpperCase())}
          className="size-11 shrink-0 cursor-pointer rounded-control border border-border bg-surface p-1"
        />
        <label htmlFor={id} className="sr-only">
          {t(`customTheme.${kind}Hex`)}
        </label>
        <input
          id={id}
          type="text"
          value={input}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          required
          pattern="#?[0-9A-Fa-f]{6}"
          maxLength={7}
          aria-invalid={!valid}
          aria-describedby={valid ? undefined : `${id}-error`}
          onChange={(event) => {
            const nextInput = event.target.value;
            setInput(nextInput);
            const next = normalizeThemeColor(nextInput);
            if (next) onChange(next);
          }}
          className="min-h-11 w-24 rounded-control border border-border bg-surface px-2 font-mono text-sm uppercase text-text"
        />
        {!valid && (
          <span id={`${id}-error`} role="status" className="text-xs text-text-muted">
            {t('customTheme.invalidHex')}
          </span>
        )}
      </div>
    </fieldset>
  );
}

interface CustomThemeEditorProps {
  id: string;
  primary: string;
  background: string;
  onApply: (primary: string, background: string) => void;
  onCancel: () => void;
}

export function CustomThemeEditor({
  id,
  primary: savedPrimary,
  background: savedBackground,
  onApply,
  onCancel,
}: CustomThemeEditorProps) {
  const { t } = useTranslation();
  const [primary, setPrimary] = useState(savedPrimary);
  const [background, setBackground] = useState(savedBackground);
  const preview = deriveCustomTheme(primary, background);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onApply(primary, background);
  };

  return (
    <form
      id={id}
      aria-label={t('styles.custom')}
      style={preview.colors as CSSProperties}
      className="mt-3 space-y-3 rounded-card border border-border bg-surface p-3 text-text"
      onSubmit={handleSubmit}
    >
      <div
        data-style={preview.baseStyle}
        data-custom-theme=""
        className="flex items-center justify-between gap-3 rounded-control border border-border bg-background px-3 py-2 text-text"
      >
        <span className="text-sm font-medium">{t('customTheme.preview')}</span>
        <span className="text-sm font-semibold text-primary">TWD 1,234</span>
        <span className="rounded-control bg-primary px-3 py-1 font-bold text-white">=</span>
      </div>
      <ThemeColorField
        kind="primary"
        value={primary}
        presets={CUSTOM_PRIMARY_PRESETS}
        onChange={setPrimary}
      />
      <ThemeColorField
        kind="background"
        value={background}
        presets={CUSTOM_BACKGROUND_PRESETS}
        onChange={setBackground}
      />
      <div className="flex justify-end gap-2">
        <button
          type="button"
          className="min-h-11 rounded-control border border-border px-4 text-sm font-semibold"
          onClick={onCancel}
        >
          {t('common.cancel')}
        </button>
        <button
          type="submit"
          className="min-h-11 rounded-control bg-[rgb(var(--rw-theme-button))] px-4 text-sm font-semibold text-white hover:bg-[rgb(var(--rw-theme-hover))]"
        >
          {t('customTheme.apply')}
        </button>
      </div>
    </form>
  );
}
