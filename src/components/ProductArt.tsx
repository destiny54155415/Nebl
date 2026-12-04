import { useId } from 'react';

// Illustrations of the real product shapes — used where the owner has not uploaded a photo yet.
// Device = a cup-holder-sized cylinder with a nozzle on top and a USB-C cable · Refill = a 10ml amber bottle.
// Plain SVG (no hooks besides useId, no 'use client'): safe in server AND client components.

const idOf = (raw: string) => 'na' + raw.replace(/[^a-zA-Z0-9_-]/g, '');

function Defs({ p }: { p: string }) {
  return (
    <defs>
      <linearGradient
        id={`${p}bg`}
        x1="0"
        y1="0"
        x2="0"
        y2="1">
        <stop offset="0" stopColor="#e3e3d6" />
        <stop offset="1" stopColor="#c2c6b0" />
      </linearGradient>
      <linearGradient
        id={`${p}body`}
        x1="0"
        y1="0"
        x2="1"
        y2="0">
        <stop offset="0" stopColor="#363c29" />
        <stop
          offset=".28"
          stopColor="#6e7a48" />
        <stop
          offset=".5"
          stopColor="#8a9660" />
        <stop
          offset=".78"
          stopColor="#566033" />
        <stop offset="1" stopColor="#2f3523" />
      </linearGradient>
      <linearGradient
        id={`${p}nozzle`}
        x1="0"
        y1="0"
        x2="1"
        y2="0">
        <stop
          offset="0"
          stopColor="#a8a38a" />
        <stop
          offset=".5"
          stopColor="#ebe5d2" />
        <stop
          offset="1"
          stopColor="#9d987f" />
      </linearGradient>
      <linearGradient
        id={`${p}amber`}
        x1="0"
        y1="0"
        x2="1"
        y2="0">
        <stop
          offset="0"
          stopColor="#6b3a10" />
        <stop
          offset=".35"
          stopColor="#c98230" />
        <stop
          offset=".6"
          stopColor="#a8651e" />
        <stop
          offset="1"
          stopColor="#5e320c" />
      </linearGradient>
      <linearGradient
        id={`${p}cap`}
        x1="0"
        y1="0"
        x2="1"
        y2="0">
        <stop
          offset="0"
          stopColor="#262b1c" />
        <stop
          offset=".45"
          stopColor="#4a5330" />
        <stop
          offset="1"
          stopColor="#222718" />
      </linearGradient>
      <filter
        id={`${p}blur`}
        x="-20%"
        y="-20%"
        width="140%"
        height="140%">
        <feGaussianBlur stdDeviation="1.6" />
      </filter>
      <filter
        id={`${p}soft`}
        x="-30%"
        y="-100%"
        width="160%"
        height="300%">
        <feGaussianBlur stdDeviation="7" />
      </filter>
    </defs>
  );
}

/** Cup-holder diffuser. Body bottom centre sits at (200,430). */
function Device({ p, cable = true }: { p: string; cable?: boolean }) {
  return (
    <g>
      {cable && (
        <g>
          <path
            d="M236 438 C262 456 300 450 330 470"
            stroke="#2a2e22"
            strokeWidth="5"
            strokeLinecap="round"
            fill="none" />
          <rect
            x="326"
            y="462"
            width="28"
            height="13"
            rx="3"
            fill="#cfc9b2"
            transform="rotate(25 340 468)" />
        </g>
      )}
      <path
        d="M142 190 L152 430 A48 12 0 0 0 248 430 L258 190 Z"
        fill={`url(#${p}body)`} />
      <rect
        x="166"
        y="198"
        width="9"
        height="226"
        rx="4.5"
        fill="#fff"
        opacity=".13" />
      <path
        d="M144 222 Q200 238 256 222"
        stroke="#f2eee4"
        strokeWidth="9"
        opacity=".22"
        fill="none"
        filter={`url(#${p}blur)`} />
      <path
        d="M144 222 Q200 238 256 222"
        stroke="#f2eee4"
        strokeWidth="2.6"
        opacity=".9"
        fill="none" />
      <circle
        cx="200"
        cy="330"
        r="11"
        stroke="#f2eee4"
        strokeWidth="1.4"
        opacity=".6"
        fill="none" />
      <path
        d="M200 345 V372"
        stroke="#f2eee4"
        strokeWidth="1.4"
        opacity=".6" />
      <ellipse
        cx="200"
        cy="190"
        rx="58"
        ry="13"
        fill="#2d3323" />
      <ellipse
        cx="200"
        cy="189"
        rx="50"
        ry="9.5"
        fill="#1d2217" />
      <ellipse
        cx="200"
        cy="190"
        rx="58"
        ry="13"
        fill="none"
        stroke="#a7b07c"
        strokeWidth="1"
        opacity=".5" />
      <rect
        x="188"
        y="166"
        width="24"
        height="26"
        rx="4"
        fill={`url(#${p}nozzle)`} />
      <ellipse
        cx="200"
        cy="166"
        rx="12"
        ry="4"
        fill="#f1ecda" />
      <ellipse
        cx="200"
        cy="166"
        rx="4"
        ry="1.6"
        fill="#2d3323" />
    </g>
  );
}

