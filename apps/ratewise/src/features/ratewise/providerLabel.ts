import { t } from 'i18next';
import { getRateProvider } from '../../config/rateProviders';

/** 已知品牌依介面語言顯示，其他來源保留登錄名稱。 */
export function providerLabel(id: string) {
  if (id === 'bot') return t('settings.taiwanBank');
  if (id === 'moneybox') return t('fxUi.providerMoneybox');
  return getRateProvider(id)?.label ?? id;
}
