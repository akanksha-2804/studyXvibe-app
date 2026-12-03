import React, { useState } from 'react';

interface UserAvatarProps {
  name: string;
  photoUrl?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_MAP: Record<NonNullable<UserAvatarProps['size']>, string> = {
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-12 h-12 text-base',
  xl: 'w-20 h-20 text-2xl',
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SV';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const UserAvatar: React.FC<UserAvatarProps> = ({
  name,
  photoUrl,
  size = 'md',
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const showImage = Boolean(photoUrl && !imgFailed);

  return (
    <div
      className={`rounded-full overflow-hidden shrink-0 inline-flex items-center justify-center font-display font-bold select-none ring-2 ring-white dark:ring-slate-800 shadow-xs ${
        showImage
          ? 'bg-slate-100 dark:bg-slate-800'
          : 'bg-gradient-to-br from-[#1D63DC] via-[#0D9488] to-[#4B5D2A] text-white'
      } ${SIZE_MAP[size]} ${className}`}
    >
      {showImage ? (
        <img
          src={photoUrl}
          alt={`${name} profile picture`}
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <span>{getInitials(name)}</span>
      )}
    </div>
  );
};
