interface WarmStopLogoProps {
  size?: number;
  variant?: 'light' | 'dark';
  className?: string;
}

/**
 * Geometric emblem for WarmStop:
 * a cozy winter home on a gentle snow drift, crowned by a gleaming
 * six-point ice crystal star, warm glowing doorway, and soft falling snow.
 */
export function WarmStopLogo({
  size = 32,
  variant = 'light',
  className = '',
}: WarmStopLogoProps) {
  const isDark = variant === 'dark';
  const gradId = isDark ? 'ws-bg-dark' : 'ws-bg-light';

  const rimStroke = isDark ? 'rgba(184, 229, 245, 0.8)' : '#A9CBE8';
  const houseFill = isDark ? 'rgba(247, 250, 253, 0.16)' : '#FFFFFF';
  const roofStroke = isDark ? '#F7FAFD' : '#183451';
  const crystalColor = isDark ? '#B8E5F5' : '#416F9D';
  const snowColor = isDark ? '#E8F6FF' : '#FFFFFF';
  const driftFill = isDark ? 'rgba(184, 229, 245, 0.28)' : '#DCEEFF';
  const doorFill = '#F5E5D0';
  const doorStroke = isDark ? '#FFFFFF' : '#416F9D';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          {isDark ? (
            <>
              <stop offset="0%" stopColor="rgba(36, 78, 114, 0.88)" />
              <stop offset="100%" stopColor="rgba(18, 42, 66, 0.92)" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#EEF6FE" />
              <stop offset="100%" stopColor="#DCEEFF" />
            </>
          )}
        </linearGradient>
      </defs>

      {/* Frosted rounded badge */}
      <rect
        x="1.5"
        y="1.5"
        width="37"
        height="37"
        rx="11"
        fill={`url(#${gradId})`}
        stroke={rimStroke}
        strokeWidth="1.35"
      />

      {/* Soft snow ground drift */}
      <path
        d="M5 32.5C11 29.6 29 29.6 35 32.5C33.8 35.8 30.8 37.5 27 37.5H13C9.2 37.5 6.2 35.8 5 32.5Z"
        fill={driftFill}
      />

      {/* Falling snow specks */}
      <circle cx="9.2" cy="11.5" r="1.3" fill={snowColor} opacity={isDark ? 0.95 : 0.95} />
      <circle cx="13.8" cy="7.8" r="0.95" fill={snowColor} opacity="0.85" />
      <circle cx="31.2" cy="15.2" r="1.2" fill={snowColor} opacity="0.9" />
      <circle cx="7.4" cy="19.6" r="0.9" fill={snowColor} opacity="0.78" />
      <circle cx="33.4" cy="22.8" r="0.9" fill={snowColor} opacity="0.75" />

      {/* Gleaming 6-point ice crystal star floating top-right */}
      <g stroke={crystalColor} strokeWidth="1.35" strokeLinecap="round">
        <line x1="27.5" y1="5.6" x2="27.5" y2="13.4" />
        <line x1="24.1" y1="7.5" x2="30.9" y2="11.5" />
        <line x1="30.9" y1="7.5" x2="24.1" y2="11.5" />
      </g>
      <circle cx="27.5" cy="9.5" r="1.15" fill={snowColor} />

      {/* Cozy home body */}
      <path
        d="M11.8 20.8V30.2C11.8 30.86 12.34 31.4 13 31.4H27C27.66 31.4 28.2 30.86 28.2 30.2V20.8"
        fill={houseFill}
        stroke={roofStroke}
        strokeWidth="1.65"
        strokeLinejoin="round"
      />

      {/* Little chimney */}
      <path
        d="M14.2 18.2V14.2H17.2V16"
        stroke={roofStroke}
        strokeWidth="1.45"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Pitched roof */}
      <path
        d="M8.8 21.8L20 12.4L31.2 21.8"
        stroke={roofStroke}
        strokeWidth="2.15"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Soft snow cap along roof ridge */}
      <path
        d="M11.4 19.6L20 12.4L28.6 19.6"
        stroke={snowColor}
        strokeWidth="1.05"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.88"
      />

      {/* Warm arched glowing doorway */}
      <path
        d="M17.2 31.4V25.9C17.2 24.35 18.45 23.1 20 23.1C21.55 23.1 22.8 24.35 22.8 25.9V31.4H17.2Z"
        fill={doorFill}
        stroke={doorStroke}
        strokeWidth="1.05"
      />
    </svg>
  );
}

interface FrostCornersProps {
  tone?: 'light' | 'ice';
}

/**
 * Visible crystalline frost cracks, delicate corner ice ferns,
 * and scattered frosted snow specks inspired by frozen window glass.
 */
