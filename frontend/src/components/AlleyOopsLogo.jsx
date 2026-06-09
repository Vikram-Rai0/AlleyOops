export default function AlleyOopsLogo({
  width = 240,
  height = 240,
  className = "",
}) {
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 500 500"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <defs>
        <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#00F5D4" />
          <stop offset="100%" stopColor="#FF2D95" />
        </linearGradient>
      </defs>

      {/* Triangle */}
      <polygon
        points="80,280 170,120 260,280"
        fill="#0F766E"
        opacity="0.9"
      />

      <polygon
        points="60,280 150,100 240,280"
        fill="none"
        stroke="url(#gradient)"
        strokeWidth="6"
      />

      {/* Basketball Circle */}
      <circle
        cx="350"
        cy="190"
        r="90"
        fill="#C2185B"
      />

      <circle
        cx="350"
        cy="190"
        r="100"
        fill="none"
        stroke="url(#gradient)"
        strokeWidth="5"
      />

      {/* Basketball Lines */}
      <line
        x1="250"
        y1="190"
        x2="450"
        y2="190"
        stroke="#000"
        strokeWidth="10"
      />

      <line
        x1="350"
        y1="90"
        x2="350"
        y2="290"
        stroke="#000"
        strokeWidth="10"
      />

      <path
        d="M310 95 Q280 190 310 285"
        fill="none"
        stroke="#000"
        strokeWidth="8"
      />

      <path
        d="M390 95 Q420 190 390 285"
        fill="none"
        stroke="#000"
        strokeWidth="8"
      />

      {/* Text */}
      <text
        x="250"
        y="410"
        textAnchor="middle"
        fontSize="42"
        fontWeight="700"
        fill="url(#gradient)"
        letterSpacing="8"
        fontFamily="Arial, sans-serif"
      >
        ALLEY OOPS
      </text>
    </svg>
  );
}