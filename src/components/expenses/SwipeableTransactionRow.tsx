import React, { useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { Category, Expense } from '../../types';
import { CategoryIcon } from '../common/CategoryIcon';
import { formatCurrency, formatDateDisplay } from '../../utils/formatters';

interface SwipeableTransactionRowProps {
  expense: Expense;
  category?: Category;
  currencySymbol: string;
  onEdit: (expense: Expense) => void;
  onDelete: (expense: Expense) => void;
  isExiting?: boolean;
  isRestoring?: boolean;
}

const ACTION_WIDTH = 92;
const OPEN_THRESHOLD = 46;
const FULL_SWIPE_THRESHOLD = 165;

/**
 * Email-style swipe-left-to-delete transaction row for mobile & tablet (< lg),
 * while keeping a clean inline Delete button on laptop/desktop (lg+).
 */
export const SwipeableTransactionRow: React.FC<SwipeableTransactionRowProps> = ({
  expense,
  category,
  currencySymbol,
  onEdit,
  onDelete,
  isExiting = false,
  isRestoring = false,
}) => {
  const [translateX, setTranslateX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const startXRef = useRef(0);
  const startYRef = useRef(0);
  const initialOffsetRef = useRef(0);
  const isHorizontalLockRef = useRef<boolean | null>(null);
  const didSwipeRef = useRef(false);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    const touch = e.touches[0];
    startXRef.current = touch.clientX;
    startYRef.current = touch.clientY;
    initialOffsetRef.current = translateX;
    isHorizontalLockRef.current = null;
    didSwipeRef.current = false;
    setIsDragging(true);
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const touch = e.touches[0];
    const dx = touch.clientX - startXRef.current;
    const dy = touch.clientY - startYRef.current;

    if (isHorizontalLockRef.current === null) {
      if (Math.abs(dx) > 6 || Math.abs(dy) > 6) {
        isHorizontalLockRef.current = Math.abs(dx) > Math.abs(dy);
      } else {
        return;
      }
    }

    if (!isHorizontalLockRef.current) return;

    didSwipeRef.current = true;
    const next = Math.min(0, Math.max(-200, initialOffsetRef.current + dx));
    setTranslateX(next);
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
    if (!isHorizontalLockRef.current) return;

    if (translateX <= -FULL_SWIPE_THRESHOLD) {
      setTranslateX(0);
      onDelete(expense);
      return;
    }

    if (translateX <= -OPEN_THRESHOLD) {
      setTranslateX(-ACTION_WIDTH);
    } else {
      setTranslateX(0);
    }
  };

  const handleRowClick = () => {
    if (didSwipeRef.current) {
      didSwipeRef.current = false;
      return;
    }
    if (translateX !== 0) {
      setTranslateX(0);
      return;
    }
    onEdit(expense);
  };

  const handleDeleteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setTranslateX(0);
    onDelete(expense);
  };

  const revealProgress = Math.min(1, Math.abs(translateX) / ACTION_WIDTH);

  return (
    <div
      data-tx-id={expense.id}
      style={{ maxHeight: isExiting ? '0px' : '180px' }}
      className={`relative overflow-hidden bg-transparent ${
        isExiting ? 'row-exit-leave' : isRestoring ? 'row-restore-in' : ''
      }`}
    >
      {/* Swipe-revealed Delete Action (Mobile & Tablet only, mounted only while swiping) */}
      {translateX < 0 && (
        <div
          className="lg:hidden absolute inset-y-0 right-0 flex items-center justify-end bg-red-600"
          style={{ width: `${Math.max(ACTION_WIDTH, Math.abs(translateX))}px` }}
        >
          <button
            type="button"
            onClick={handleDeleteClick}
            className="w-full h-full min-h-[44px] flex flex-col items-center justify-center gap-0.5 bg-red-600 active:bg-red-700 text-white font-bold text-xs cursor-pointer transition-opacity"
            style={{ opacity: revealProgress > 0.12 ? 1 : 0 }}
            aria-label={`Delete expense of ${currencySymbol}${expense.amount}`}
          >
            <Trash2 size={17} />
            <span>Delete</span>
          </button>
        </div>
      )}

      {/* Foreground Row Content */}
      <div
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        onClick={handleRowClick}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onEdit(expense);
          }
        }}
        style={{
          transform: translateX !== 0 ? `translate3d(${translateX}px, 0, 0)` : undefined,
          transition: isDragging ? 'none' : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
        className="relative z-10 bg-white dark:bg-[#1C1C1E] p-3.5 sm:p-4 sm:px-6 hover:bg-slate-50/80 active:bg-slate-100/80 dark:hover:bg-white/[0.04] transition-colors flex items-center justify-between gap-3 cursor-pointer group select-none touch-pan-y will-change-transform"
      >
        {/* Left: Icon & Details */}
        <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
          <CategoryIcon category={category} size="lg" />
          <div className="min-w-0">
            <div className="font-bold text-slate-900 dark:text-white text-sm sm:text-base truncate">
              {category?.name || expense.categoryId}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 mt-0.5">
              <span className="font-medium text-slate-600 dark:text-slate-300">
                {formatDateDisplay(expense.date)}
              </span>
              {expense.paymentMethod && (
                <>
                  <span className="text-slate-300">•</span>
                  <span className="px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-white/[0.08] text-slate-600 dark:text-slate-300 font-semibold text-[10px]">
                    {expense.paymentMethod}
                  </span>
                </>
              )}
              {expense.note && (
                <>
                  <span className="text-slate-300">•</span>
                  <span className="truncate max-w-[140px] sm:max-w-[280px] text-slate-500 italic">
                    &ldquo;{expense.note}&rdquo;
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Right: Amount (+ Desktop-only Delete button separated by divider) */}
        <div className="flex items-center gap-2 sm:gap-4 shrink-0">
          <span className="text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-tight tabular-nums">
            {formatCurrency(expense.amount, currencySymbol)}
          </span>

          <div className="hidden lg:block pl-4 ml-2 border-l border-slate-200 dark:border-white/10">
            <button
              type="button"
              onClick={handleDeleteClick}
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer"
              title="Delete expense"
              aria-label={`Delete expense of ${currencySymbol}${expense.amount}`}
            >
              <Trash2 size={15} />
              <span>Delete</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
