import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

interface ExpandableCardProps {
  header: React.ReactNode;
  children: React.ReactNode;
  defaultOpen?: boolean;
  className?: string;
  contentClassName?: string;
  headerRight?: React.ReactNode;
}

/**
 * Grows and collapses in place using smooth CSS grid-row interpolation so
 * users never lose their spatial place on the page.
 */
export const ExpandableCard: React.FC<ExpandableCardProps> = ({
  header,
  children,
  defaultOpen = true,
  className = '',
  contentClassName = '',
  headerRight,
}) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <section
      className={`transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        isOpen ? 'scale-100' : 'scale-[0.992]'
      } ${className}`}
    >
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setIsOpen((o) => !o)}
          aria-expanded={isOpen}
          className="flex-1 min-w-0 flex items-center gap-2 text-left cursor-pointer rounded-xl py-1 -my-1 hover:opacity-85 transition-opacity"
        >
          <div className="flex items-center gap-2 min-w-0 flex-1">{header}</div>
          <span
            className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-black/[0.04] dark:bg-white/[0.08] text-[#8E8E93] shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{ transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)' }}
            aria-hidden="true"
          >
            <ChevronDown size={14} />
          </span>
        </button>

        {headerRight && <div className="shrink-0">{headerRight}</div>}
      </div>

      <div
        className="expandable-card-body"
        data-open={isOpen ? 'true' : 'false'}
      >
        <div className="expandable-card-inner">
          <div className={contentClassName || 'pt-3 sm:pt-4'}>{children}</div>
        </div>
      </div>
    </section>
  );
};
