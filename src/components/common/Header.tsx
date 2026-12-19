import React from 'react';
import { Capacitor } from '@capacitor/core';
import { useApp } from '../../context/AppContext';
import { AppLogo } from './AppLogo';
import { MorphIcon } from './MorphIcon';
import {
  Plus,
  Menu,
  X,
  Sun,
  Moon,
} from 'lucide-react';

interface HeaderProps {
  onShowLanding?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onShowLanding }) => {
  const {
    openAddExpenseModal,
    isSidebarOpen,
    toggleSidebar,
    theme,
    toggleTheme,
  } = useApp();

  const isNative = Capacitor.isNativePlatform();

  const handleToggleSidebar = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    toggleSidebar({
      left: rect.left,
      top: rect.top,
      right: rect.right,
      bottom: rect.bottom,
      width: rect.width,
      height: rect.height,
    });
  };

  return (
    <header
      className="sticky top-0 z-40 apple-glass border-b border-black/[0.06] dark:border-white/[0.08] w-full"
      style={{ paddingTop: 'var(--safe-area-top)' }}
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14 sm:h-16 gap-2">

          <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 shrink">
            <button
              id="sidebar-trigger-btn"
              onClick={handleToggleSidebar}
              className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.09] dark:hover:bg-white/[0.14] text-[#1C1C1E] dark:text-white apple-pressable shrink-0 cursor-pointer"
              aria-label="Toggle navigation menu"
              aria-haspopup="menu"
              aria-expanded={isSidebarOpen}
              aria-controls="origin-sidebar-menu"
            >
              <MorphIcon
                isSecond={isSidebarOpen}
                size={18}
                first={<Menu size={18} />}
                second={<X size={18} />}
              />
            </button>

            <button
              onClick={isNative ? undefined : onShowLanding}
              className={`min-h-[44px] px-2 sm:px-3 py-1 sm:py-1.5 rounded-full flex items-center gap-1.5 sm:gap-2 group text-left apple-pressable focus:outline-hidden min-w-0 ${
                isNative ? 'cursor-default' : 'cursor-pointer'
              }`}
              aria-label={isNative ? '1Pavala' : '1Pavala - Go to FAQ & Homepage'}
              title={isNative ? '1Pavala' : 'Go to FAQ & Homepage'}
            >
              <AppLogo size="sm" showText={false} className={`shrink-0 transition-transform ${!isNative ? 'group-hover:scale-[1.03]' : ''}`} />
              <span className="text-[15px] sm:text-[17px] font-bold tracking-tight text-[#1C1C1E] dark:text-white truncate">
                1Pavala
              </span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              onClick={(e) => toggleTheme({ x: e.clientX, y: e.clientY })}
              className="group min-w-[44px] min-h-[44px] px-3 sm:px-3.5 sm:hover:px-4 py-2.5 rounded-full flex items-center justify-center gap-0 sm:hover:gap-1.5 sm:focus-visible:gap-1.5 bg-black/[0.04] dark:bg-white/[0.08] hover:bg-black/[0.08] dark:hover:bg-white/[0.14] border border-black/[0.04] dark:border-white/[0.06] text-[#1C1C1E] dark:text-white text-xs font-semibold apple-pressable shrink-0 cursor-pointer overflow-hidden"
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
            >
              <MorphIcon
                isSecond={theme === 'dark'}
                size={16}
                first={<Moon size={16} />}
                second={<Sun size={16} />}
              />
              <span className="hidden sm:inline-block max-w-0 opacity-0 sm:group-hover:max-w-[52px] sm:group-hover:opacity-100 sm:group-focus-visible:max-w-[52px] sm:group-focus-visible:opacity-100 overflow-hidden whitespace-nowrap transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]">
                {theme === 'dark' ? 'Light' : 'Dark'}
              </span>
            </button>

            <button
              onClick={openAddExpenseModal}
              className="w-11 h-11 lg:w-auto min-w-[44px] min-h-[44px] flex items-center justify-center gap-1.5 bg-[#214B30] hover:bg-[#1A3B26] active:bg-[#132B1C] text-white text-sm font-semibold p-0 lg:px-5 lg:py-2.5 rounded-full shadow-[0_2px_10px_rgba(33,75,48,0.30)] dark:shadow-[0_2px_12px_rgba(33,75,48,0.40)] border border-white/10 apple-pressable shrink-0 whitespace-nowrap cursor-pointer"
              aria-label="Add new expense"
              title="Add new expense"
            >
              <Plus size={19} strokeWidth={2.5} className="shrink-0 lg:w-4 lg:h-4" />
              <span className="hidden lg:inline">Add Expense</span>
            </button>
          </div>

        </div>
      </div>
    </header>
  );
};
