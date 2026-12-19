import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowLeft,
  Bell,
  Globe,
  Grid,
  Heart,
  Home,
  Route as RouteIcon,
  Settings,
} from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { LANGUAGE_OPTIONS } from '../../i18n/translations';
import { useFogModeStore } from '../../store/useFogModeStore';
import { Language } from '../../types/fogMode';
import { FogModeLogo } from '../FogModeLogo';
import { RailSewakWidget } from '../RailSewakWidget';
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

  const theme = settings.theme || 'light';
  const unreadCount = alerts.filter((a) => !a.read).length;
  const isHome = location.pathname === '/';

  const desktopNav = [
    { to: '/', label: 'Home' },
    { to: '/trains', label: 'Find Trains' },
    { to: '/my-journey', label: 'My Journeys' },
    { to: '/protection', label: 'Train Status' },
    { to: '/features', label: 'Features' },
    { to: '/about', label: 'About' },
  ];

  const mobileNav = [
    { to: '/', label: t.bottomNav.home, icon: Home },
    { to: '/my-journey', label: 'Journeys', icon: RouteIcon },
    { to: '/protection', label: 'Status', icon: Activity },
    { to: '/features', label: 'Tools', icon: Grid },
    { to: '/alerts', label: t.bottomNav.alerts, icon: Bell, badge: unreadCount },
  ];

  const isRouteActive = (to: string) =>
    to === '/' ? location.pathname === '/' : location.pathname.startsWith(to);

  return (
    <div
      data-theme={theme}
      className="min-h-screen bg-[var(--fm-bg)] text-[var(--fm-text)] flex flex-col transition-colors duration-200"
    >
      {!isOnline && (
        <div
          role="status"
          aria-live="polite"
          className="bg-[#9F6813] text-white text-xs font-semibold text-center py-1.5 px-4"
        >
          Offline mode — showing cached journey &amp; timetable data.
        </div>
      )}

      {/* Clean Groww-inspired Top Navigation Bar */}
      <header className="sticky top-0 z-30 h-16 bg-[var(--fm-surface)]/95 backdrop-blur-md border-b border-[var(--fm-border)]">
        <div className="max-w-[1400px] mx-auto h-full px-4 sm:px-6 lg:px-10 flex items-center justify-between gap-4">
          <Link
            to="/"
            className="shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176B52] rounded-xl"
          >
            <FogModeLogo size="sm" />
          </Link>

          {/* Desktop Primary Navigation */}
          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex items-center gap-1 text-sm font-medium"
          >
            {desktopNav.map((item) => {
              const active = isRouteActive(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`px-3.5 py-2 rounded-xl whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[#176B52]/10 text-[#104C3B] font-semibold'
                      : 'text-[var(--fm-text-secondary)] hover:text-[var(--fm-text)] hover:bg-[var(--fm-surface-subtle)]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right Controls: Language Selector, Alerts, Profile/Settings */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="inline-flex items-center gap-1.5 px-2.5 h-9 rounded-xl border border-[var(--fm-border)] bg-[var(--fm-surface-subtle)] text-[var(--fm-text)]">
              <Globe className="w-3.5 h-3.5 text-[#176B52] shrink-0" />
              <select
                aria-label="Language"
                value={lang}
                onChange={(e) => setLanguage(e.target.value as Language)}
                className="bg-transparent text-xs font-medium text-[var(--fm-text)] focus:outline-none cursor-pointer"
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code} className="text-[#17231F] bg-white">
                    {opt.nativeLabel}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => navigate('/alerts')}
              aria-label={t.bottomNav.alerts}
              className="relative hidden sm:flex min-w-[38px] min-h-[38px] items-center justify-center rounded-xl border border-[var(--fm-border)] bg-[var(--fm-surface)] hover:bg-[var(--fm-surface-subtle)] text-[var(--fm-text)] transition-colors cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[#C62828] text-white text-[10px] font-bold font-mono-tabular flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => navigate('/settings')}
              aria-label={t.features.settingsHelp.title}
              className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-xl border border-[var(--fm-border)] bg-[var(--fm-surface)] hover:bg-[var(--fm-surface-subtle)] text-[var(--fm-text)] transition-colors cursor-pointer"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 pb-6 md:pb-12">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-10 py-6 sm:py-10">
          {!isHome && (
            <div className="mb-6">
              <button
                type="button"
                onClick={() => {
                  if (window.history.length > 1) {
                    navigate(-1);
                  } else {
                    navigate('/');
                  }
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#176B52] hover:text-[#104C3B] hover:underline min-h-[36px] pr-2 cursor-pointer"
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

      {/* Branded Footer with Team Attribution & MIT License */}
      <footer className="border-t border-[var(--fm-border)] bg-[var(--fm-surface)] pt-5 pb-22 md:pb-6">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-10 flex flex-col lg:flex-row items-center justify-between gap-4 text-xs text-[var(--fm-text-secondary)]">
          <div className="flex items-center gap-2.5 flex-wrap justify-center">
            <span className="inline-flex items-center gap-1" aria-hidden="true">
              <span className="w-2 h-2 rounded-full bg-[#176B52]" />
              <span className="w-2 h-2 rounded-full bg-[#1B5698]" />
              <span className="w-2 h-2 rounded-full bg-[#C62828]" />
            </span>
            <span className="font-bold text-[var(--fm-text)]">Sukhad Yatra</span>
            <span aria-hidden="true">·</span>
            <span>Smarter Journeys. Safer Connections.</span>
          </div>

          <div className="inline-flex items-center gap-1.5 font-medium text-[var(--fm-text)]">
            <span>Built with</span>
            <Heart
              className="w-3.5 h-3.5 text-[#C62828] fill-[#C62828] shrink-0"
              aria-label="love"
            />
            <span>
              by <strong className="font-bold text-[#176B52]">Team Sukhad Yatra</strong>
            </span>
            <span aria-hidden="true" className="text-[var(--fm-text-secondary)]">
              ·
            </span>
            <span className="px-2 py-0.5 rounded-md bg-[#1B5698]/10 border border-[#1B5698]/20 text-[11px] font-semibold text-[#1B5698]">
              MIT License
            </span>
          </div>

          <div className="flex items-center gap-4 flex-wrap justify-center">
            <Link to="/about" className="hover:text-[#176B52] transition-colors">
              About &amp; AWS Stack
            </Link>
            <Link to="/features" className="hover:text-[#176B52] transition-colors">
              All Tools
            </Link>
            <Link to="/settings" className="hover:text-[#176B52] transition-colors">
              Settings &amp; Helplines
            </Link>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Bottom Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-[var(--fm-surface)]/95 backdrop-blur-md border-t border-[var(--fm-border)] pb-safe"
      >
        <div className="grid grid-cols-5 h-15">
          {mobileNav.map((item) => {
            const Icon = item.icon;
            const active = isRouteActive(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium whitespace-nowrap transition-colors ${
                  active ? 'text-[#176B52] font-bold' : 'text-[var(--fm-text-secondary)]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{item.label}</span>
                {item.badge ? (
                  <span className="absolute top-1.5 right-[22%] min-w-[15px] h-[15px] px-1 rounded-full bg-[#C62828] text-white text-[9px] font-bold font-mono-tabular flex items-center justify-center">
                    {item.badge}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Floating Rail Sewak AI Assistant */}
      <RailSewakWidget />
    </div>
  );
};
