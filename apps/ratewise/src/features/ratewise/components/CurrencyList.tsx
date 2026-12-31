import { Star } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { CURRENCY_DEFINITIONS } from '../constants';
import type { CurrencyCode } from '../types';
import { formatExchangeRate } from '../../../utils/currencyFormatter';
import { CurrencySearch } from './CurrencySearch';
import { useCurrencySearch } from '../useCurrencySearch';

const codes = Object.keys(CURRENCY_DEFINITIONS) as CurrencyCode[];

interface CurrencyListProps {
  active: CurrencyCode;
  favorites: CurrencyCode[];
  exchangeRates: Record<CurrencyCode, number | null>;
  onChoose: (code: CurrencyCode) => void;
  onToggleFavorite: (code: CurrencyCode) => void;
}

/** 點幣別帶入目標，只有星號能修改收藏。 */
export function CurrencyList({
  active,
  favorites,
  exchangeRates,
  onChoose,
  onToggleFavorite,
}: CurrencyListProps) {
  const { t } = useTranslation();
  const { query, setQuery, matches } = useCurrencySearch();
  const results = codes.filter(matches);
  return (
    <div className="fx-board bg-surface">
      <h2 className="font-bold">{t('currencyList.allCurrencies')}</h2>
      <p className="fx-unit-note">{t('fxUi.watchBasis')}</p>
      <CurrencySearch query={query} onChange={setQuery} />
      <div
        className="max-h-96 overflow-y-auto"
        tabIndex={0}
        role="region"
        aria-label={t('currencyList.currencyListLabel')}
        data-testid="currency-list"
      >
        {results.map((code) => {
          const favorite = favorites.includes(code);
          return (
            <div key={code} className="fx-board-row">
              <button
                type="button"
                title={t('fxUi.convertTo', { code })}
                aria-pressed={active === code}
                className="fx-board-pair hover:bg-primary/5"
                onClick={() => onChoose(code)}
              >
                <span className="fx-flag-chip" aria-hidden="true">
                  {CURRENCY_DEFINITIONS[code].flag}
                </span>
                <strong>{code}</strong>
                <span className="fx-watch-name">{t(`currencies.${code}`)}</span>
                <span className="tabular-nums">
                  {exchangeRates[code] == null ? '—' : formatExchangeRate(exchangeRates[code])}
                </span>
              </button>
              {code === 'TWD' ? (
                <span className="fx-board-star">
                  <span className="sr-only">{t('favorites.baseCurrency')}</span>
                  <Star
                    aria-hidden="true"
                    size={17}
                    className="text-favorite"
                    fill="currentColor"
                  />
                </span>
              ) : (
                <button
                  type="button"
                  className="fx-board-star"
                  aria-label={`${t(favorite ? 'favorites.removeFavorite' : 'favorites.addFavorite')} ${code}`}
                  aria-pressed={favorite}
                  onClick={() => onToggleFavorite(code)}
                >
                  <Star
                    aria-hidden="true"
                    size={17}
                    className={favorite ? 'text-favorite' : 'text-text-muted'}
                    fill={favorite ? 'currentColor' : 'none'}
                  />
                </button>
              )}
            </div>
          );
        })}
        {!results.length && (
          <p role="status" className="fx-no-match">
            {t('fxUi.noMatch')}
          </p>
        )}
      </div>
    </div>
  );
}
