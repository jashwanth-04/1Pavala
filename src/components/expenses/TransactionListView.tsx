import React, { useState, useMemo, useRef, useLayoutEffect, useCallback } from 'react';
import { useApp } from '../../context/AppContext';
import { CategoryIcon } from '../common/CategoryIcon';
import { SwipeableTransactionRow } from './SwipeableTransactionRow';
import { ScrollReveal, ScrollCountUp } from '../common/ScrollReveal';
import { formatCurrency, getMonthLabel } from '../../utils/formatters';
import { PAYMENT_METHODS } from '../../constants/categories';
import {
  Search,
  Filter,
  ArrowUpDown,
  Plus,
  Download,
  Receipt,
  X,
  Loader2,
} from 'lucide-react';
import { Expense, SortField, SortOrder } from '../../types';

export const TransactionListView: React.FC = () => {
  const {
    expenses,
    categories,
    categoryMap,
    settings,
    openAddExpenseModal,
    openEditExpenseModal,
    deleteExpense,
    exportData,
    availableMonths,
    currentMonthKey,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedMonth, setSelectedMonth] = useState<string>(currentMonthKey);
  const [selectedMethod, setSelectedMethod] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<SortField>('date');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [isExporting, setIsExporting] = useState(false);
  const [exitingIds, setExitingIds] = useState<Set<string>>(() => new Set());
  const [restoringIds, setRestoringIds] = useState<Set<string>>(() => new Set());

  const listRef = useRef<HTMLDivElement>(null);
  const prevTopsRef = useRef<Map<string, number>>(new Map());

  const capturePositions = useCallback(() => {
    const container = listRef.current;
    if (!container) return;
    const next = new Map<string, number>();
    container.querySelectorAll<HTMLElement>('[data-tx-id]').forEach((el) => {
      const id = el.dataset.txId;
      if (id) next.set(id, el.getBoundingClientRect().top);
    });
    prevTopsRef.current = next;
  }, []);

  const handleAnimatedDelete = useCallback(
    (target: Expense) => {
      setExitingIds((prev) => {
        const next = new Set(prev);
        next.add(target.id);
        return next;
      });
      window.setTimeout(() => {
        deleteExpense(target.id, {
          onUndo: () => {
            setRestoringIds((prev) => {
              const next = new Set(prev);
              next.add(target.id);
              return next;
            });
            window.setTimeout(() => {
              setRestoringIds((prev) => {
                const next = new Set(prev);
                next.delete(target.id);
                return next;
              });
            }, 420);
          },
        });
        setExitingIds((prev) => {
          const next = new Set(prev);
          next.delete(target.id);
          return next;
        });
      }, 240);
    },
    [deleteExpense]
  );

  const handleExportCsv = () => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      exportData('csv');
    } finally {
      setTimeout(() => setIsExporting(false), 350);
    }
  };

  // Filter & Sort
  const filteredExpenses = useMemo(() => {
    return expenses.filter((exp) => {
      // Month
      if (selectedMonth !== 'ALL' && !exp.date.startsWith(selectedMonth)) {
        return false;
      }
      // Category
      if (selectedCategory !== 'ALL' && exp.categoryId !== selectedCategory) {
        return false;
      }
      // Payment Method
      if (selectedMethod !== 'ALL' && exp.paymentMethod !== selectedMethod) {
        return false;
      }
      // Search Note or Category Name
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const catName = categoryMap.get(exp.categoryId)?.name?.toLowerCase() || '';
        const note = (exp.note || '').toLowerCase();
        const method = (exp.paymentMethod || '').toLowerCase();
        if (!catName.includes(q) && !note.includes(q) && !method.includes(q)) {
          return false;
        }
      }
      return true;
    }).sort((a, b) => {
      if (sortBy === 'date') {
        const timeA = new Date(a.date).getTime();
        const timeB = new Date(b.date).getTime();
        return sortOrder === 'asc' ? timeA - timeB : timeB - timeA;
      } else if (sortBy === 'amount') {
        return sortOrder === 'asc' ? a.amount - b.amount : b.amount - a.amount;
      } else if (sortBy === 'category') {
        const catA = categoryMap.get(a.categoryId)?.name || '';
        const catB = categoryMap.get(b.categoryId)?.name || '';
        return sortOrder === 'asc' ? catA.localeCompare(catB) : catB.localeCompare(catA);
      }
      return 0;
    });
  }, [expenses, selectedMonth, selectedCategory, selectedMethod, searchQuery, sortBy, sortOrder, categoryMap]);

  const totalFilteredAmount = useMemo(() => {
    return Number(filteredExpenses.reduce((sum, e) => sum + e.amount, 0).toFixed(2));
  }, [filteredExpenses]);

  const hasActiveFilters =
    searchQuery !== '' || selectedCategory !== 'ALL' || selectedMonth !== currentMonthKey || selectedMethod !== 'ALL';

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('ALL');
    setSelectedMonth(currentMonthKey);
    setSelectedMethod('ALL');
  };

  const toggleSort = (field: SortField) => {
    capturePositions();
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
  };

  // FLIP animation: smoothly glide rows when sort order changes
  useLayoutEffect(() => {
    const container = listRef.current;
    const prevTops = prevTopsRef.current;
    if (!container || prevTops.size === 0) return;

    const nodes = container.querySelectorAll<HTMLElement>('[data-tx-id]');
    const animating: HTMLElement[] = [];

    nodes.forEach((el) => {
      const id = el.dataset.txId;
      if (!id) return;
      const oldTop = prevTops.get(id);
      if (oldTop === undefined) return;
      const newTop = el.getBoundingClientRect().top;
      const deltaY = oldTop - newTop;
      if (Math.abs(deltaY) < 1) return;

      el.style.transition = 'none';
      el.style.transform = `translate3d(0, ${deltaY}px, 0)`;
      animating.push(el);
    });

    if (animating.length > 0) {
      // Force reflow once so browsers commit the inverted start transform
      container.getBoundingClientRect();
      animating.forEach((el) => {
        el.style.transition = 'transform 340ms cubic-bezier(0.22, 1, 0.36, 1)';
        el.style.transform = 'translate3d(0, 0, 0)';
      });
      window.setTimeout(() => {
        animating.forEach((el) => {
          el.style.transition = '';
          el.style.transform = '';
        });
      }, 360);
    }

    prevTopsRef.current = new Map();
  }, [filteredExpenses, sortBy, sortOrder]);

  return (
    <div className="space-y-6">
      {/* Header & Actions */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            Transaction History
          </h2>
        </div>

        <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-1.5 sm:gap-2 shrink-0 w-[152px] sm:w-[164px] lg:w-auto">
          <button
            onClick={handleExportCsv}
            disabled={isExporting || expenses.length === 0}
            aria-busy={isExporting}
            className="w-full lg:w-auto h-9 flex items-center justify-center gap-1.5 px-3 sm:px-4 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-full border border-slate-200 shadow-xs transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            title={expenses.length === 0 ? 'Add at least one expense before exporting' : 'Download CSV'}
          >
            {isExporting ? (
              <>
                <Loader2 size={13} className="animate-spin shrink-0" />
                <span>Exporting...</span>
              </>
            ) : (
              <>
                <Download size={13} />
                <span>Export CSV</span>
              </>
            )}
          </button>
          <button
            onClick={openAddExpenseModal}
            className="w-full lg:w-auto h-9 flex items-center justify-center gap-1.5 bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold px-3 sm:px-4 rounded-full shadow-sm shadow-brand-600/25 transition-all whitespace-nowrap cursor-pointer"
          >
            <Plus size={14} strokeWidth={2.5} />
            <span>Add Expense</span>
          </button>
        </div>
      </div>
      {expenses.length === 0 && (
        <p className="text-xs text-[#8E8E93] dark:text-[#AEAEB2] -mt-4 text-right">
          Export CSV is disabled until you record at least one expense.
        </p>
      )}

      {/* Filter and Search Bar Card */}
      <div className="bg-white rounded-2xl p-3.5 sm:p-5 shadow-xs border border-slate-200/80 space-y-3 sm:space-y-4">
        {/* Search box - full width */}
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search note, category..."
            className="w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-brand-100 focus:border-brand-500"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-0 top-1/2 -translate-y-1/2 w-11 h-11 min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-400 hover:text-slate-600 cursor-pointer"
              aria-label="Clear search"
            >
              <X size={16} />
            </button>
          )}
        </div>

        {/* 3 Filters placed beside each other in a line */}
        <div className="grid grid-cols-3 gap-2">
          {/* Month selector filter */}
          <div>
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="w-full px-2 sm:px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-700 font-medium focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-brand-100 focus:border-brand-500 cursor-pointer truncate"
            >
              <option value="ALL">All Months</option>
              {availableMonths.map((m) => (
                <option key={m} value={m}>
                  {getMonthLabel(m)} {m === currentMonthKey ? '• Current' : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Category filter */}
          <div className="flex flex-col items-center">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full px-2 sm:px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-700 font-medium focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-brand-100 focus:border-brand-500 cursor-pointer truncate"
            >
              <option value="ALL">Category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-1 text-[11px] font-semibold text-brand-700 dark:text-[#34C759] hover:underline cursor-pointer whitespace-nowrap"
              >
                Clear Filters
              </button>
            )}
          </div>

          {/* Payment method filter */}
          <div>
            <select
              value={selectedMethod}
              onChange={(e) => setSelectedMethod(e.target.value)}
              className="w-full px-2 sm:px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-700 font-medium focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-brand-100 focus:border-brand-500 cursor-pointer truncate"
            >
              <option value="ALL">Payment</option>
              {PAYMENT_METHODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Active Filter stats and Sort buttons - Swapped order */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-3 border-t border-slate-100 text-xs">
          {/* Sort toggles (First) */}
          <div className="flex items-center gap-1.5 text-slate-500 overflow-x-auto pb-0.5 sm:pb-0">
            <span className="mr-1 text-[11px] uppercase tracking-wider font-semibold text-slate-400 shrink-0">
              Sort by:
            </span>
            <button
              onClick={() => toggleSort('date')}
              className={`min-h-[44px] px-5 py-2.5 rounded-xl font-medium transition-colors cursor-pointer whitespace-nowrap ${
                sortBy === 'date'
                  ? 'bg-[#214B30] text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-white/[0.08] text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/[0.12]'
              }`}
            >
              Date {sortBy === 'date' && (sortOrder === 'asc' ? '↑' : '↓')}
            </button>
            <button
              onClick={() => toggleSort('amount')}
              className={`min-h-[44px] px-5 py-2.5 rounded-xl font-medium transition-colors cursor-pointer whitespace-nowrap ${
                sortBy === 'amount'
                  ? 'bg-[#214B30] text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-white/[0.08] text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/[0.12]'
              }`}
            >
              Amount {sortBy === 'amount' && (sortOrder === 'asc' ? '↑' : '↓')}
            </button>
            <button
              onClick={() => toggleSort('category')}
              className={`min-h-[44px] px-5 py-2.5 rounded-xl font-medium transition-colors cursor-pointer whitespace-nowrap ${
                sortBy === 'category'
                  ? 'bg-[#214B30] text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-white/[0.08] text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/[0.12]'
              }`}
            >
              Category {sortBy === 'category' && (sortOrder === 'asc' ? '↑' : '↓')}
            </button>
          </div>
        </div>
      </div>

      {/* Dedicated Summary Bar right above transactions */}
      <ScrollReveal variant="mask-reveal">
        <div className="bg-white dark:bg-[#1C1C1E] rounded-2xl px-4 sm:px-6 py-3.5 sm:py-4 shadow-xs border border-slate-200/80 dark:border-white/[0.08] flex items-center justify-between gap-3">
          <div className="flex items-baseline gap-2 min-w-0">
            <span className="text-xs sm:text-sm font-semibold text-slate-500 dark:text-[#8E8E93] uppercase tracking-wider">
              Transactions:
            </span>
            <ScrollCountUp
              value={filteredExpenses.length}
              formatter={(v) => String(Math.round(v))}
              className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white"
            />
          </div>

          <div className="flex items-baseline gap-2 shrink-0">
            <span className="text-xs sm:text-sm font-semibold text-slate-500 dark:text-[#8E8E93] uppercase tracking-wider">
              Total:
            </span>
            <ScrollCountUp
              value={totalFilteredAmount}
              formatter={(v) => formatCurrency(Number(v.toFixed(2)), settings.currencySymbol)}
              className="text-lg sm:text-xl font-extrabold text-[#214B30] dark:text-[#34C759]"
            />
          </div>
        </div>
        <p className="lg:hidden text-[11px] text-[#8E8E93] text-right mt-1.5 pr-1">
          Swipe any transaction left to delete
        </p>
      </ScrollReveal>

      {/* Transaction List */}
      <ScrollReveal variant="zoom-mask">
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200/80 overflow-hidden">
        {filteredExpenses.length === 0 ? (
          <div className="py-14 px-4 text-center flex flex-col items-center">
            <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 mb-3">
              <Receipt size={28} />
            </div>
            <h3 className="text-base font-bold text-slate-800">No expenses found</h3>
            <p className="text-xs text-slate-400 mt-1 max-w-sm">
              {hasActiveFilters
                ? 'Try adjusting your search query, month, or category filters.'
                : 'Get started by recording your first transaction.'}
            </p>
            {hasActiveFilters ? (
              <button
                onClick={resetFilters}
                className="mt-4 min-h-[44px] px-5 py-2.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl cursor-pointer"
              >
                Reset Filters
              </button>
            ) : (
              <button
                onClick={openAddExpenseModal}
                className="mt-4 min-h-[44px] flex items-center gap-1.5 px-5 py-2.5 text-xs font-bold bg-brand-600 hover:bg-brand-700 text-white rounded-xl shadow-xs cursor-pointer"
              >
                <Plus size={16} />
                <span>Add First Expense</span>
              </button>
            )}
          </div>
        ) : (
          <div ref={listRef} className="divide-y divide-slate-100 dark:divide-white/[0.06]">
            {filteredExpenses.map((exp) => (
              <SwipeableTransactionRow
                key={exp.id}
                expense={exp}
                category={categoryMap.get(exp.categoryId)}
                currencySymbol={settings.currencySymbol}
                onEdit={openEditExpenseModal}
                onDelete={handleAnimatedDelete}
                isExiting={exitingIds.has(exp.id)}
                isRestoring={restoringIds.has(exp.id)}
              />
            ))}
          </div>
        )}
      </div>
      </ScrollReveal>
    </div>
  );
};
