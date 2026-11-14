import React from 'react';

interface VendoraLogoProps {
  className?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'full' | 'icon';
  theme?: 'dark' | 'light';
  showSubtitle?: boolean;
}

export const VendoraIcon: React.FC<{ sizeClass?: string; className?: string }> = ({
  sizeClass = 'w-8 h-8',
  className = '',
}) => {
  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 rounded-2xl overflow-hidden shadow-xs bg-stone-900 border border-stone-800/80 ${sizeClass} ${className}`}
    >
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full p-2"
      >
        {/* Left Wing (Emerald accent) */}
        <path
          d="M14 17L27 47H34L21 17H14Z"
          fill="url(#v_left_grad)"
        />
        {/* Right Wing (White & Amber overlap) */}
        <path
          d="M50 17L33 47H40L50 17Z"
          fill="url(#v_right_grad)"
          opacity="0.9"
        />
        <path
          d="M30 47L47 17H39.5L26.5 47H30Z"
          fill="#FFFFFF"
        />
        {/* Center vertex gem */}
        <circle cx="32" cy="46" r="2.5" fill="#F59E0B" />

        <defs>
          <linearGradient
            id="v_left_grad"
            x1="14"
            y1="17"
            x2="34"
            y2="47"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#10B981" />
            <stop offset="1" stopColor="#059669" />
          </linearGradient>
          <linearGradient
            id="v_right_grad"
            x1="33"
            y1="47"
            x2="50"
            y2="17"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#FDE047" />
            <stop offset="1" stopColor="#F59E0B" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
};

export const VendoraLogo: React.FC<VendoraLogoProps> = ({
  className = '',
  size = 'md',
  variant = 'full',
  theme = 'dark',
  showSubtitle = false,
}) => {
  const sizeMap = {
    xs: { icon: 'w-6 h-6', text: 'text-sm', sub: 'text-[9px]' },
    sm: { icon: 'w-7 h-7', text: 'text-base', sub: 'text-[10px]' },
    md: { icon: 'w-9 h-9', text: 'text-lg', sub: 'text-[10px]' },
    lg: { icon: 'w-12 h-12', text: 'text-2xl', sub: 'text-xs' },
    xl: { icon: 'w-16 h-16', text: 'text-3xl', sub: 'text-xs' },
  };

  const currentSize = sizeMap[size];
  const textColor = theme === 'light' ? 'text-white' : 'text-stone-900';
  const subColor = theme === 'light' ? 'text-stone-400' : 'text-stone-500';

  if (variant === 'icon') {
    return <VendoraIcon sizeClass={currentSize.icon} className={className} />;
  }

  return (
    <div className={`inline-flex items-center gap-2 select-none shrink-0 whitespace-nowrap ${className}`}>
      <VendoraIcon sizeClass={currentSize.icon} />
      <div className="flex flex-col justify-center leading-none shrink-0">
        <span
          className={`font-black tracking-wider font-sans ${currentSize.text} ${textColor} whitespace-nowrap`}
        >
          VENDORA
        </span>
        {showSubtitle && (
          <span className={`font-medium tracking-wide mt-0.5 ${currentSize.sub} ${subColor}`}>
            Multi-Vendor Marketplace
          </span>
        )}
      </div>
    </div>
  );
};