function Mist({ p, color = '#ffffff' }: { p: string; color?: string }) {
  return (
    <g
      fill="none"
      strokeLinecap="round"
      filter={`url(#${p}blur)`}
      stroke={color}>
      <path
        d="M200 158 C178 130 226 110 200 78 C184 56 216 40 206 14"
        strokeWidth="3.2"
        opacity=".75" />
      <path
        d="M207 158 C236 134 190 104 224 78"
        strokeWidth="2.6"
        opacity=".5" />
      <path
        d="M193 158 C170 140 206 118 180 90"
        strokeWidth="2.2"
        opacity=".42" />
      <circle
        cx="226"
        cy="52"
        r="3.2"
        fill={color}
        stroke="none"
        opacity=".55" />
      <circle
        cx="176"
        cy="66"
        r="2.2"
        fill={color}
        stroke="none"
        opacity=".5" />
      <circle
        cx="214"
        cy="30"
        r="2.6"
        fill={color}
        stroke="none"
        opacity=".45" />
    </g>
  );
}

/** 10ml amber refill bottle. Bottom centre sits at (200,440). */
function Bottle({ p }: { p: string }) {
  return (
    <g>
      <rect
        x="150"
        y="262"
        width="100"
        height="178"
        rx="16"
        fill={`url(#${p}amber)`} />
      <rect
        x="180"
        y="226"
        width="40"
        height="42"
        rx="6"
        fill={`url(#${p}amber)`} />
      <rect
        x="161"
        y="236"
        width="9"
        height="190"
        rx="4.5"
        fill="#fff"
        opacity=".22" />
      <rect
        x="172"
        y="170"
        width="56"
        height="58"
        rx="8"
        fill={`url(#${p}cap)`} />
      <path
        d="M180 184 H220 M180 196 H220 M180 208 H220"
        stroke="#8c9660"
        strokeWidth="1"
        opacity=".5" />
      <rect
        x="161"
        y="318"
        width="78"
        height="84"
        rx="3"
        fill="#f2eee4" />
      <circle
        cx="200"
        cy="344"
        r="9"
        fill="none"
        stroke="#5b6338"
        strokeWidth="1.6" />
      <path
        d="M172 372 H228 M180 384 H220"
        stroke="#373d2d"
        strokeWidth="1.6"
        opacity=".55" />
    </g>
  );
}

const shadow = (p: string, cx: number, cy: number, rx: number) => (
  <ellipse
    cx={cx}
    cy={cy}
    rx={rx}
    ry={rx * 0.13}
    fill="#2d3323"
    opacity=".3"
    filter={`url(#${p}soft)`} />
);

