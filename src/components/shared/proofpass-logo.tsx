import { useId } from "react";

interface ProofPassLogoProps {
  size?: number;
  className?: string;
}

/**
 * Custom geometric ProofPass mark combining an illuminated obsidian orbital crest,
 * high-contrast chrome-silver architectural "P" pass, and laser-crimson verification spark.
 */
export function ProofPassLogo({ size = 44, className }: ProofPassLogoProps) {
  const uid = useId().replace(/:/g, "");

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`pp-bg-${uid}`} cx="36%" cy="24%" r="76%">
          <stop offset="0%" stopColor="#560B0B" />
          <stop offset="48%" stopColor="#1C0C0C" />
          <stop offset="100%" stopColor="#0D0D0D" />
        </radialGradient>
        <linearGradient id={`pp-rim-${uid}`} x1="6" y1="6" x2="42" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.85" />
          <stop offset="50%" stopColor="#CDCBCA" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#EF2A28" stopOpacity="0.72" />
        </linearGradient>
        <linearGradient id={`pp-chrome-${uid}`} x1="12" y1="10" x2="36" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="55%" stopColor="#E6E4E3" />
          <stop offset="100%" stopColor="#B5B3B2" />
        </linearGradient>
        <linearGradient id={`pp-crimson-${uid}`} x1="16" y1="16" x2="40" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF3D3A" />
          <stop offset="52%" stopColor="#D41514" />
          <stop offset="100%" stopColor="#99100F" />
        </linearGradient>
      </defs>

      {/* High-contrast obsidian & crimson illuminated medallion */}
      <circle
        cx="24"
        cy="24"
        r="21.5"
        fill={`url(#pp-bg-${uid})`}
        stroke={`url(#pp-rim-${uid})`}
        strokeWidth="1.6"
      />

      {/* Crisp inner luminous crimson orbital arcs */}
      <path
        d="M8.5 16C11.8 9.4 18.6 5.6 26.2 6C35.8 6.5 42.6 14.3 42.1 24.1"
        stroke={`url(#pp-crimson-${uid})`}
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <path
        d="M15.5 40.3C19.2 42 23.8 42.3 28.2 41.3"
        stroke="#FF3D3A"
        strokeOpacity="0.72"
        strokeWidth="1.4"
        strokeLinecap="round"
      />

      {/* Geometric chamfered "P" pass stem & upper wing in bright Chrome Silver */}
      <path
        d="M14.8 36.2V14C14.8 12.6 15.9 11.5 17.3 11.5H28.2C33 11.5 36.2 14.4 36.2 18.9C36.2 23.4 33 26.3 28.2 26.3H21.2V21.5H27.4C29.6 21.5 31 20.5 31 18.9C31 17.3 29.6 16.3 27.4 16.3H20V36.2H14.8Z"
        fill={`url(#pp-chrome-${uid})`}
        stroke="#FFFFFF"
        strokeOpacity="0.45"
        strokeWidth="0.45"
      />

      {/* Laser Crimson verified check-prism slicing the pass */}
      <path
        d="M20.8 27.9L25.3 32.4L37.4 20.1"
        stroke={`url(#pp-crimson-${uid})`}
        strokeWidth="3.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M21.2 27.9L25.3 32L37 20.3"
        stroke="#FFFFFF"
        strokeOpacity="0.55"
        strokeWidth="1.15"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Specular crimson-white node */}
      <circle cx="37.6" cy="19.9" r="2.6" fill="#FF3D3A" />
      <circle cx="37.6" cy="19.9" r="1.15" fill="#FFFFFF" fillOpacity="0.92" />
    </svg>
  );
}
