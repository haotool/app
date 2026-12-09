export const FX_V3_CANONICAL_BASE_URL: string;
export const FX_V3_RAW_BASE_URL: string;
export const FX_V2_DEPRECATION_ANNOUNCED_AT: string;
export function fxV2SunsetAt(activatedAt: string | null): string | null;
export const FX_V2_SUNSET_AT: string;
export const FX_V2_SUNSET_DATE: string;
export const BRAND_SHORT_NAME: string;
export const BRAND_SUBTITLE: string;
export const FX_PUBLISHER: Readonly<{
  name: string;
  url: string;
  termsUrl: string;
  requiredText: string;
}>;
export type FxV3DiscoveryLinkName =
  | 'summary'
  | 'convert'
  | 'rates'
  | 'latest'
  | 'status'
  | 'current'
  | 'contract'
  | 'openapi'
  | 'docs';
export const FX_V3_DISCOVERY_LINKS: Readonly<
  Record<FxV3DiscoveryLinkName, { href: string; purpose: string }>
>;
