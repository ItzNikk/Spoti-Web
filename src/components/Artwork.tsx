import React, { useState } from 'react';
import { Disc3, Radio } from 'lucide-react';

interface ArtworkProps {
  src?: string;
  alt: string;
  className?: string;
  rounded?: 'sm' | 'md' | 'lg' | 'full';
  kind?: 'track' | 'radio' | 'artist';
}

const RADIUS_CLASS = {
  sm: 'rounded-md',
  md: 'rounded-xl',
  lg: 'rounded-2xl',
  full: 'rounded-full',
};

export const Artwork: React.FC<ArtworkProps> = ({
  src,
  alt,
  className = 'w-12 h-12',
  rounded = 'md',
  kind = 'track',
}) => {
  const [failed, setFailed] = useState(false);
  const radius = RADIUS_CLASS[rounded];

  if (!src || failed) {
    return (
      <div
        className={`${className} ${radius} shrink-0 bg-gradient-to-br from-zinc-800 via-zinc-900 to-black border border-white/10 flex items-center justify-center text-white/40 select-none`}
        aria-label={alt}
      >
        {kind === 'radio' ? <Radio className="w-1/2 h-1/2" /> : <Disc3 className="w-1/2 h-1/2" />}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setFailed(true)}
      className={`${className} ${radius} shrink-0 object-cover bg-zinc-900 select-none`}
    />
  );
};
