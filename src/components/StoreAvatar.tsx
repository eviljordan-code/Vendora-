import React, { useEffect, useState } from 'react';
import { Store } from 'lucide-react';

interface StoreAvatarProps {
  src?: string | null;
  alt: string;
  className?: string;
  iconClassName?: string;
}

export const StoreAvatar: React.FC<StoreAvatarProps> = ({
  src,
  alt,
  className = '',
  iconClassName = 'w-5 h-5 text-[#575B66]',
}) => {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  if (!src || hasError) {
    return (
      <div className={className}>
        <Store className={iconClassName} />
      </div>
    );
  }

  return (
    <div className={className}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setHasError(true)}
        className="w-full h-full object-cover"
      />
    </div>
  );
};
