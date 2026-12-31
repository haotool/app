import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { CurrencyCode } from './types';
import { CURRENCY_DEFINITIONS } from './constants';

const aliases: Partial<Record<CurrencyCode, string[]>> = {
  TWD: ['台幣', '臺幣', '新臺幣', 'NTD'],
  USD: ['美金', '美圓'],
  JPY: ['日幣', '日元'],
  KRW: ['韓幣', '韓圓'],
  CNY: ['RMB'],
  HKD: ['港元'],
  VND: ['越南幣'],
};

export function useCurrencySearch(initialQuery = '') {
  const [query, setQuery] = useState(initialQuery);
  const { t } = useTranslation();
  const key = query.normalize('NFKC').trim().toLowerCase();
  const matches = (code: CurrencyCode) =>
    !key ||
    [code, CURRENCY_DEFINITIONS[code].name, t(`currencies.${code}`), ...(aliases[code] ?? [])].some(
      (value) => value.normalize('NFKC').toLowerCase().includes(key),
    );
  return { query, setQuery, matches, filtering: key.length > 0 };
}
