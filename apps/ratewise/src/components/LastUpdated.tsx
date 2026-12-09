import { getContentLastmod } from '../config/seo-metadata';

/** 頁面「最後更新」日期：與 sitemap lastmod、JSON-LD dateModified 同源。 */
export function LastUpdated({ path, itemProp }: { path: string; itemProp?: string }) {
  const date = getContentLastmod(path);
  const label = new Date(`${date}T00:00:00+08:00`).toLocaleDateString('zh-TW', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'Asia/Taipei',
  });
  return (
    <time dateTime={date} itemProp={itemProp}>
      {label}
    </time>
  );
}
