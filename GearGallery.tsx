import { useState, useEffect } from "react";
import { grades } from "./functions/career";
import "./gear.css";
const rows = [
  [0, 1, 4, 2, 3],
  [8, 6, 5, 2, 7],
];
export function GearGallery({
  player,
  slot,
  level,
}: {
  player: number;
  slot: number;
  level: number;
}) {
  const row = rows[Number(player >= 9)][slot],
    [view, set] = useState(level),
    [ready, load] = useState(false);
  useEffect(() => set(level), [level, row, player]);
  useEffect(() => {
    const img = new Image();
    img.onload = () => load(img.naturalWidth * 9 === img.naturalHeight * 8);
    img.src = "/gear72.jpg";
    return () => {
      img.onload = null;
    };
  }, []);
  function tile(n: number) {
    return (
      <span
        className="gearTile"
        style={
          ready
            ? {
                backgroundImage: "url(/gear72.jpg)",
                backgroundPosition: `${(n * 100) / 7}% ${(row * 100) / 8}%`,
              }
            : {}
        }
      >
        {!ready && (
          <span>
            {
              [
                "장갑",
                "배트",
                "신발",
                "글러브",
                "헬멧",
                "밴드",
                "야구공",
                "모자",
                "글러브",
              ][row]
            }
          </span>
        )}
        <b>+{n}</b>
      </span>
    );
  }
  return (
    <div className="gearWall">
      <div className="compareGear" key={row + "-" + level}>
        {[level, ...(level < 7 ? [level + 1] : [])].map((n) => (
          <div key={n}>
            {tile(n)}
            {level === n ? "착용" : "성공 시"} · {grades[n]}
          </div>
        ))}
      </div>
      <details>
        <summary>장비 진화 도감 · 미리보기</summary>
        <div className="gearSteps">
          {grades.map((_, n) => (
            <button
              type="button"
              key={n}
              aria-pressed={view === n}
              onClick={() => set(n)}
            >
              {tile(n)}
            </button>
          ))}
        </div>
        <div className="gearZoom">
          {tile(view)}
          {grades[view]} +{view}
        </div>
      </details>
    </div>
  );
}
