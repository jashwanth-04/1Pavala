import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { CategoryIcon } from '../common/CategoryIcon';
import { MonthPickerPill } from '../common/MonthPickerPill';
import { ScrollReveal, ScrollCountUp } from '../common/ScrollReveal';
import {
  formatCurrency,
  formatDateDisplay,
  getMonthLabel,
  getPreviousMonthKey,
} from '../../utils/formatters';
import { aggregateCategoryTotals } from '../../services/finance';
import {
  TrendingUp,
  Award,
  ArrowUpRight,
  ArrowDownRight,
  FileSpreadsheet,
  Printer,
  Loader2,
} from 'lucide-react';

export const MonthlySummaryView: React.FC = () => {
  const {
    selectedMonth,
    currentMonthStats,
    settings,
    expenses,
    categoryMap,
    exportData,
  } = useApp();

  const prevMonthKey = getPreviousMonthKey(selectedMonth);
  const monthExpenses = expenses.filter((e) => e.date.startsWith(selectedMonth));

  const categoryRanking = React.useMemo(() => {
    return aggregateCategoryTotals(monthExpenses, categoryMap, currentMonthStats.totalSpent);
  }, [monthExpenses, currentMonthStats.totalSpent, categoryMap]);

  const [isExporting, setIsExporting] = useState(false);

  const handlePrint = () => {
    window.print();
  };

  const handleExportCsv = () => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      exportData('csv');
    } finally {
      setTimeout(() => setIsExporting(false), 350);
    }
  };

  return (
    <div className="space-y-6">
      {/* Title left, compact stacked buttons right (matching Transaction History) */}
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight min-w-0">
          Monthly Financial Summary
        </h2>

        <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-1.5 sm:gap-2 shrink-0 w-[152px] sm:w-[164px] lg:w-auto">
          <div className="w-full lg:w-auto [&>div]:w-full lg:[&>div]:w-auto [&>div>div]:w-full [&>div>div]:h-9 [&>div>div]:py-0 [&>div>div]:px-3 [&>div>div]:justify-center">
            <MonthPickerPill />
          </div>
          <button
            onClick={handlePrint}
            className="w-full lg:w-auto h-9 flex items-center justify-center gap-1.5 px-3 sm:px-4 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-full border border-slate-200 shadow-xs transition-colors whitespace-nowrap cursor-pointer"
          >
            <Printer size={13} />
            <span>Print Report</span>
          </button>
          <button
            onClick={handleExportCsv}
            disabled={isExporting || expenses.length === 0}
            aria-busy={isExporting}
            className="w-full lg:w-auto h-9 flex items-center justify-center gap-1.5 px-3 sm:px-4 bg-brand-50 hover:bg-brand-100 text-brand-700 text-xs font-semibold rounded-full border border-brand-200 shadow-xs transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            title={expenses.length === 0 ? 'Add at least one expense before exporting' : 'Download CSV'}
          >
            {isExporting ? (
              <>
                <Loader2 size={13} className="animate-spin shrink-0" />
                <span>Exporting...</span>
              </>
            ) : (
              <>
                <FileSpreadsheet size={13} />
                <span>Export CSV</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main KPI Stats Card */}
      <ScrollReveal variant="zoom-mask">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl shadow-xs border border-slate-200/80">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
            Total Spending
          </p>
          <p className="text-2xl font-black text-slate-900 mt-1">
            <ScrollCountUp
              value={currentMonthStats.totalSpent}
              formatter={(v) => formatCurrency(Number(v.toFixed(2)), settings.currencySymbol)}
            />
          </p>
          <div className="flex items-center gap-1 mt-1 text-xs">
            {currentMonthStats.monthOverMonthDiff > 0 ? (
              <span className="text-red-600 font-semibold flex items-center">
                <ArrowUpRight size={14} /> +
                {formatCurrency(currentMonthStats.monthOverMonthDiff, settings.currencySymbol)}
              </span>
            ) : currentMonthStats.monthOverMonthDiff < 0 ? (
              <span className="text-emerald-600 font-semibold flex items-center">
                <ArrowDownRight size={14} />
                {formatCurrency(currentMonthStats.monthOverMonthDiff, settings.currencySymbol)}
              </span>
            ) : (
              <span className="text-slate-400">Same as last mo</span>
            )}
            <span className="text-slate-400 text-[10px]">vs prev mo</span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl shadow-xs border border-slate-200/80">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
            Transactions
          </p>
          <p className="text-2xl font-black text-slate-900 mt-1">
            <ScrollCountUp
              value={currentMonthStats.expenseCount}
              formatter={(v) => String(Math.round(v))}
            />
          </p>
          <p className="text-xs text-slate-400 mt-1">
            Avg{' '}
            <span className="font-bold text-slate-700">
              {formatCurrency(currentMonthStats.averageExpense, settings.currencySymbol)}
            </span>{' '}
            / expense
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl shadow-xs border border-slate-200/80">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
            Budget vs Actual
          </p>
          <p
            className={`text-2xl font-black mt-1 ${
              currentMonthStats.remainingBudget >= 0 ? 'text-emerald-600' : 'text-red-600'
            }`}
          >
            {currentMonthStats.budgetPercentage}%
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {currentMonthStats.remainingBudget >= 0
              ? `${formatCurrency(currentMonthStats.remainingBudget, settings.currencySymbol)} under limit`
              : `${formatCurrency(Math.abs(currentMonthStats.remainingBudget), settings.currencySymbol)} over limit`}
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl shadow-xs border border-slate-200/80">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
            Lead Category
          </p>
          <p className="text-2xl font-black text-slate-900 mt-1 truncate">
            {currentMonthStats.highestCategory
              ? currentMonthStats.highestCategory.category.name
              : '—'}
          </p>
          <p className="text-xs text-slate-400 mt-1">
            {currentMonthStats.highestCategory
              ? `${formatCurrency(currentMonthStats.highestCategory.amount, settings.currencySymbol)} (${currentMonthStats.highestCategory.percentage}%)`
              : 'No expenses'}
          </p>
        </div>
      </div>
      </ScrollReveal>

      {/* Highlights: Largest Expense & Month-Over-Month Comparison */}
      <ScrollReveal variant="mask-reveal" delayMs={60}>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Largest Single Expense Card */}
        <div className="bg-white rounded-2xl p-6 shadow-xs border border-slate-200/80 flex flex-col justify-between">
          <div className="flex items-center gap-2 mb-4">
            <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
              <Award size={18} />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                Largest Single Purchase
              </h3>
              <p className="text-xs text-slate-500">Highest individual expense this month</p>
            </div>
          </div>

          {currentMonthStats.largestExpense ? (
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <CategoryIcon
                  category={categoryMap.get(currentMonthStats.largestExpense.categoryId)}
                  size="lg"
                />
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {categoryMap.get(currentMonthStats.largestExpense.categoryId)?.name ||
                      currentMonthStats.largestExpense.categoryId}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {formatDateDisplay(currentMonthStats.largestExpense.date)}
                    {currentMonthStats.largestExpense.paymentMethod &&
                      ` • ${currentMonthStats.largestExpense.paymentMethod}`}
                  </p>
                  {currentMonthStats.largestExpense.note && (
                    <p className="text-xs text-slate-400 italic mt-0.5">
                      "{currentMonthStats.largestExpense.note}"
                    </p>
                  )}
                </div>
              </div>

              <div className="text-right">
                <span className="text-xl font-extrabold text-slate-900">
                  {formatCurrency(
                    currentMonthStats.largestExpense.amount,
                    settings.currencySymbol
                  )}
                </span>
                <p className="text-[10px] text-slate-400 mt-0.5">Single item</p>
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-400 italic py-6 text-center">
              No transactions recorded for this month.
            </p>
          )}

          <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Average transaction size:</span>
            <span className="font-bold text-slate-800">
              {formatCurrency(currentMonthStats.averageExpense, settings.currencySymbol)}
            </span>
          </div>
        </div>

        {/* Previous Month Delta Card */}
        <div className="bg-white rounded-2xl p-6 shadow-xs border border-slate-200/80 flex flex-col justify-between">
          <div className="flex items-center gap-2 mb-4">
            <div className="p-2 rounded-xl bg-brand-50 text-brand-600">
              <TrendingUp size={18} />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                Month-over-Month Delta
              </h3>
              <p className="text-xs text-slate-500">
                Direct variance vs {getMonthLabel(prevMonthKey)}
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl text-xs sm:text-sm">
              <span className="text-slate-600 font-medium">Previous Month Total:</span>
              <span className="font-bold text-slate-800">
                {formatCurrency(currentMonthStats.prevMonthSpent, settings.currencySymbol)}
              </span>
            </div>

            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl text-xs sm:text-sm">
              <span className="text-slate-600 font-medium">Current Month Total:</span>
              <span className="font-extrabold text-slate-900">
                {formatCurrency(currentMonthStats.totalSpent, settings.currencySymbol)}
              </span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl text-xs sm:text-sm font-bold border border-slate-200 bg-white">
              <span className="text-slate-700">Net Difference:</span>
              <span
                className={
                  currentMonthStats.monthOverMonthDiff > 0
                    ? 'text-red-600'
                    : currentMonthStats.monthOverMonthDiff < 0
                    ? 'text-emerald-600'
                    : 'text-slate-600'
                }
              >
                {currentMonthStats.monthOverMonthDiff > 0 ? '+' : ''}
                {formatCurrency(
                  currentMonthStats.monthOverMonthDiff,
                  settings.currencySymbol
                )}{' '}
                {currentMonthStats.monthOverMonthPercentChange !== null &&
                  `(${currentMonthStats.monthOverMonthPercentChange > 0 ? '+' : ''}${
                    currentMonthStats.monthOverMonthPercentChange
                  }%)`}
              </span>
            </div>
          </div>

          <div className="mt-4 pt-3 text-[11px] text-slate-400">
            Calculated automatically from stored transaction records.
          </div>
        </div>
      </div>
      </ScrollReveal>

      {/* Category breakdown table */}
      <ScrollReveal variant="zoom-out" delayMs={100}>
      <div className="bg-white rounded-2xl p-6 shadow-xs border border-slate-200/80">
        <h3 className="text-base font-bold text-slate-900 mb-1">Category Expenditure Audit</h3>
        <p className="text-xs text-slate-500 mb-4">
          All categories sorted by highest expenditure
        </p>

        {categoryRanking.length === 0 ? (
          <p className="text-xs text-slate-400 italic py-6 text-center">
            No category expenditures recorded.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 uppercase tracking-wider text-[11px]">
                  <th className="pb-3 font-semibold">Category</th>
                  <th className="pb-3 font-semibold text-center">Count</th>
                  <th className="pb-3 font-semibold text-right">Share</th>
                  <th className="pb-3 font-semibold text-right">Total Spent</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {categoryRanking.map((item) => (
                  <tr key={item.category.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3">
                      <div className="flex items-center gap-2.5">
                        <CategoryIcon category={item.category} size="sm" />
                        <span className="font-bold text-slate-900">{item.category.name}</span>
                      </div>
                    </td>
                    <td className="py-3 text-center text-slate-500 font-medium">
                      {item.count} {item.count === 1 ? 'item' : 'items'}
                    </td>
                    <td className="py-3 text-right">
                      <span className="font-semibold text-slate-600">{item.percentage}%</span>
                    </td>
                    <td className="py-3 text-right font-black text-slate-900">
                      {formatCurrency(item.amount, settings.currencySymbol)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      </ScrollReveal>
    </div>
  );
};