/** Product tile (portrait). Fills its positioned parent — the parent needs `position: relative` and a size. */
export function ProductArt({ kind, name, className = 'art' }: { kind: string; name: string; className?: string }) {
  const p = idOf(useId());
  return (
    <svg
      className={className}
      viewBox="0 0 400 520"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={`${name} 일러스트`}>
      <Defs p={p} />
      <rect
        width="400"
        height="520"
        fill={`url(#${p}bg)`} />
      <circle
        cx="200"
        cy="270"
        r="150"
        fill="#eeeddf"
        opacity=".5" />
      {kind === 'set' ? (
        <g>
          {shadow(p, 150, 438, 86)}
          {shadow(p, 296, 440, 62)}
          <g
            transform="translate(-24 87) scale(.82)">
            <Device p={p} cable={false} />
            <Mist p={p} />
          </g>
          <g
            transform="translate(150 132) scale(.7)">
            <Bottle p={p} />
          </g>
        </g>
      ) : kind === 'device' ? (
        <g>
          {shadow(p, 200, 440, 96)}
          <Device p={p} />
          <Mist p={p} />
        </g>
      ) : (
        <g>
          {shadow(p, 200, 444, 76)}
          <Bottle p={p} />
        </g>
      )}
    </svg>
  );
}

/** Wide scene: the diffuser standing in a car's cup holder (hero, band, story, menu). `cx` = where the cup holder sits (0–1600). */
export function SceneArt({ cx = 800, className = 'art' }: { cx?: number; className?: string }) {
  const p = idOf(useId());
  const cy = 650;
  const s = 1.5;
  return (
    <svg
      className={className}
      viewBox="0 0 1600 900"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true">
      <Defs p={p} />
      <defs>
        <linearGradient
          id={`${p}cabin`}
          x1="0"
          y1="0"
          x2="1"
          y2="1">
          <stop
            offset="0"
            stopColor="#40564a" />
          <stop
            offset="1"
            stopColor="#1f2c25" />
        </linearGradient>
        <linearGradient
          id={`${p}console`}
          x1="0"
          y1="0"
          x2="0"
          y2="1">
          <stop
            offset="0"
            stopColor="#3b4237" />
          <stop
            offset="1"
            stopColor="#1b2018" />
        </linearGradient>
        <radialGradient
          id={`${p}glow`}
          cx=".2"
          cy=".05"
          r=".7">
          <stop
            offset="0"
            stopColor="#dfe8c8"
            stopOpacity=".38" />
          <stop
            offset="1"
            stopColor="#dfe8c8"
            stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect
        width="1600"
        height="900"
        fill={`url(#${p}cabin)`} />
      <rect
        width="1600"
        height="900"
        fill={`url(#${p}glow)`} />
      <circle
        cx="260"
        cy="170"
        r="46"
        fill="#f2eee4"
        opacity=".07" />
      <circle
        cx="430"
        cy="90"
        r="24"
        fill="#f2eee4"
        opacity=".06" />
      <circle
        cx="120"
        cy="330"
        r="30"
        fill="#f2eee4"
        opacity=".05" />
      <path
        d="M0 610 Q800 548 1600 610 V900 H0 Z"
        fill={`url(#${p}console)`} />
      <path
        d="M0 610 Q800 548 1600 610"
        stroke="#8c9660"
        strokeWidth="2"
        opacity=".35"
        fill="none" />
      <ellipse
        cx={cx}
        cy={cy}
        rx="104"
        ry="26"
        fill="#0f130c" />
      <ellipse
        cx={cx}
        cy={cy}
        rx="104"
        ry="26"
        fill="none"
        stroke="#7b8566"
        strokeWidth="3"
        opacity=".7" />
      <g
        transform={`translate(${cx} ${cy}) scale(${s}) translate(-200 -430)`}>
        <Device p={p} cable={false} />
        <Mist p={p} />
      </g>
      <path
        d={`M${cx - 104} ${cy} A104 26 0 0 0 ${cx + 104} ${cy}`}
        stroke="#7b8566"
        strokeWidth="4"
        opacity=".75"
        fill="none" />
      <g
        transform={`translate(${cx - 330} 738) scale(.8) translate(-200 -440)`}>
        <ellipse
          cx="200"
          cy="444"
          rx="80"
          ry="10"
          fill="#000"
          opacity=".35"
          filter={`url(#${p}soft)`} />
        <Bottle p={p} />
      </g>
    </svg>
  );
}
