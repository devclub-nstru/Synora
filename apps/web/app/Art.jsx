export function HeroArt() {
  return (
    <svg
      className="hero-art"
      viewBox="0 0 440 220"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="orb"
          x1="145"
          y1="10"
          x2="300"
          y2="190"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#B9A6FF" />
          <stop offset=".48" stopColor="#7953F3" />
          <stop offset="1" stopColor="#4720BD" />
        </linearGradient>
        <linearGradient
          id="ring"
          x1="70"
          y1="20"
          x2="370"
          y2="200"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#F3EFFF" />
          <stop offset="1" stopColor="#9B7AF6" />
        </linearGradient>
        <filter id="shadow" x="-50%" y="-50%" width="200%" height="220%">
          <feGaussianBlur stdDeviation="12" />
        </filter>
      </defs>
      <ellipse
        cx="229"
        cy="199"
        rx="105"
        ry="10"
        fill="#7754D6"
        opacity=".24"
        filter="url(#shadow)"
      />
      <g transform="rotate(-20 220 110)" stroke="url(#ring)">
        <ellipse cx="220" cy="110" rx="184" ry="57" strokeWidth="2" />
        <ellipse cx="220" cy="110" rx="164" ry="46" strokeWidth="1.5" />
        <ellipse cx="220" cy="110" rx="142" ry="37" strokeWidth="1.5" />
      </g>
      <circle cx="220" cy="103" r="66" fill="url(#orb)" />
      <g stroke="#DDD0FF" opacity=".65">
        <ellipse
          cx="220"
          cy="103"
          rx="47"
          ry="66"
          transform="rotate(25 220 103)"
        />
        <ellipse
          cx="220"
          cy="103"
          rx="24"
          ry="66"
          transform="rotate(25 220 103)"
        />
        <path d="M157 85 Q216 113 281 121 M158 110 Q219 140 273 144 M174 56 Q226 81 280 88" />
      </g>
      <g transform="rotate(-20 220 110)" stroke="url(#ring)">
        <path d="M36 110 A184 57 0 0 0 404 110" strokeWidth="3" />
        <path d="M56 110 A164 46 0 0 0 384 110" strokeWidth="2" />
      </g>
      <circle cx="71" cy="143" r="8" fill="#7752E8" />
      <circle cx="352" cy="52" r="10" fill="#A58AFC" />
      <circle cx="312" cy="166" r="5" fill="#744CE6" />
      <circle cx="108" cy="53" r="4" fill="#AB94F6" />
      <path
        d="M383 102v14m-7-7h14M126 164v12m-6-6h12"
        stroke="#8D6EF1"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

const palettes = [
  ["#DCE4FF", "#A9B9FF", "#6B69E9", "#4033A7"],
  ["#D7F2E5", "#A2DAC2", "#39A987", "#20745F"],
  ["#FFE5D8", "#FFC3AD", "#EF896D", "#B64D4B"],
  ["#EDE1FF", "#CFB6FA", "#9A71E0", "#6640AC"],
  ["#D8ECF8", "#A6D2E9", "#56A4CE", "#27678F"],
  ["#FBECCB", "#F4D58B", "#D5A23B", "#9B6D21"],
];
export function ProjectArt({ variant = 0 }) {
  const [bg, mid, accent, dark] = palettes[variant % palettes.length];
  return (
    <svg
      className="project-art"
      viewBox="0 0 360 138"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <rect width="360" height="138" fill={bg} />
      <circle cx="315" cy="14" r="79" fill={mid} opacity=".48" />
      <circle cx="32" cy="143" r="83" fill={mid} opacity=".5" />
      <g stroke={accent} opacity=".35" fill="none">
        <path d="M0 106 Q80 65 148 111 T360 88 M0 118 Q80 77 148 123 T360 100 M0 130 Q80 89 148 135 T360 112" />
      </g>
      {variant % 3 === 0 ? (
        <g transform="translate(99 20) rotate(-8 80 50)">
          <rect
            x="5"
            y="8"
            width="158"
            height="94"
            rx="9"
            fill={dark}
            opacity=".22"
          />
          <rect
            width="158"
            height="94"
            rx="9"
            fill="#fff"
            stroke={accent}
            strokeWidth="2"
          />
          <path d="M0 19h158" stroke={mid} strokeWidth="2" />
          {[11, 20, 29].map((x) => (
            <circle key={x} cx={x} cy="10" r="2.6" fill={accent} />
          ))}
          <rect x="12" y="30" width="37" height="51" rx="5" fill={bg} />
          <circle cx="30" cy="43" r="7" fill={accent} />
          <path
            d="M20 62h20m-20 7h15"
            stroke={mid}
            strokeWidth="4"
            strokeLinecap="round"
          />
          <rect x="60" y="30" width="85" height="21" rx="5" fill={mid} />
          <rect x="60" y="60" width="39" height="21" rx="5" fill={accent} />
          <rect x="106" y="60" width="39" height="21" rx="5" fill={bg} />
        </g>
      ) : variant % 3 === 1 ? (
        <g transform="translate(100 15)">
          <path d="M12 84 80 48l82 37-70 37z" fill={dark} opacity=".2" />
          <path d="M8 75 78 39l82 38-70 36z" fill={accent} />
          <path d="M8 75v8l82 38v-8z" fill={dark} />
          <path d="m90 113 70-36v8l-70 36z" fill={dark} opacity=".75" />
          {[0, 1, 2, 3].map((n) => (
            <g key={n} transform={`translate(${25 + n * 24} ${57 - n * 5})`}>
              <path d={`M0 0 13 -7 25 0 12 7z`} fill="#fff" opacity=".9" />
              <path d="M0 0v19l12 7V7z" fill={mid} />
              <path d="m12 7 13-7v19l-13 7z" fill={dark} />
            </g>
          ))}
        </g>
      ) : (
        <g transform="translate(103 17) rotate(8 75 50)">
          <rect
            x="8"
            y="8"
            width="126"
            height="91"
            rx="8"
            fill={dark}
            opacity=".2"
          />
          <rect
            width="126"
            height="91"
            rx="8"
            fill="#fff"
            stroke={accent}
            strokeWidth="2"
          />
          <rect x="10" y="10" width="48" height="33" rx="4" fill={mid} />
          <circle cx="34" cy="26" r="10" fill={accent} />
          <rect x="67" y="10" width="48" height="13" rx="4" fill={bg} />
          <path
            d="M69 33h39m-39 8h25"
            stroke={mid}
            strokeWidth="4"
            strokeLinecap="round"
          />
          <rect x="10" y="52" width="105" height="27" rx="5" fill={bg} />
          <path
            d="m17 73 21-14 18 12 19-13 31 14"
            stroke={accent}
            strokeWidth="3"
            fill="none"
          />
        </g>
      )}
      <path
        d="M65 28v12m-6-6h12M294 91v10m-5-5h10"
        stroke={accent}
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
