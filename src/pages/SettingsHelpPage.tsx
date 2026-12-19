import React from 'react';
import { Globe, HelpCircle, PhoneCall, ShieldCheck, Trash2 } from 'lucide-react';
import { ProtectionPromiseSection } from '../components/ProtectionPromiseSection';
import { Button, Card } from '../components/ui';
import { useTranslation } from '../hooks/useTranslation';
import { LANGUAGE_OPTIONS } from '../i18n/translations';
import { useFogModeStore } from '../store/useFogModeStore';
import { Language, TransferProfileId } from '../types/fogMode';

export const SettingsHelpPage: React.FC = () => {
  const { settings, updateSettings, setLanguage, clearAllLocalData } = useFogModeStore();
  const { t, lang } = useTranslation();

  return (
    <div className="max-w-4xl mx-auto space-y-6 fm-animate-page">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--fm-text)]">
          {t.features.settingsHelp.title}
        </h1>
        <p className="text-sm text-[var(--fm-text-secondary)] mt-1">
          {t.features.settingsHelp.desc}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Language & Display Theme */}
        <Card padding="md" className="space-y-4 border-t-2 border-t-[#1B5698]">
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-[#1B5698]" />
            <h2 className="text-base font-bold text-[var(--fm-text)]">
              Language (10 Indian Languages)
            </h2>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {LANGUAGE_OPTIONS.map((opt) => (
              <button
                key={opt.code}
                type="button"
                onClick={() => setLanguage(opt.code as Language)}
                className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                  lang === opt.code
                    ? 'bg-[#176B52]/10 border-[#176B52] text-[#104C3B]'
                    : 'bg-[var(--fm-surface)] border-[var(--fm-border)] hover:bg-[var(--fm-surface-subtle)] text-[var(--fm-text)]'
                }`}
              >
                <span className="block text-sm font-bold">{opt.nativeLabel}</span>
                <span className="block text-[11px] text-[var(--fm-text-secondary)]">
                  {opt.englishLabel}
                </span>
              </button>
            ))}
          </div>

          <div className="pt-3 border-t border-[var(--fm-border)]">
            <label className="block text-xs font-semibold text-[var(--fm-text)] mb-2">
              Display Theme
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['light', 'dark', 'night'] as const).map((th) => {
                const activeTheme = settings.theme || 'light';
                return (
                  <button
                    key={th}
                    type="button"
                    onClick={() => updateSettings({ theme: th })}
                    className={`py-2 px-3 rounded-xl border text-xs font-semibold capitalize cursor-pointer transition-colors ${
                      activeTheme === th
                        ? 'bg-[#176B52]/10 border-[#176B52] text-[#104C3B]'
                        : 'bg-[var(--fm-surface)] border-[var(--fm-border)] text-[var(--fm-text)]'
                    }`}
                  >
                    {th}
                  </button>
                );
              })}
            </div>
          </div>
        </Card>

        {/* Default Connection Safety Preferences */}
        <Card padding="md" className="space-y-4 border-t-2 border-t-[#176B52]">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#176B52]" />
            <h2 className="text-base font-bold text-[var(--fm-text)]">Default Safety Settings</h2>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-semibold text-[var(--fm-text)] mb-1">
                Default Transfer Profile
              </label>
              <select
                value={settings.defaultTransferProfile}
                onChange={(e) =>
                  updateSettings({ defaultTransferProfile: e.target.value as TransferProfileId })
                }
                className="w-full px-3 py-2 min-h-[42px] border border-[var(--fm-border)] rounded-xl bg-[var(--fm-surface)] text-[var(--fm-text)]"
              >
                <option value="fast">{t.wizard.fast}</option>
                <option value="normal">{t.wizard.normal}</option>
                <option value="luggage">{t.wizard.luggage}</option>
                <option value="elderly">{t.wizard.elderly}</option>
                <option value="wheelchair">{t.wizard.wheelchair}</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-[var(--fm-text)] mb-1">
                  Default Winter Buffer
                </label>
                <select
                  value={settings.defaultWinterBufferMinutes}
                  onChange={(e) =>
                    updateSettings({ defaultWinterBufferMinutes: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 min-h-[42px] border border-[var(--fm-border)] rounded-xl bg-[var(--fm-surface)] text-[var(--fm-text)] font-mono-tabular"
                >
                  {[0, 10, 15, 20, 30].map((m) => (
                    <option key={m} value={m}>
                      {m === 20
                        ? `20 ${t.common.mins} (Default)`
                        : m === 30
                          ? `30 ${t.common.mins} (Dec–Jan)`
                          : `${m} ${t.common.mins}`}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[var(--fm-text)] mb-1">
                  Default Safety Margin
                </label>
                <select
                  value={settings.defaultSafetyMarginMinutes}
                  onChange={(e) =>
                    updateSettings({ defaultSafetyMarginMinutes: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 min-h-[42px] border border-[var(--fm-border)] rounded-xl bg-[var(--fm-surface)] text-[var(--fm-text)] font-mono-tabular"
                >
                  {[0, 5, 10, 15].map((m) => (
                    <option key={m} value={m}>
                      {m} {t.common.mins}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="pt-3 border-t border-[var(--fm-border)]">
              <Button
                variant="danger"
                size="sm"
                onClick={clearAllLocalData}
                leftIcon={<Trash2 className="w-3.5 h-3.5" />}
              >
                Clear Saved Local Journeys
              </Button>
            </div>
          </div>
        </Card>
      </div>

      {/* Help & Calculation Guide */}
      <Card padding="md" className="space-y-4 border-t-2 border-t-[#D98218]">
        <div className="flex items-center gap-2">
          <HelpCircle className="w-4 h-4 text-[#D98218]" />
          <h2 className="text-base font-bold text-[var(--fm-text)]">
            Passenger Help &amp; Formula Guide
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-[var(--fm-text-secondary)] leading-relaxed">
          <div className="p-4 rounded-xl bg-[var(--fm-surface-subtle)] border border-[var(--fm-border)] space-y-1.5">
            <h3 className="font-bold text-[var(--fm-text)]">How Extra Buffer Time is Calculated</h3>
            <p className="font-mono-tabular text-[#1B5698] font-semibold">
              Extra Time Left = 2nd Train Departure − (1st Train Arrival + Transfer + Winter Fog +
              Safety + Platform Walk)
            </p>
            <p>
              <strong className="text-[#16865D]">SAFE</strong>: 20+ mins extra ·{' '}
              <strong className="text-[#B45309]">RISKY</strong>: 0 to 19 mins ·{' '}
              <strong className="text-[#C62828]">MISSED</strong>: not enough time ·{' '}
              <strong className="text-[#1B5698]">UNCERTAIN</strong>: update missing or older than
              15 mins.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#C62828]/5 border border-[#C62828]/20 space-y-1">
            <h3 className="font-bold text-[#C62828] inline-flex items-center gap-1.5">
              <PhoneCall className="w-3.5 h-3.5 text-[#C62828]" />
              <span>Indian Railway Emergency &amp; Assistance</span>
            </h3>
            <p>
              Rail Madad / RPF Security:{' '}
              <strong className="font-mono-tabular text-[#C62828]">139</strong>
            </p>
            <p>
              National Emergency Helpline:{' '}
              <strong className="font-mono-tabular text-[var(--fm-text)]">112</strong>
            </p>
          </div>
        </div>
      </Card>

      <ProtectionPromiseSection />
    </div>
  );
};
