const base = '/cloudwatch/';
export const SITE_CONFIG = {
  url: new URL(base, 'https://app.haotool.org').href,
  name: '雲海守衛 Cloudwatch',
  shortName: '雲海守衛',
  title: '雲海守衛 Cloudwatch｜免費 3D 離線塔防遊戲 · HaoTool',
  description:
    '和狐狸飛行員一起守護雲海燈塔！在三大空域挑戰 360 個程序生成關卡與無盡模式，搭配疾風弩、烈焰砲和冰晶塔，呼叫赤翼空襲。支援手機橫式遊玩、加入主畫面與離線續戰。',
};
export const SEO_PATHS = ['/'];
export const SEO_FILES = ['/sitemap.xml', '/robots.txt', '/llms.txt'];
export const IMAGE_RESOURCES = [
  '/og-image.jpg',
  '/fox-180.png',
  '/fox-192.png',
  '/fox-512.png',
  '/boss.webp',
  '/sky.webp',
  '/gear.webp',
  '/region0.webp',
  '/region1.webp',
  '/region2.webp',
];
export const APP_CONFIG = {
  name: 'cloudwatch',
  displayName: SITE_CONFIG.name,
  basePath: { development: '/', ci: base, production: base },
  seoPaths: SEO_PATHS,
  siteUrl: SITE_CONFIG.url,
  build: { ssg: false, pwa: true },
  resources: { seoFiles: SEO_FILES, images: IMAGE_RESOURCES },
};
