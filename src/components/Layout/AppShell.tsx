import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Bell,
  Globe,
  HelpCircle,
  Home,
  Route as RouteIcon,
  User,
} from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { LANGUAGE_OPTIONS } from '../../i18n/translations';
import { useFogModeStore } from '../../store/useFogModeStore';
import { Language } from '../../types/fogMode';
import { SmartAlertToast } from '../SmartAlertToast';

interface AppShellProps {
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { alerts, settings } = useFogModeStore();
  const { t, lang, setLanguage } = useTranslation();
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const theme = (settings as any).theme || 'light';
  const themeBg =
    theme === 'night'
      ? 'bg-[#0B1120] text-[#F1F5F9]'
      : theme === 'dark'
        ? 'bg-[#18181B] text-[#F4F4F5]'
        : 'bg-[#EEF0F3] text-[#1E2022]';

  const unreadCount = alerts.filter((a) => !a.read).length;
  const isHome = location.pathname === '/';

  const navItems = [
    { to: '/', label: t.bottomNav.home, icon: Home },
    { to: '/my-journey', label: t.bottomNav.myJourney, icon: RouteIcon },
    { to: '/alerts', label: t.bottomNav.alerts, icon: Bell, badge: unreadCount },
    { to: '/settings', label: t.bottomNav.help, icon: HelpCircle },
  ];

  return (
    <div data-theme={theme} className={`min-h-screen ${themeBg} flex flex-col`}>
      {!isOnline && (
        <div
          role="status"
          aria-live="polite"
          className="bg-[#B86E00] text-white text-xs font-semibold text-center py-1.5 px-4"
        >
          Offline mode — showing cached journey & timetable data.
        </div>
      )}
      {/* Sticky Coral-to-Amber Top Header matching Reference */}
      <header className="sticky top-0 z-30 h-14 bg-gradient-to-r from-[#EB5E4C] to-[#F39848] shadow-[0_1px_4px_rgba(0,0,0,0.08)]">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          {/* Brand: Small Fog Mode text only */}
          <Link
            to="/"
            className="text-base font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            {t.brand}
          </Link>

          {/* Desktop Navigation Links */}
          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            {navItems.map((item) => {
              const active =
                item.to === '/'
                  ? location.pathname === '/'
                  : location.pathname.startsWith(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                    active
                      ? 'border-white text-white font-semibold'
                      : 'border-transparent text-white/85 hover:text-white'
                  }`}
                >
                  {item.label}
                  {item.badge ? (
                    <span className="ml-1.5 text-xs font-mono-tabular text-white font-bold">
                      ({item.badge})
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </nav>

          {/* Right Controls: Language Selector, Notifications, Profile/Settings */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div className="inline-flex items-center gap-1.5 px-2.5 h-9 rounded-lg border border-white/30 bg-white text-[#1E2022]">
              <Globe className="w-3.5 h-3.5 text-[#EB5E4C] shrink-0" />
              <select
                aria-label="Language"
                value={lang}
                onChange={(e) => setLanguage(e.target.value as Language)}
                className="bg-transparent text-xs font-medium text-[#1E2022] focus:outline-none cursor-pointer"
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.nativeLabel}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => navigate('/alerts')}
              aria-label={t.bottomNav.alerts}
              className="relative min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg border border-white/30 bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer"
            >
              <Bell className="w-4 h-4 text-white" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#1E2022] text-white text-[10px] font-bold font-mono-tabular flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => navigate('/settings')}
              aria-label={t.features.settingsHelp.title}
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg border border-white/30 bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer"
            >
              <User className="w-4 h-4 text-white" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 pb-20 md:pb-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 sm:py-7">
          {!isHome && (
            <div className="mb-4">
              <button
                type="button"
                onClick={() => {
                  if (window.history.length > 1) {
                    navigate(-1);
                  } else {
                    navigate('/');
                  }
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E73BE] hover:underline min-h-[36px] pr-2 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>{t.back}</span>
              </button>
            </div>
          )}
          {location.pathname !== '/alerts' && <SmartAlertToast />}
          {children}
        </div>
      </main>

      {/* Mobile Bottom Navigation matching Reference */}
      <nav
        aria-label="Bottom Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-[#E3E5EA] pb-safe"
      >
        <div className="grid grid-cols-4 h-14">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.to === '/'
                ? location.pathname === '/'
                : location.pathname.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium whitespace-nowrap ${
                  active ? 'text-[#EB5E4C] font-semibold' : 'text-[#8C9199]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{item.label}</span>
                {item.badge ? (
                  <span className="absolute top-1.5 right-[24%] min-w-[15px] h-[15px] px-1 rounded-full bg-[#EB5E4C] text-white text-[9px] font-bold font-mono-tabular flex items-center justify-center">
                    {item.badge}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
