import { useState } from 'react';
import { Disc3 } from 'lucide-react';

interface ArtworkProps {
  src: string;
  alt: string;
  accentHex?: string;
  className?: string;
  imgClassName?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function Artwork({
  src,
  alt,
  accentHex = '#D9822B',
  className = '',
  imgClassName = '',
  size = 'md',
}: ArtworkProps) {
  const [failed, setFailed] = useState(false);

  const iconSize = size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-14 h-14' : 'w-8 h-8';

  if (!src || failed) {
    return (
      <div
        className={`relative overflow-hidden flex items-center justify-center ${className}`}
        style={{
          background: `radial-gradient(circle at 30% 25%, ${accentHex}55, #18181B 75%)`,
        }}
        role="img"
        aria-label={alt}
      >
        <Disc3 className={`${iconSize} text-[#F4F3EF]/70`} strokeWidth={1.5} />
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#18181B] ${className}`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`w-full h-full object-cover scale-[1.04] select-none ${imgClassName}`}
        draggable={false}
      />
    </div>
  );
}
