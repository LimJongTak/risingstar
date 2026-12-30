import { useId } from "react";
const kits = [
  ["Tigers", "#bd132d", "#152037", "#ff3941"],
  ["Twins", "#101522", "#c10042", "#171921"],
  ["Lions", "#0856ad", "#0462cd", "#86c6fd"],
  ["Eagles", "#131a26", "#f96b10", "#ff7410"],
  ["Giants", "#0b2046", "#df1838", "#132349"],
  ["Bears", "#11152b", "#11152b", "#d82535"],
  ["Landers", "#c41233", "#c41233", "#ebb85f"],
  ["Wiz", "#14151a", "#191a21", "#e51c2e"],
  ["Dinos", "#112843", "#143e66", "#bf9852"],
  ["Heroes", "#731433", "#7e1738", "#b88963"],
];
export function PlayerArt({
  team,
  name,
  slot,
  away = false,
  pid,
}: {
  team: number;
  name: string;
  slot: number;
  away?: boolean;
  pid?: string;
}) {
  const uid = useId().replace(/:/g, "_"),
    [word, cap, ink, trim] = kits[team] || kits[0],
    seed = Array.from(pid || name).reduce(
      (a, c) => (a * 31 + c.charCodeAt(0)) >>> 0,
      7,
    ),
    pose =
      slot === 0
        ? "catcher"
        : slot < 0 || slot === 8
          ? "batter"
          : slot < 5
            ? "infield"
            : slot < 8
              ? "outfield"
              : slot < 14
                ? "starter"
                : slot < 16
                  ? "relief"
                  : "closer",
    skin = ["#ffc695", "#ebb184", "#d99669"][seed % 3];
  return (
    <svg
      className="playerArt"
      data-pose={pose}
      data-kit={away ? "away" : "home"}
      viewBox="0 0 200 180"
      aria-hidden="true"
    >
      <defs>
        <pattern
          id={uid + "p"}
          width="8"
          height="8"
          patternUnits="userSpaceOnUse"
        >
          <rect width="8" height="8" fill="white" />
          <path d="M1 0V8" stroke={cap} strokeWidth="1" />
        </pattern>
        <linearGradient id={uid + "g"} x2=".85" y2="1">
          <stop stopColor="#fff" />
          <stop offset=".56" stopColor="#f6fbff" />
          <stop offset="1" stopColor="#92a6be" />
        </linearGradient>
      </defs>
      <circle cx="100" cy="98" r="80" fill={cap} />
      <path
        d="M10 110L182 26 18 122 M20 140L194 55 24 155"
        fill={trim}
        opacity=".8"
      />
      {pose === "batter" && (
        <path
          d="M41 130L20 16Q21 6 35 10L48 130Z"
          fill="#efbf79"
          stroke="#5f341b"
          strokeWidth="3"
        />
      )}
      <path
        d="M21 180L28 133Q32 121 78 105H122Q169 119 172 133L179 180Z"
        id={uid + "shirt"}
        fill={away ? cap : `url(#${uid}${team === 1 ? "p" : "g"})`}
        stroke="#172138"
        strokeWidth="3"
      />

      <clipPath id={uid + "cut"}>
        <use href={"#" + uid + "shirt"} />
      </clipPath>
      <g clipPath={`url(#${uid}cut)`}>
        <path
          d="M18 126L62 138L54 180H21ZM182 126L138 138L146 180H179Z"
          fill={trim}
          opacity={team === 3 || team === 7 ? 0.42 : 0.1}
        />
        <path
          d="M69 110Q49 125 54 181M131 110Q151 125 146 181M76 110L100 132L124 110"
          fill="none"
          stroke={away ? "white" : cap}
          strokeWidth="2"
        />
        <path
          d="M49 141L79 170L52 156L66 180H42ZM150 136L118 178L149 153L136 180H157Z"
          fill="#00122b"
          opacity=".17"
        />
        {[139, 153, 170].map((y) => (
          <circle key={y} cx="100" cy={y} r="2" stroke="#607087" fill="#eee" />
        ))}
      </g>
      <path d="M26 152L54 159M146 159L174 152" stroke={ink} strokeWidth="10" />
      <path d="M26 152L54 159M146 159L174 152" stroke={trim} strokeWidth="3" />
      <path
        d="M73 107L100 134 127 107 M100 134V180"
        stroke={ink}
        strokeWidth="3"
        fill="none"
      />
      <path d="M79 89V109L100 129 121 109V89" fill="#a45942" />
      <text
        x="100"
        y="161"
        textAnchor="middle"
        fontSize="29"
        fontFamily="Georgia,serif"
        fontStyle="italic"
        fontWeight="900"
        stroke={away ? "#101729" : "white"}
        strokeWidth="3"
        paintOrder="stroke"
        fill={away ? "white" : ink}
      >
        {word}
      </text>
      <g transform={`rotate(${(seed % 9) - 4} 100 70)`}>
        <path
          d="M66 70Q50 55 61 84L73 90H127L139 84Q150 55 134 70"
          fill={skin}
        />
        <path
          d={`M65 49H135L${130 + (seed % 5)} 91Q99 134 ${70 - (seed % 5)} 91Z`}
          fill={skin}
          stroke="#482e2c"
          strokeWidth="2"
        />
        <path
          d="M68 58Q95 68 132 60L131 68Q98 62 70 69Z"
          fill="#6e3326"
          opacity=".21"
        />
        <path
          d={`M74 84L${80 + (seed % 6)} 88M126 84L${120 - (seed % 6)} 88`}
          stroke="#a35542"
          opacity=".45"
          strokeWidth="3"
        />
        <path d="M65 47L71 85 76 60 131 57 134 77 137 47Z" fill="#211b24" />
        <path d="M72 66L93 69M107 69L128 66" stroke="#362129" strokeWidth="4" />
        <path d="M76 75L92 76M108 76L124 75" stroke="#fff" strokeWidth="4" />
        <circle cx="85" cy="75" r="3" />
        <circle cx="115" cy="75" r="3" />
        <path
          d={`M100 76L96 88 104 88M90 96Q100 ${96 + (seed % 6)} 110 96`}
          fill="none"
          stroke="#914438"
          strokeWidth="2"
        />
        <path
          d="M61 55Q60 14 100 14T139 55Z"
          fill={cap}
          stroke="#101322"
          strokeWidth="2"
        />
        <path
          d="M100 15Q79 19 81 50M100 15Q121 19 119 50"
          fill="none"
          stroke="white"
          opacity=".26"
          strokeDasharray="2 2"
        />
        <circle cx="100" cy="14" r="3" fill={trim} />
        <path
          d="M60 52Q106 40 151 55L142 61Q99 52 60 58Z"
          fill={team === 3 ? trim : cap}
          stroke="#14172b"
          strokeWidth="2"
        />
        <text
          x="100"
          y="44"
          fill="white"
          fontSize="24"
          textAnchor="middle"
          fontWeight="900"
          fontStyle="italic"
        >
          {word[0]}
        </text>
      </g>
      {slot === 0 && (
        <path
          d="M62 61H138L129 103 100 118 71 103Z M66 82H134 M70 94H130M94 63L89 111M106 63L111 111"
          stroke="#202534"
          strokeWidth="4"
          fill="none"
        />
      )}
      {pose !== "batter" && (
        <g
          transform={`translate(29 ${slot >= 9 ? 137 : slot >= 5 ? 58 : 119}) rotate(-24)`}
        >
          <path
            d="M-12 24Q-30 -23 -14 -21L-8 -4Q-15 -39 -2 -30L4 -9Q2 -37 12 -25L14 0Q32 -16 21 9L13 24Z"
            fill={slot >= 9 ? "#522e32" : "#ba652f"}
            stroke="#38202a"
            strokeWidth="3"
          />
          <path
            d="M-12 12Q1 3 14 13M-9 18H9"
            stroke="#e7ab65"
            strokeWidth="3"
            fill="none"
          />
        </g>
      )}
      {slot >= 9 && (
        <g
          transform={`translate(166 ${slot === 16 ? 40 : slot >= 14 ? 74 : 107})`}
        >
          <circle r="15" fill="#fff" />
          <path
            d="M-9 -12Q0 0 -9 12M9 -12Q0 0 9 12"
            stroke="#c72239"
            strokeWidth="2"
            strokeDasharray="3 1"
            fill="none"
          />
        </g>
      )}
    </svg>
  );
}

const reference: Record<string, string> = {
  김태군: "78122",
  홍창기: "66108",
  박민: "50657",
  전병우: "65586",
  원태인: "69446",
  박시후: "50812",
  박동원: "79365",
  정수빈: "79231",
  배정대: "64166",
  양의지: "76232",
  오태곤: "60558",
  구자욱: "62404",
  최지훈: "50854",
  문승원: "62869",
  김기연: "66112",
  김상수: "79402",
  천현재: "52208",
  김호령: "65653",
};
export function Portrait({ name, pid }: { name: string; pid?: string }) {
  const code = reference[name];
  if (!code || (pid && pid !== `P${code}`)) return null;
  return (
    <details className="portrait55">
      <summary>실제 선수 프로필 보기</summary>
      <img
        loading="lazy"
        alt={name + " 프로필"}
        width={124}
        height={156}
        src={`/portraits/${code}.webp`}
      />
      <small>KBO 프로필 기준 · 게임 소속과 다를 수 있음</small>
    </details>
  );
}
