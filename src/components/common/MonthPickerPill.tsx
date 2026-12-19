import React from 'react';
import { Calendar, ChevronDown } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getMonthLabel, getShortMonthLabel } from '../../utils/formatters';

interface MonthPickerPillProps {
  className?: string;
}

export const MonthPickerPill: React.FC<MonthPickerPillProps> = ({ className = '' }) => {
  const {
    selectedMonth,
    setSelectedMonth,
    availableMonths,
    currentMonthKey,
  } = useApp();

  return (
    <div className={`relative inline-flex items-center shrink-0 ${className}`}>
      <div className="flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full bg-black/[0.04] dark:bg-white/[0.08] hover:bg-black/[0.07] dark:hover:bg-white/[0.14] border border-black/[0.05] dark:border-white/[0.08] text-[#1C1C1E] dark:text-white transition-all duration-150 pointer-events-none select-none shadow-2xs">
        <Calendar size={12} className="text-[#214B30] dark:text-[#34C759] shrink-0" />
        <span className="text-[11px] sm:text-xs font-bold tracking-tight whitespace-nowrap">
          <span className="sm:hidden">{getShortMonthLabel(selectedMonth)}</span>
          <span className="hidden sm:inline">
            {getMonthLabel(selectedMonth)} {selectedMonth === currentMonthKey ? '• Current' : ''}
          </span>
        </span>
        <ChevronDown size={11} className="text-[#8E8E93] shrink-0 ml-0.5" />
      </div>

      <select
        value={selectedMonth}
        onChange={(e) => setSelectedMonth(e.target.value)}
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        title="Change Month"
        aria-label="Change month"
      >
        {availableMonths.map((m) => (
          <option key={m} value={m}>
            {getMonthLabel(m)} {m === currentMonthKey ? '• Current' : ''}
          </option>
        ))}
      </select>
    </div>
  );
};
