import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Capacitor } from '@capacitor/core';
import { useApp } from '../../context/AppContext';
import { ActiveTab } from '../../types';
import { AppLogo } from './AppLogo';
import { APP_NAV_ITEMS } from '../../constants/navigation';
import {
  Home,
  ReceiptText,
  PieChart,
  Target,
  CalendarDays,
  Settings,
  X,
  ShieldCheck,
  HelpCircle,
  LucideIcon,
} from 'lucide-react';

const NAV_ICON_MAP: Record<string, LucideIcon> = {
  Home,
  ReceiptText,
  PieChart,
  Target,
  CalendarDays,
  Settings,
};

interface SidebarProps {
  onShowLanding?: () => void;
}

interface MenuLayout {
  left: number;
  top: number;
  width: number;
  maxHeight: number;
  originX: number;
  originY: number;
}

const VIEWPORT_MARGIN = 12;
const TRIGGER_GAP = 8;

export const Sidebar: React.FC<SidebarProps> = ({ onShowLanding }) => {
  const { activeTab, setActiveTab, isSidebarOpen, sidebarOrigin, closeSidebar } = useApp();
  const menuRef = useRef<HTMLDivElement>(null);
  const [menuLayout, setMenuLayout] = useState<MenuLayout>({
    left: VIEWPORT_MARGIN,
    top: 68,
    width: 288,
    maxHeight: 560,
    originX: 22,
    originY: -22,
  });

  const computeLayout = useCallback(() => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const desiredWidth = vw < 420 ? Math.min(300, vw - VIEWPORT_MARGIN * 2) : 296;

    // Fallback to top-left header button position if origin rect wasn't captured
    const rect = sidebarOrigin ?? {
      left: VIEWPORT_MARGIN,
      top: VIEWPORT_MARGIN,
      right: VIEWPORT_MARGIN + 44,
      bottom: VIEWPORT_MARGIN + 44,
      width: 44,
      height: 44,
    };

    const triggerCenterX = rect.left + rect.width / 2;
    const triggerCenterY = rect.top + rect.height / 2;

    // Anchor leading edge with trigger button, clamped inside viewport margins
    let left = rect.left;
    if (left + desiredWidth > vw - VIEWPORT_MARGIN) {
      left = vw - VIEWPORT_MARGIN - desiredWidth;
    }
    if (left < VIEWPORT_MARGIN) {
      left = VIEWPORT_MARGIN;
    }

    // Place menu cleanly below the trigger button
    const top = Math.max(VIEWPORT_MARGIN, rect.bottom + TRIGGER_GAP);
    const maxHeight = Math.max(260, vh - top - VIEWPORT_MARGIN);

    // Transform origin points directly to the center of the trigger button
    const originX = triggerCenterX - left;
    const originY = triggerCenterY - top;

    setMenuLayout({
      left,
      top,
      width: desiredWidth,
      maxHeight,
      originX,
      originY,
    });
  }, [sidebarOrigin]);

  useEffect(() => {
    if (!isSidebarOpen) return;
    computeLayout();
    window.addEventListener('resize', computeLayout);
    window.addEventListener('orientationchange', computeLayout);
    return () => {
      window.removeEventListener('resize', computeLayout);
      window.removeEventListener('orientationchange', computeLayout);
    };
  }, [isSidebarOpen, computeLayout]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isSidebarOpen) {
        closeSidebar();
        const trigger = document.getElementById('sidebar-trigger-btn');
        trigger?.focus();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isSidebarOpen, closeSidebar]);

  useEffect(() => {
    if (isSidebarOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isSidebarOpen]);

  const handleClose = () => {
    closeSidebar();
    const trigger = document.getElementById('sidebar-trigger-btn');
    trigger?.focus();
  };

  const handleNavClick = (tab: ActiveTab) => {
    setActiveTab(tab);
    closeSidebar();
  };

  const handleFaqClick = () => {
    closeSidebar();
    if (onShowLanding) {
      onShowLanding();
      requestAnimationFrame(() => {
        const el = document.getElementById('faq');
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      });
    }
  };

  return (
    <>
      {/* Subtle scrim so background content stays softly visible beneath the glass menu */}
      <div
        className={`fixed inset-0 z-50 bg-black/20 dark:bg-black/45 backdrop-blur-[1.5px] transition-opacity duration-200 ${
          isSidebarOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        onClick={handleClose}
        aria-hidden="true"
      />

      {/* Origin-Aware Floating Liquid Glass Menu */}
      <aside
        id="origin-sidebar-menu"
        ref={menuRef}
        role="menu"
        aria-label="Navigation menu"
        aria-hidden={!isSidebarOpen}
        style={{
          left: `${menuLayout.left}px`,
          top: `${menuLayout.top}px`,
          width: `${menuLayout.width}px`,
          maxHeight: `${menuLayout.maxHeight}px`,
          transformOrigin: `${menuLayout.originX}px ${menuLayout.originY}px`,
          paddingBottom: 'min(var(--safe-area-bottom, 0px), 12px)',
        }}
        className={`origin-aware-menu fixed z-50 flex flex-col rounded-[24px] overflow-hidden
          border border-black/[0.08] dark:border-white/[0.14]
          shadow-[0_20px_50px_-10px_rgba(0,0,0,0.22),0_4px_14px_rgba(0,0,0,0.08)]
          dark:shadow-[0_24px_60px_-12px_rgba(0,0,0,0.75),0_4px_16px_rgba(0,0,0,0.4)]
          ${
            isSidebarOpen
              ? 'origin-aware-menu-open pointer-events-auto'
              : 'origin-aware-menu-closed pointer-events-none'
          }`}
      >
        {/* Menu Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-black/[0.06] dark:border-white/[0.08] shrink-0">
          <AppLogo size="sm" showText={true} subtitle="Personal Finance" />

          <button
            type="button"
            onClick={handleClose}
            tabIndex={isSidebarOpen ? 0 : -1}
            className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-black/[0.05] dark:bg-white/[0.1] hover:bg-black/[0.1] dark:hover:bg-white/[0.16] flex items-center justify-center text-[#8E8E93] hover:text-[#1C1C1E] dark:hover:text-white transition-colors apple-pressable cursor-pointer"
            aria-label="Close navigation menu"
          >
            <X size={18} />
          </button>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 overflow-y-auto no-scrollbar p-2 space-y-1" aria-label="Main navigation">
          {APP_NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            const IconComponent = NAV_ICON_MAP[item.iconName] || Home;
            return (
              <button
                key={item.id}
                type="button"
                role="menuitem"
                tabIndex={isSidebarOpen ? 0 : -1}
                onClick={() => handleNavClick(item.id)}
                className={`w-full min-h-[44px] flex items-center gap-3 px-4 py-2.5 rounded-[16px] text-left transition-all duration-150 apple-pressable group cursor-pointer ${
                  isActive
                    ? 'bg-[#214B30] text-white shadow-[0_3px_12px_rgba(33,75,48,0.28)] border border-white/10'
                    : 'text-[#1C1C1E] dark:text-white hover:bg-black/[0.05] dark:hover:bg-white/[0.08]'
                }`}
                aria-current={isActive ? 'page' : undefined}
              >
                <span
                  className={`flex-shrink-0 transition-colors ${
                    isActive
                      ? 'text-white'
                      : 'text-[#8E8E93] group-hover:text-[#1C1C1E] dark:group-hover:text-white'
                  }`}
                >
                  <IconComponent size={19} />
                </span>

                <div className="flex flex-col min-w-0">
                  <span className={`text-[14px] font-semibold leading-tight ${isActive ? 'text-white' : ''}`}>
                    {item.label}
                  </span>
                  <span
                    className={`text-[11px] leading-tight mt-0.5 truncate ${
                      isActive ? 'text-emerald-100/85' : 'text-[#8E8E93]'
                    }`}
                  >
                    {item.description}
                  </span>
                </div>
              </button>
            );
          })}

          {!Capacitor.isNativePlatform() && (
            <div className="pt-1.5 mt-1.5 border-t border-black/[0.06] dark:border-white/[0.08]">
              <button
                type="button"
                role="menuitem"
                tabIndex={isSidebarOpen ? 0 : -1}
                onClick={handleFaqClick}
                className="w-full min-h-[44px] flex items-center gap-3 px-4 py-2.5 rounded-[16px] text-left transition-all duration-150 apple-pressable group text-[#1C1C1E] dark:text-white hover:bg-black/[0.05] dark:hover:bg-white/[0.08] cursor-pointer"
              >
                <span className="flex-shrink-0 text-[#214B30] dark:text-[#34C759]">
                  <HelpCircle size={19} />
                </span>
                <div className="flex flex-col min-w-0">
                  <span className="text-[14px] font-semibold leading-tight">
                    FAQ &amp; Product Guide
                  </span>
                  <span className="text-[11px] leading-tight mt-0.5 text-[#8E8E93] dark:text-[#AEAEB2]">
                    How to download &amp; use
                  </span>
                </div>
              </button>
            </div>
          )}
        </nav>

        {/* Quiet Metadata Footer */}
        <div className="px-4 py-3 border-t border-black/[0.06] dark:border-white/[0.08] shrink-0">
          <div className="flex items-center gap-2 text-[11px] text-[#8E8E93]">
            <ShieldCheck size={14} className="text-emerald-500 flex-shrink-0" />
            <span className="font-medium truncate">100% Private &amp; On-Device Storage</span>
          </div>
          <div className="flex items-center justify-between text-[10px] text-[#8E8E93] mt-1">
            <span>Data never leaves this device</span>
            <span className="font-semibold text-[#1C1C1E] dark:text-white">By JK</span>
          </div>
        </div>
      </aside>
    </>
  );
};
