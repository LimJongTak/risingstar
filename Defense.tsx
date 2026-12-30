import { useState, useId } from "react";
import { lineup, slotPositions, type Save } from "./functions/game";
const spots = [
  [50, 88],
  [84, 59],
  [65, 40],
  [16, 59],
  [35, 40],
  [15, 22],
  [50, 12],
  [85, 22],
  [50, 62],
];
export function Defense({ s }: { s: Save }) {
  const { order, rotation } = lineup(s),
    round = s.league?.round ?? 0,
    sp = 9 + rotation[round % 5],
    slots = [0, 1, 2, 3, 4, 5, 6, 7, sp],
    pattern = useId();
  const [pick, set] = useState(8),
    idx = pick === 8 ? sp : pick === 9 ? 8 : pick,
    p = s.players[idx];
  return (
    <div className="def55">
      <div className="fieldTitle">
        <strong>수비 라인업</strong>
        <small>
          {round < 144
            ? `정규 ${round + 1}차전 · 선발 예고`
            : "정규시즌 종료 · 기본 로테이션"}
        </small>
      </div>
      <div className="grass55">
        <svg
          aria-hidden="true"
          viewBox="0 0 400 370"
          preserveAspectRatio="none"
        >
          <defs>
            <pattern
              id={pattern}
              patternUnits="userSpaceOnUse"
              width="52"
              height="52"
              patternTransform="rotate(32)"
            >
              <rect width="52" height="52" fill="#11634e" />
              <rect width="24" height="52" fill="#17765b" />
            </pattern>
          </defs>
          <path
            d="M200 337 L-14 118 Q200 -99 414 118Z"
            fill={`url(#${pattern})`}
            stroke="#dabe83"
            strokeWidth="6"
          />
          <path d="M200 333 L60 197 Q200 33 340 197Z" fill="#ba7445" />
          <path d="M200 314 108 222 200 130 292 222Z" fill="#277258" />
          <circle cx="200" cy="222" r="23" fill="#d69a68" />
          <path
            d="M-6 127 200 333 406 127 M89 222 200 111 311 222"
            fill="none"
            stroke="#fff9"
            strokeWidth="2"
          />
          {[
            [200, 333],
            [89, 222],
            [200, 111],
            [311, 222],
          ].map(([x, y]) => (
            <rect
              key={x + "-" + y}
              x={x - 6}
              y={y - 6}
              width="12"
              height="12"
              fill="white"
              transform={`rotate(45 ${x} ${y})`}
            />
          ))}
        </svg>
        {slots.map((id, k) => {
          const a = s.players[id];
          return (
            <button
              key={k}
              aria-pressed={pick === k}
              onClick={() => set(k)}
              style={{ left: spots[k][0] + "%", top: spots[k][1] + "%" }}
            >
              <small>
                {slotPositions[id]} · {a.ovr}
              </small>
              <b>{a.name}</b>
            </button>
          );
        })}
      </div>
      <button aria-pressed={pick === 9} onClick={() => set(9)}>
        지명타자 · {s.players[8].name}
      </button>
      <div className="scout55" aria-live="polite">
        <strong>
          {p.name} ·{" "}
          {idx >= 9
            ? "선발투수"
            : `${order.indexOf(idx) + 1}번 ${slotPositions[idx]}`}
        </strong>
        <span>
          OVR {p.ovr}　체력 {p.energy ?? 100}{" "}
          {p.hurt ? `경상 ${p.hurt}경기` : ""}
        </span>
      </div>
    </div>
  );
}
