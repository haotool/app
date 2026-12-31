/**
 * FavoritesList Component
 *
 * 顯示使用者收藏的貨幣匯率，使用 SSOT design token
 */
import { ChevronRight, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CURRENCY_DEFINITIONS } from '../constants';
import type { CurrencyCode } from '../types';
import { formatExchangeRate } from '../../../utils/currencyFormatter';

interface FavoritesListProps {
  active: CurrencyCode;
  onChoose: (code: CurrencyCode) => void;
  favorites: CurrencyCode[];
  exchangeRates: Record<CurrencyCode, number | null>;
}

export const FavoritesList = ({
  favorites,
  exchangeRates,
  active,
  onChoose,
}: FavoritesListProps) => {
  const { t } = useTranslation();

  return (
    <div className="fx-shortcuts bg-surface rounded-3xl p-5 border border-border/60">
      <div className="flex items-center gap-2">
        <Star className="text-favorite" size={17} fill="currentColor" aria-hidden="true" />
        <h2 className="text-xl font-bold text-text">{t('currencyList.favoriteCurrencies')}</h2>
        <Link className="fx-manage" to="/favorites/" aria-label={t('fxUi.manage')}>
          {t('fxUi.manage')} <ChevronRight size={14} aria-hidden="true" />
        </Link>
      </div>
      <p className="fx-unit-note">{t('fxUi.watchBasis')}</p>
      <div>
        {favorites.map((code) => (
          <button
            key={code}
            type="button"
            className="fx-choose"
            onClick={() => onChoose(code)}
            title={t('fxUi.convertTo', { code })}
            aria-pressed={active === code}
          >
            <span className="fx-flag-chip" aria-hidden="true">
              {CURRENCY_DEFINITIONS[code].flag}
            </span>
            <span className="font-semibold">{code}</span>
            <span className="fx-watch-name">{t(`currencies.${code}`)}</span>
            <span className="font-semibold tabular-nums">
              {exchangeRates[code] == null ? '—' : formatExchangeRate(exchangeRates[code])}
            </span>
            <ChevronRight size={15} aria-hidden="true" />
          </button>
        ))}
      </div>
    </div>
  );
};
