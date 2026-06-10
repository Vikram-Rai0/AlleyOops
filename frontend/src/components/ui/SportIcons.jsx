// src/components/ui/SportIcons.jsx

const softFill = (color) => `${color}18`;

export function BasketballIcon({ color = "#C8341A", size = 40 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <circle cx="20" cy="20" r="17" stroke={color} strokeWidth="2" fill={softFill(color)} />
      <path
        d="M20 3C25.8 7.2 29.2 13.2 29.2 20C29.2 26.8 25.8 32.8 20 37"
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M20 3C14.2 7.2 10.8 13.2 10.8 20C10.8 26.8 14.2 32.8 20 37"
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M3 20H37"
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M12 11.5C15.2 14.2 17.5 17.6 18.4 20C19.3 22.4 19.4 26 18.2 29.2"
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M28 11.5C24.8 14.2 22.5 17.6 21.6 20C20.7 22.4 20.6 26 21.8 29.2"
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function PickleballIcon({ color = "#C8341A", size = 40 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Paddle */}
      <path
        d="M23 4.8C29.3 4.8 34 9.6 34 15.9C34 23.4 27.8 28.8 21.2 28.8C14.7 28.8 9 23.4 9 15.9C9 9.6 13.7 4.8 23 4.8Z"
        stroke={color}
        strokeWidth="2"
        fill={softFill(color)}
      />

      {/* Paddle holes */}
      <circle cx="18.5" cy="12.5" r="1.4" fill={color} />
      <circle cx="24.6" cy="12.5" r="1.4" fill={color} />
      <circle cx="21.6" cy="17.2" r="1.4" fill={color} />
      <circle cx="26.2" cy="17.8" r="1.4" fill={color} />
      <circle cx="16.8" cy="17.8" r="1.4" fill={color} />

      {/* Handle */}
      <path
        d="M15.1 26.6L8.5 35.2"
        stroke={color}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M13.6 25.4L7.2 33.8"
        stroke={color}
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.45"
      />
    </svg>
  );
}

export function TaekwondoIcon({ color = "#C8341A", size = 40 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Head */}
      <circle cx="20" cy="6.8" r="3.4" stroke={color} strokeWidth="1.8" fill={softFill(color)} />

      {/* Body */}
      <path
        d="M20 10.5V21.5"
        stroke={color}
        strokeWidth="1.9"
        strokeLinecap="round"
      />

      {/* Arms */}
      <path
        d="M20 13.7L12.8 17.2"
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M20 13.7L27.2 17.2"
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Front kick */}
      <path
        d="M20 21.5L12.4 17.8L6.8 14.8"
        stroke={color}
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Support leg */}
      <path
        d="M20 21.5L22.2 29.8L20.8 37"
        stroke={color}
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Small motion accent */}
      <path
        d="M31 12.5C32.3 13.4 33 14.5 33.3 15.8"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity="0.7"
      />
    </svg>
  );
}