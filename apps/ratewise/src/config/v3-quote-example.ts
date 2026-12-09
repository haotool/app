import { RATES_API } from './api-endpoints.ts';

/**
 * v3 取價共同範本 SSOT：開放資料頁與 llms-full.txt 共用。
 *
 * 情境固定為「新台幣買日圓現鈔（臺銀臨櫃）」：明確篩選方向、交付方式、通路與可用狀態，
 * 查無或多筆符合時直接報錯，不默默取第一筆。
 */
export const V3_QUOTE_EXAMPLE_JS = `const currentUrl = "${RATES_API.v3Current}";
const current = await fetch(currentUrl).then((res) => res.json());
const base = new URL("./", currentUrl).toString();

async function verifiedJson(ref) {
  const text = await fetch(new URL(ref.path, base)).then((res) => res.text());
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  const hash = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
  if (hash !== ref.sha256) throw new Error("SHA-256 mismatch");
  return JSON.parse(text);
}

const manifest = await verifiedJson(current.manifest);
const provider = manifest.providers.find(({ providerId }) => providerId === "bot");
if (!provider) throw new Error("Taiwan Bank snapshot unavailable");
const snapshot = await verifiedJson(provider.snapshot);

// 新台幣買日圓現鈔：TWD → JPY、現金、臨櫃、可用；必須恰好一筆。
const matches = snapshot.quotes.filter(
  (q) =>
    q.fromCurrency === "TWD" &&
    q.toCurrency === "JPY" &&
    q.status === "available" &&
    q.sourceQuote.deliveryMethod === "cash" &&
    q.sourceQuote.channel === "branch",
);
if (matches.length !== 1) throw new Error(\`Expected 1 quote, got \${matches.length}\`);
const [quote] = matches;

const twd = 10000;
console.log({
  receivedJpy: twd * Number(quote.rate), // received = sent × rate
  rate: quote.rate, // 每 1 TWD 可得的 JPY
  sourcePublishedAt: quote.sourceQuote.sourcePublishedAt,
  feeStatus: quote.sourceQuote.feeStatus ?? "unknown", // unknown：是否含手續費未確認，不是實付金額
});`;

export const V3_QUOTE_EXAMPLE_PY = `import hashlib
import json
import requests

current_url = "${RATES_API.v3Current}"
current = requests.get(current_url).json()
base = current_url.rsplit("/", 1)[0] + "/"

def verified_json(ref):
    text = requests.get(base + ref["path"]).text
    if hashlib.sha256(text.encode()).hexdigest() != ref["sha256"]:
        raise ValueError("SHA-256 mismatch")
    return json.loads(text)

manifest = verified_json(current["manifest"])
provider = next(p for p in manifest["providers"] if p["providerId"] == "bot")
snapshot = verified_json(provider["snapshot"])

# 新台幣買日圓現鈔：TWD → JPY、現金、臨櫃、可用；必須恰好一筆。
matches = [
    q for q in snapshot["quotes"]
    if q["fromCurrency"] == "TWD" and q["toCurrency"] == "JPY"
    and q["status"] == "available"
    and q["sourceQuote"]["deliveryMethod"] == "cash"
    and q["sourceQuote"]["channel"] == "branch"
]
if len(matches) != 1:
    raise ValueError(f"Expected 1 quote, got {len(matches)}")
quote = matches[0]

twd = 10000
print(twd * float(quote["rate"]), quote["rate"], quote["sourceQuote"]["sourcePublishedAt"])`;
