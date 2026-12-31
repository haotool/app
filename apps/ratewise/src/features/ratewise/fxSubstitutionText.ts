import i18n, { t } from 'i18next';
import { getRateProvider } from '../../config/rateProviders';
import { providerLabel } from './providerLabel';
import type { FxContextSubstitution } from './fxEffectiveContext';

const MAX_LISTED_CURRENCIES = 3;

export function formatFxSubstitution(
  substitution: FxContextSubstitution,
  currencies: readonly string[] = [substitution.toCurrency],
): string {
  const locale = i18n.resolvedLanguage ?? 'zh-TW';
  const cjk = /^(zh|ja)/.test(locale);
  const separator = cjk ? '、' : ', ';
  const list = currencies.slice(0, MAX_LISTED_CURRENCIES).join(separator);
  const subject =
    currencies.length > MAX_LISTED_CURRENCIES
      ? t('fxUi.currencyRange', { list, count: currencies.length })
      : list;
  if (substitution.kind === 'deliveryMethod') {
    const method = (name: string) =>
      t(name === 'account' ? 'singleConverter.spotRate' : 'fxUi.cashQuote');
    return t('fxUi.deliverySubstitution', {
      subject,
      from: method(substitution.from),
      to: method(substitution.to),
    });
  }
  const providers = [...new Set(substitution.providerIds)].map(providerLabel).join(separator);
  const region = substitution.country
    ? new Intl.DisplayNames([locale], { type: 'region' }).of(substitution.country)
    : undefined;
  const branchId = substitution.branchId;
  const branchLabel =
    substitution.branchLabel ??
    (branchId
      ? substitution.providerIds
          ?.map((id) => getRateProvider(id)?.branchLabels?.[branchId])
          .find(Boolean)
      : undefined);
  const branch = branchLabel ?? branchId;
  const suffix = branch ? (cjk ? `（${branch}）` : ` (${branch})`) : '';
  return t('fxUi.locationSubstitution', {
    subject,
    providers,
    place: (region ?? t('fxUi.fallbackLocation')) + suffix,
  });
}

/**
 * 多幣別頁每個幣別各產生一筆相同原因的替換；依原因合併成一句，並列出受影響幣別。
 * 原因相同＝種類與交付方式皆相同。地點替換不提示（見迴圈內說明）。
 */
export function summarizeFxSubstitutions(
  substitutions: readonly FxContextSubstitution[],
): string[] {
  const groups = new Map<string, { sample: FxContextSubstitution; currencies: string[] }>();
  for (const substitution of substitutions) {
    // 地點由所選來源決定（選來源時已自動採用其地點），不再另外提示，維持簡潔。
    if (substitution.kind === 'location') continue;
    const key = [
      substitution.kind,
      substitution.from,
      substitution.to,
      substitution.country ?? '',
      substitution.branchId ?? '',
      [...new Set(substitution.providerIds)].sort().join(','),
    ].join('|');
    const group = groups.get(key);
    if (!group) groups.set(key, { sample: substitution, currencies: [substitution.toCurrency] });
    else if (!group.currencies.includes(substitution.toCurrency))
      group.currencies.push(substitution.toCurrency);
  }
  return [...groups.values()].map(({ sample, currencies }) =>
    formatFxSubstitution(sample, currencies),
  );
}
