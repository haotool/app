import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeftRight, Check, ChevronDown, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { CURRENCY_DEFINITIONS } from '../constants';
import { getAllCurrenciesSorted } from '../currencyOrder';
import type { CurrencyCode } from '../types';
import { useCurrencySearch } from '../useCurrencySearch';
import { CurrencySearch } from './CurrencySearch';
import '../currency-picker.css';

interface PickerProps {
  label: string;
  value: CurrencyCode;
  opposite: CurrencyCode;
  favorites: readonly CurrencyCode[];
  onChange: (code: CurrencyCode) => void;
  onSwap: () => void;
}

export function CurrencyPicker(props: PickerProps) {
  const id = useId();
  const trigger = useRef<HTMLInputElement>(null);
  const [initialQuery, setInitialQuery] = useState<string | null>(null);
  const expanded = initialQuery !== null;
  const close = () => {
    setInitialQuery(null);
    trigger.current?.focus({ preventScroll: true });
  };
  return (
    <>
      <span className="fx-currency-trigger">
        <span aria-hidden="true">{CURRENCY_DEFINITIONS[props.value].flag}</span>
        <input
          ref={trigger}
          readOnly
          role="combobox"
          className="fx-currency"
          aria-label={props.label}
          aria-expanded={expanded}
          aria-haspopup="dialog"
          aria-controls={expanded ? id : undefined}
          value={props.value}
          onClick={() => setInitialQuery('')}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing || event.ctrlKey || event.metaKey || event.altKey)
              return;
            if (['Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(event.key)) {
              event.preventDefault();
              setInitialQuery('');
            } else if (/^[a-z]$/i.test(event.key)) {
              event.preventDefault();
              setInitialQuery(event.key);
            }
          }}
        />
        <ChevronDown size={15} aria-hidden="true" />
      </span>
      {expanded &&
        createPortal(
          <CurrencyDialog {...props} id={id} initialQuery={initialQuery} close={close} />,
          document.body,
        )}
    </>
  );
}

function CurrencyDialog({
  id,
  initialQuery,
  close,
  label,
  value,
  opposite,
  favorites,
  onChange,
  onSwap,
}: PickerProps & { id: string; initialQuery: string; close: () => void }) {
  const { t } = useTranslation();
  const panel = useRef<HTMLDialogElement>(null);
  const results = useRef<HTMLDivElement>(null);
  const { query, setQuery, matches, filtering } = useCurrencySearch(initialQuery);
  const visible = getAllCurrenciesSorted(favorites).filter(matches);
  const quick = visible.filter((code) => code === 'TWD' || favorites.includes(code));
  const rest = visible.filter((code) => !quick.includes(code));

  useLayoutEffect(() => {
    const dialog = panel.current;
    if (!dialog) return;
    if (dialog.showModal) dialog.showModal();
    else dialog.open = true;
    // 手機先展示完整清單，只有主動搜尋才叫出鍵盤。
    if (initialQuery || window.matchMedia?.('(pointer: fine)').matches) {
      dialog.querySelector('input')?.focus({ preventScroll: true });
    }
    const viewport = window.visualViewport;
    const resize = () => {
      if (!viewport) return;
      dialog.style.setProperty('--picker-height', `${viewport.height}px`);
      const keyboard = Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop);
      dialog.style.setProperty('--picker-bottom', `${keyboard}px`);
    };
    resize();
    viewport?.addEventListener('resize', resize);
    viewport?.addEventListener('scroll', resize);
    return () => {
      viewport?.removeEventListener('resize', resize);
      viewport?.removeEventListener('scroll', resize);
      dialog.close?.();
    };
  }, [initialQuery]);

  const dismiss = () => {
    panel.current?.close?.();
    close();
  };
  const choose = (code: CurrencyCode) => {
    if (code !== value) {
      if (code === opposite) onSwap();
      else onChange(code);
    }
    dismiss();
  };

  const navigate = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (event.nativeEvent.isComposing || event.ctrlKey || event.altKey || event.metaKey) return;
    const search = event.target instanceof HTMLInputElement;
    if (event.key === 'Enter' && search && filtering && visible.length === 1 && visible[0]) {
      event.preventDefault();
      choose(visible[0]);
      return;
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    const rows = Array.from(results.current?.querySelectorAll('button') ?? []);
    const index = rows.findIndex((row) => row === event.target);
    if (index === 0 && event.key === 'ArrowUp') panel.current?.querySelector('input')?.focus();
    else if (event.key === 'ArrowDown') rows[index + 1]?.focus();
    else rows.at(index < 0 ? -1 : index - 1)?.focus();
  };
  const group = (codes: CurrencyCode[], title: string) =>
    codes.length > 0 && (
      <section>
        <h3 aria-live={filtering ? 'polite' : undefined}>{title}</h3>
        {codes.map((code) => (
          <button
            key={code}
            type="button"
            data-currency={code}
            aria-pressed={value === code}
            onClick={() => choose(code)}
          >
            <span aria-hidden="true" className="fx-flag-chip">
              {CURRENCY_DEFINITIONS[code].flag}
            </span>
            <strong>{code}</strong>
            <span>{t(`currencies.${code}`)}</span>
            {code === value ? (
              <Check size={19} aria-hidden="true" />
            ) : code === opposite ? (
              <span className="fx-picker-swap">
                <ArrowLeftRight size={14} aria-hidden="true" />
                <span>{t('fxUi.swapShort')}</span>
              </span>
            ) : null}
          </button>
        ))}
      </section>
    );
  return (
    <dialog
      id={id}
      ref={panel}
      aria-labelledby={id + '-title'}
      aria-modal="true"
      className="fx-picker"
      onKeyDown={navigate}
      onCancel={(event) => {
        event.preventDefault();
        dismiss();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) dismiss();
      }}
    >
      <div className="fx-picker-body">
        <div className="fx-picker-title">
          <h2 id={id + '-title'}>{label}</h2>
          <button type="button" onClick={dismiss} aria-label={t('common.close')}>
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <CurrencySearch
          query={query}
          onChange={(next) => {
            if (results.current) results.current.scrollTop = 0;
            setQuery(next);
          }}
        />
        <div className="fx-picker-results" ref={results}>
          {filtering ? (
            group(visible, t('fxUi.matchCount', { count: visible.length }))
          ) : (
            <>
              {group(quick, t('currencyList.favoriteCurrencies'))}
              {group(rest, t('favorites.otherCurrencies'))}
            </>
          )}
          {!visible.length && (
            <p role="status" className="fx-no-match">
              {t('fxUi.noMatch')}
            </p>
          )}
        </div>
      </div>
    </dialog>
  );
}
