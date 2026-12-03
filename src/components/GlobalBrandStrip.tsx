import React from 'react';
import { Sparkles } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

interface GlobalBrandStripProps {
  onLogoClick?: () => void;
  subtitle?: string;
  compact?: boolean;
  rightSlot?: React.ReactNode;
}

export const GlobalBrandStrip: React.FC<GlobalBrandStripProps> = ({
  onLogoClick,
  subtitle = 'Study smarter · Learn together · Enjoy the vibe',
  compact = false,
  rightSlot,
}) => {
  const logoBadge = (
    <span className="inline-flex items-center px-3 py-1 rounded-xl bg-white/95 dark:bg-slate-950/90 shadow-xs border border-white/60 dark:border-slate-700/80">
      <BrandLogo size="sm" />
    </span>
  );

  return (
    <div
      data-testid="global-brand-strip"
      className={`w-full bg-gradient-to-r from-[#E11D48] via-[#F59E0B] to-[#EC4899] text-white shadow-xs ${
        compact ? 'px-4 py-2' : 'px-4 sm:px-8 py-2.5'
      }`}
    >
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-3 min-w-0">
          {onLogoClick ? (
            <button
              type="button"
              onClick={onLogoClick}
              className="cursor-pointer rounded-xl focus-visible:outline-2 focus-visible:outline-white shrink-0"
              aria-label="studyXvibe Home"
            >
              {logoBadge}
            </button>
          ) : (
            <div className="shrink-0">{logoBadge}</div>
          )}

          {subtitle && (
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#0F2442]/80 text-white text-xs font-semibold tracking-tight truncate shadow-xs">
              <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span className="truncate">{subtitle}</span>
            </span>
          )}
        </div>

        {rightSlot && <div className="flex items-center gap-2 shrink-0">{rightSlot}</div>}
      </div>
    </div>
  );
};
