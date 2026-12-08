/** 霜邊：四角靜態冰藍霜紋（無動畫），淺色與深色主題都看得見。 */
const CORNERS = [
  { className: 'left-0 top-0', at: 'top left' },
  { className: 'right-0 top-0', at: 'top right' },
  { className: 'bottom-0 left-0', at: 'bottom left' },
  { className: 'bottom-0 right-0', at: 'bottom right' },
];

export default function FrostEdges() {
  return (
    <>
      {CORNERS.map((corner) => (
        <div
          key={corner.at}
          aria-hidden="true"
          className={`rw-season-layer rw-season-frost ${corner.className}`}
          style={{
            background: `radial-gradient(ellipse at ${corner.at}, rgb(186 214 255 / 0.75), rgb(186 214 255 / 0) 65%)`,
          }}
        />
      ))}
    </>
  );
}
