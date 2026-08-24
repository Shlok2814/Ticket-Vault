import React from 'react';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  className?: string;
}

export const LogoIcon: React.FC<{ size?: number; className?: string }> = ({
  size = 36,
  className = ''
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <defs>
        <linearGradient id="tv-logo-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FF3838" />
          <stop offset="60%" stopColor="#E4292A" />
          <stop offset="100%" stopColor="#991B1B" />
        </linearGradient>
        <filter id="tv-logo-glow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#E4292A" floodOpacity="0.45" />
        </filter>
      </defs>

      <g filter="url(#tv-logo-glow)">
        <rect
          x="3"
          y="3"
          width="34"
          height="34"
          rx="10"
          fill="url(#tv-logo-gradient)"
        />
        <path
          d="M3 20C5.76 20 8 17.76 8 15C8 12.24 5.76 10 3 10V20Z"
          fill="var(--bg-primary, #0A0A0A)"
        />
        <path
          d="M37 20C34.24 20 32 22.24 32 25C32 27.76 34.24 30 37 30V20Z"
          fill="var(--bg-primary, #0A0A0A)"
        />
        <path
          d="M13 14H27M13 26H27M20 14V26"
          stroke="#FFFFFF"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="20" cy="20" r="3" fill="#FFFFFF" />
      </g>
    </svg>
  );
};

export const Logo: React.FC<LogoProps> = ({
  size = 'md',
  showWordmark = true,
  className = ''
}) => {
  const iconSize = size === 'sm' ? 28 : size === 'lg' ? 44 : 36;
  const textSizeClass = size === 'sm' ? 'text-sm' : size === 'lg' ? 'text-2xl' : 'text-xl';

  return (
    <div className={`tv-brand-logo ${className}`.trim()}>
      <LogoIcon size={iconSize} />
      {showWordmark && (
        <div className={`tv-brand-wordmark ${textSizeClass}`}>
          <span className="tv-wordmark-ticket">Ticket</span>
          <span className="tv-wordmark-vault">Vault</span>
        </div>
      )}
    </div>
  );
};
