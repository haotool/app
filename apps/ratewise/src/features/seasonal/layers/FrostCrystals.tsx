import crystalA from '../assets/crystal-1.webp';
import crystalB from '../assets/crystal-3.webp';

/**
 * 冰晶角飾：右上角一枚大冰晶、右側再一枚小冰晶，半露於畫面外並極慢旋轉，取代霧化霜邊。
 * 只放右側：左上是品牌 logo 與返回鍵。
 */
const CORNERS = [
  { src: crystalA, className: '-right-10 -top-10 h-28 w-28', duration: '90s' },
  { src: crystalB, className: '-right-7 top-[34vh] h-16 w-16', duration: '120s' },
];

export default function FrostCrystals() {
  return (
    <>
      {CORNERS.map((corner) => (
        <img
          key={corner.className}
          src={corner.src}
          alt=""
          aria-hidden="true"
          decoding="async"
          className={`rw-season-layer rw-season-crystal ${corner.className}`}
          style={{ ['--rw-spin-duration' as string]: corner.duration }}
        />
      ))}
    </>
  );
}
