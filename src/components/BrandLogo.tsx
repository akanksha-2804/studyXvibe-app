import React from 'react';

interface BrandLogoProps {
  showWordmark?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  showWordmark = true,
  size = 'md',
}) => {
  const iconSize = size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-11 w-11' : 'h-9 w-9';
  const textSize = size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={iconSize}
        aria-hidden="true"
      >
        {/* Open Book — Dark Olive-Green Pages with Navy Spine */}
        <path
          d="M10 26C10 23.8 11.8 22 14 22C20.5 22 26.8 24.4 31 28.6V50C26.5 46.8 20.5 45 14 45C11.8 45 10 43.2 10 41V26Z"
          fill="#4B5D2A"
          stroke="#0F2442"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <path
          d="M54 26C54 23.8 52.2 22 50 22C43.5 22 37.2 24.4 33 28.6V50C37.5 46.8 43.5 45 50 45C52.2 45 54 43.2 54 41V26Z"
          fill="#3E4E22"
          stroke="#0F2442"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        {/* Book Page Inner Highlights */}
        <path
          d="M15 28.5C20.2 28.5 24.8 30.2 28 33"
          stroke="#DCE5C6"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M49 28.5C43.8 28.5 39.2 30.2 36 33"
          stroke="#DCE5C6"
          strokeWidth="2"
          strokeLinecap="round"
        />
        {/* Colourful Flowing Wave Rising from the Book */}
        <path
          d="M16 42C21 31 27 23 32 19C37 15 43 17 48 11"
          stroke="#1D63DC"
          strokeWidth="4.2"
          strokeLinecap="round"
        />
        <path
          d="M19 46C25 36 30 27 36 22C41 18 46 21 51 15"
          stroke="#0D9488"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M23 48C28 40 33 32 39 27C43 23.5 48 25 52 21"
          stroke="#E86A52"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        {/* Yellow Sparkle */}
        <path
          d="M48 6L49.9 10.6L54.5 12.5L49.9 14.4L48 19L46.1 14.4L41.5 12.5L46.1 10.6L48 6Z"
          fill="#F59E0B"
          stroke="#0F2442"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      </svg>
      {showWordmark && (
        <span className={`font-display font-bold tracking-tight text-[#0F2442] dark:text-white ${textSize}`}>
          study<span className="text-[#1D63DC] dark:text-sky-400">X</span>vibe
        </span>
      )}
    </span>
  );
};
