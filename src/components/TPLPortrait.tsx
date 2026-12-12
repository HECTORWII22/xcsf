import React, { useEffect, useState } from 'react';
import { TPLSize, getTPLIconUrl, subscribeTPLUpdates } from '../game/tplSystem';

interface TPLPortraitProps {
  characterId?: string;
  size: TPLSize;
  alt: string;
  className?: string;
}

export const TPLPortrait: React.FC<TPLPortraitProps> = ({
  characterId = 'mb_mii_m',
  size,
  alt,
  className = '',
}) => {
  const [, setTick] = useState(0);

  useEffect(() => {
    return subscribeTPLUpdates(() => {
      setTick((t) => t + 1);
    });
  }, []);

  const src = getTPLIconUrl(characterId, size);

  return (
    <img
      src={src}
      alt={alt}
      width={size}
      height={size}
      referrerPolicy="no-referrer"
      className={`object-contain select-none shrink-0 ${className}`}
    />
  );
};
