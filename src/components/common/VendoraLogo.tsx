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
      className={`relative inline-flex items-center justify-center shrink-0 rounded-xl overflow-hidden bg-[#141519] border border-white/10 shadow-xs ${sizeClass} ${className}`}
    >
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full p-1.5"
      >
        <path d="M13 16L27 48H34L20.5 16H13Z" fill="url(#v_left_emerald)" />
        <path d="M51 16L33.5 48H40.5L51 16Z" fill="url(#v_right_amber)" opacity="0.95" />
        <path d="M29.5 48L47.5 16H39.8L26.2 48H29.5Z" fill="#FFFFFF" />
        <circle cx="32" cy="46.5" r="2.3" fill="#F59E0B" />
        <defs>
          <linearGradient id="v_left_emerald" x1="13" y1="16" x2="34" y2="48" gradientUnits="userSpaceOnUse">
            <stop stopColor="#34D399" />
            <stop offset="1" stopColor="#0B6B50" />
          </linearGradient>
          <linearGradient id="v_right_amber" x1="33.5" y1="48" x2="51" y2="16" gradientUnits="userSpaceOnUse">
            <stop stopColor="#FDE047" />
            <stop offset="1" stopColor="#D97706" />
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
    xs: { icon: 'w-6 h-6', text: 'text-sm', sub: 'text-[10px]' },
    sm: { icon: 'w-8 h-8', text: 'text-[17px]', sub: 'text-[10px]' },
    md: { icon: 'w-9 h-9', text: 'text-lg', sub: 'text-[11px]' },
    lg: { icon: 'w-11 h-11', text: 'text-2xl', sub: 'text-xs' },
    xl: { icon: 'w-14 h-14', text: 'text-3xl', sub: 'text-xs' },
  };

  const currentSize = sizeMap[size];
  const textColor = theme === 'light' ? 'text-white' : 'text-[#141519]';
  const subColor = theme === 'light' ? 'text-stone-400' : 'text-[#575B66]';

  if (variant === 'icon') {
    return <VendoraIcon sizeClass={currentSize.icon} className={className} />;
  }

  return (
    <div className={`inline-flex items-center gap-2.5 select-none shrink-0 whitespace-nowrap ${className}`}>
      <VendoraIcon sizeClass={currentSize.icon} />
      <div className="flex flex-col justify-center leading-none shrink-0">
        <span
          className={`font-display font-bold tracking-tight ${currentSize.text} ${textColor} whitespace-nowrap`}
        >
          Vendora
        </span>
        {showSubtitle && (
          <span className={`font-medium tracking-wide mt-0.5 ${currentSize.sub} ${subColor}`}>
            Nigerian Multi-Vendor Marketplace
          </span>
        )}
      </div>
    </div>
  );
};