export function FrostCorners({ tone = 'ice' }: FrostCornersProps) {
  const isIce = tone === 'ice';
  const strokeMain = isIce ? '#D9F4FF' : '#4E82AD';
  const strokeSoft = isIce ? '#9AD8F0' : '#7BAFD4';
  const speckFill = isIce ? '#FFFFFF' : '#416F9D';

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]"
      aria-hidden="true"
    >
      {/* Subtle diagonal glass refraction sheen */}
      <div
        className="absolute inset-0"
        style={{
          background: isIce
            ? 'linear-gradient(125deg, rgba(184,229,245,0.22) 0%, rgba(255,255,255,0.03) 34%, rgba(184,229,245,0.12) 62%, rgba(255,255,255,0.04) 100%)'
            : 'linear-gradient(125deg, rgba(255,255,255,0.65) 0%, rgba(184,229,245,0.18) 50%, rgba(255,255,255,0.35) 100%)',
        }}
      />

      {/* Top-right crystalline frost crack & fern cluster */}
      <svg
        className="absolute -top-px -right-px h-28 w-44"
        viewBox="0 0 176 112"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <g stroke={strokeMain} strokeOpacity={isIce ? 0.72 : 0.45} strokeWidth="1.05" strokeLinecap="round">
          <path d="M176 6L142 26L114 38L92 42" />
          <path d="M142 26L134 10" />
          <path d="M154 19L160 35" />
          <path d="M128 32L120 20" />
          <path d="M114 38L106 50" />
          <path d="M168 0L148 16L132 14" stroke={strokeSoft} strokeOpacity={isIce ? 0.58 : 0.35} strokeWidth="0.85" />
          <path d="M150 2L144 10" stroke={strokeSoft} strokeOpacity={isIce ? 0.5 : 0.3} strokeWidth="0.8" />
          <path d="M176 28L158 42L146 58" stroke={strokeSoft} strokeOpacity={isIce ? 0.52 : 0.3} strokeWidth="0.8" />
        </g>
        <g fill={speckFill}>
          <circle cx="122" cy="14" r="1.4" fillOpacity={isIce ? 0.75 : 0.4} />
          <circle cx="146" cy="42" r="1.1" fillOpacity={isIce ? 0.65 : 0.35} />
          <circle cx="96" cy="24" r="1.2" fillOpacity={isIce ? 0.55 : 0.3} />
          <circle cx="108" cy="12" r="0.8" fillOpacity={isIce ? 0.6 : 0.3} />
          <circle cx="78" cy="34" r="0.9" fillOpacity={isIce ? 0.48 : 0.25} />
        </g>
      </svg>

      {/* Bottom-left crystalline frost crack & fern cluster */}
      <svg
        className="absolute -bottom-px -left-px h-24 w-48"
        viewBox="0 0 192 96"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <g stroke={strokeMain} strokeOpacity={isIce ? 0.72 : 0.45} strokeWidth="1.05" strokeLinecap="round">
          <path d="M0 70L38 56L72 60L104 54" />
          <path d="M28 60L38 78" />
          <path d="M52 57L62 42" />
          <path d="M16 64L22 48" />
          <path d="M72 60L84 72" />
          <path d="M0 84L26 74L48 82" stroke={strokeSoft} strokeOpacity={isIce ? 0.56 : 0.35} strokeWidth="0.85" />
          <path d="M0 44L18 36" stroke={strokeSoft} strokeOpacity={isIce ? 0.45 : 0.28} strokeWidth="0.8" />
        </g>
        <g fill={speckFill}>
          <circle cx="64" cy="48" r="1.3" fillOpacity={isIce ? 0.75 : 0.4} />
          <circle cx="88" cy="64" r="1.1" fillOpacity={isIce ? 0.6 : 0.35} />
          <circle cx="24" cy="38" r="1.2" fillOpacity={isIce ? 0.55 : 0.3} />
          <circle cx="116" cy="48" r="0.95" fillOpacity={isIce ? 0.48 : 0.25} />
          <circle cx="44" cy="34" r="0.8" fillOpacity={isIce ? 0.5 : 0.25} />
        </g>
      </svg>

      {/* Subtle mid-top & mid-bottom floating frost specks */}
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 800 180"
        preserveAspectRatio="none"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <g fill={speckFill}>
          <circle cx="210" cy="24" r="1.3" fillOpacity={isIce ? 0.52 : 0.22} />
          <circle cx="340" cy="18" r="1.0" fillOpacity={isIce ? 0.4 : 0.2} />
          <circle cx="490" cy="30" r="1.4" fillOpacity={isIce ? 0.55 : 0.24} />
          <circle cx="565" cy="16" r="0.9" fillOpacity={isIce ? 0.42 : 0.18} />
          <circle cx="280" cy="154" r="1.2" fillOpacity={isIce ? 0.48 : 0.22} />
          <circle cx="430" cy="162" r="1.0" fillOpacity={isIce ? 0.42 : 0.2} />
          <circle cx="620" cy="148" r="1.3" fillOpacity={isIce ? 0.52 : 0.22} />
        </g>
        {/* Tiny delicate curved hairline skate/frost arc across bottom center */}
        <path
          d="M250 166C320 152 395 168 465 156C510 148 545 156 585 164"
          stroke={strokeSoft}
          strokeOpacity={isIce ? 0.28 : 0.15}
          strokeWidth="0.9"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}
