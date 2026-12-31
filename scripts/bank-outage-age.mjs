/** 只有已驗證的臺銀成功檢查才可重設故障計時。格式錯誤一律讓守門失敗。 */
import { readFileSync } from 'node:fs';
import { isValidHeartbeat } from '../apps/shared/fx/health.mjs';

const status = JSON.parse(readFileSync(process.argv[2], 'utf8'));
if (!isValidHeartbeat(status)) throw new Error('Invalid fx-status heartbeat');
const banks = status.providers.filter((provider) => provider.providerId === 'bot');
if (banks.length !== 1) throw new Error('Expected one bank heartbeat');
const last = Date.parse(banks[0]?.lastSuccessfulCheckAt);
const age = Date.now() - last;
if (
  process.argv[3] !== '--observed' &&
  (!Number.isFinite(age) || age < 0 || !(last <= Date.parse(banks[0].lastAttemptAt)))
)
  throw new Error('Invalid or missing Taiwan Bank success time');
if (process.argv[3] === '--observed') console.log(banks[0].lastObservedPublishedAt ?? '');
else console.log(Math.floor(age / 3600000));
