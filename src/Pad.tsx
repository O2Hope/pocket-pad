export const labels = [
  "A",
  "B",
  "X",
  "Y",
  "LB",
  "RB",
  "LT",
  "RT",
  "View",
  "Menu",
  "LS",
  "RS",
  "↑",
  "↓",
  "←",
  "→",
];
export const outputs = [
  "A",
  "B",
  "Select",
  "Start",
  "Right",
  "Left",
  "Up",
  "Down",
  "R",
  "L",
  "X",
  "Y",
  "ZL",
  "ZR",
  "Touch",
  "Unassigned",
];
export const positions = [
  [448, 170],
  [484, 134],
  [412, 134],
  [448, 98],
  [135, 59],
  [425, 59],
  [145, 28],
  [415, 28],
  [232, 139],
  [328, 139],
  [113, 134],
  [352, 219],
  [204, 193],
  [204, 247],
  [177, 220],
  [231, 220],
];
export function Controller({
  bits,
  axes,
  selected,
  pick,
}: {
  bits: number;
  axes: number[];
  selected: number;
  pick: (n: number) => void;
}) {
  return (
    <svg
      className="pad"
      viewBox="0 0 560 360"
      aria-label="Interactive controller"
      role="group"
    >
      <defs>
        {Object.entries({
          shell: ["#fff", "#f5fbff", "#e0edf7", "#bfd3e3"],
          rim: ["#dae9f3", "#94aec5", "#69899e"],
          dark: ["#27405c", "#11283f", "#0b2036"],
          knob: ["#576f87", "#294157", "#192e45"],
          light: ["#fff", "#e1edf6", "#bad0df"],
        }).map(([id, c]) => (
          <linearGradient key={id} id={id} x1="0" y1="0" x2=".2" y2="1">
            {c.map((v, i) => (
              <stop key={v} offset={i / (c.length - 1)} stopColor={v} />
            ))}
          </linearGradient>
        ))}
        <pattern id="dots" width="5" height="5" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r=".8" fill="#88a9c0" />
        </pattern>
        <path
          id="body"
          d="M133 60 Q195 60 225 70 Q280 80 335 70 Q365 60 427 60 C482 60 503 96 519 149 Q557 280 524 325 C500 357 470 331 437 296 Q416 270 383 270 H177 Q144 270 123 296 C90 331 60 357 36 325 Q3 280 41 149 C57 96 78 60 133 60Z"
        />
      </defs>
      <use
        href="#body"
        fill="url(#rim)"
        stroke="#6e90a7"
        strokeWidth="2"
        transform="translate(0 7)"
      />
      <use href="#body" fill="url(#shell)" stroke="#abc4d8" strokeWidth="2" />
      <path
        d="M42 184Q94 218 121 286Q49 367 37 300Q24 244 42 184M518 184Q466 218 439 286Q511 367 523 300Q536 244 518 184"
        fill="url(#dots)"
        opacity=".46"
      />
      <path
        d="M49 142Q70 62 142 68Q202 70 227 77M511 142Q490 62 418 68Q358 70 333 77"
        stroke="white"
        strokeWidth="4"
        fill="none"
      />
      <circle cx="280" cy="107" r="23" fill="url(#rim)" />
      <circle cx="280" cy="106" r="20" fill="url(#dark)" />
      <path
        d="M267 108Q279 96 293 108M272 113Q280 105 288 113"
        fill="none"
        stroke="#60defe"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle cx="280" cy="117" r="2.2" fill="#60defe" />
      <rect
        x="266"
        y="161"
        width="28"
        height="15"
        rx="7"
        fill="url(#light)"
        stroke="#9fb6c8"
      />
      <path d="M275 169h10" stroke="#829eb1" strokeWidth="2" />
      <circle cx="204" cy="220" r="47" fill="url(#rim)" />
      <circle cx="204" cy="221" r="43" fill="url(#dark)" />
      <path
        d="M191 181h26v26h26v26h-26v26h-26v-26h-26v-26h26Z"
        fill="url(#knob)"
        stroke="#59758b"
        strokeWidth="2"
      />
      {positions.map(([x, y], i) => {
        const active = !!(bits & (1 << i)),
          stick = i === 10 || i === 11,
          shoulder = i >= 4 && i <= 7,
          d = i >= 12,
          wide = shoulder
            ? i < 6
              ? 88
              : 58
            : d
              ? 26
              : stick
                ? 87
                : i < 4
                  ? 37
                  : 27,
          h = shoulder ? 23 : d ? 26 : wide;
        return (
          <g
            key={i}
            transform={`translate(${x},${y})`}
            role="button"
            aria-label={"Map " + labels[i]}
            tabIndex={0}
            onClick={() => pick(i)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                pick(i);
              }
            }}
          >
            {stick ? (
              <>
                <circle r="44" fill="url(#rim)" />
                <circle r="40" fill="url(#dark)" />
                <g
                  transform={`translate(${axes[(i - 10) * 2] * 12},${-axes[(i - 10) * 2 + 1] * 12})`}
                >
                  <circle r="32" cy="3" fill="#061a31" />
                  <circle
                    r="31"
                    fill="url(#knob)"
                    stroke="#6a8295"
                    strokeWidth="2"
                  />
                  <circle
                    r="23"
                    stroke="#869bae"
                    strokeWidth="3"
                    strokeDasharray="1 3"
                    fill="url(#dark)"
                  />
                  <circle r="20" fill="url(#knob)" />
                </g>
              </>
            ) : (
              !d && (
                <>
                  <rect
                    x={-wide / 2}
                    y={-h / 2 + 2}
                    width={wide}
                    height={h}
                    rx={h / 2}
                    fill="#88a2b9"
                  />
                  <rect
                    x={-wide / 2}
                    y={-h / 2}
                    width={wide}
                    height={h}
                    rx={h / 2}
                    fill={i < 8 ? "url(#knob)" : "url(#light)"}
                    stroke={i < 8 ? "#1c344e" : "#94aec3"}
                    strokeWidth="1.5"
                  />
                </>
              )
            )}
            <rect
              className={
                "halo " + (active ? "lit" : selected === i ? "sel" : "")
              }
              x={-wide / 2 - 3}
              y={-h / 2 - 3}
              width={wide + 6}
              height={h + 6}
              rx={d ? 7 : h / 2 + 3}
            />
            {!stick && (
              <text
                y="1"
                dominantBaseline="central"
                textAnchor="middle"
                fill={
                  ["#91e7a2", "#ff8b81", "#73cbff", "#ffdb74"][i] ??
                  (i < 8 ? "white" : d ? "#c8dce8" : "#244567")
                }
                fontWeight="900"
                fontSize={i < 4 ? 22 : 14}
              >
                {i === 8 ? "▣" : i === 9 ? "☰" : labels[i]}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
