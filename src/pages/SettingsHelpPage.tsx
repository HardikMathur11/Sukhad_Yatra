import React from 'react';
import { Globe, HelpCircle, PhoneCall, ShieldCheck, Trash2 } from 'lucide-react';
import { ProtectionPromiseSection } from '../components/ProtectionPromiseSection';
import { useTranslation } from '../hooks/useTranslation';
import { LANGUAGE_OPTIONS } from '../i18n/translations';
import { useFogModeStore } from '../store/useFogModeStore';
import { Language, TransferProfileId } from '../types/fogMode';

export const SettingsHelpPage: React.FC = () => {
  const { settings, updateSettings, setLanguage, clearAllLocalData } = useFogModeStore();
  const { t, lang } = useTranslation();

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1E2022]">{t.features.settingsHelp.title}</h1>
        <p className="text-sm text-[#757982] mt-1">{t.features.settingsHelp.desc}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Language Selector (10 Indian languages) */}
        <section className="bg-white border border-[#E3E5EA] shadow-[0_1px_4px_rgba(0,0,0,0.05)] rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-[#EB5E4C]" />
            <h2 className="text-base font-bold text-[#1E2022]">Language (10 Indian Languages)</h2>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {LANGUAGE_OPTIONS.map((opt) => (
              <button
                key={opt.code}
                type="button"
                onClick={() => setLanguage(opt.code as Language)}
                className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                  lang === opt.code
                    ? 'bg-[#FDF0ED] border-[#EB5E4C] text-[#D94E38]'
                    : 'bg-white border-[#E3E5EA] hover:bg-[#F6F4F0] text-[#1E2022]'
                }`}
              >
                <span className="block text-sm font-bold">{opt.nativeLabel}</span>
                <span className="block text-[11px] text-[#757982]">{opt.englishLabel}</span>
              </button>
            ))}
          </div>
          <div className="pt-2 border-t border-[#E3E5EA]">
            <label className="block text-xs font-semibold text-[#1E2022] mb-1.5">
              Display Theme
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['light', 'dark', 'night'] as const).map((th) => {
                const activeTheme = (settings as any).theme || 'light';
                return (
                  <button
                    key={th}
                    type="button"
                    onClick={() => updateSettings({ theme: th } as any)}
                    className={`py-2 px-3 rounded-lg border text-xs font-semibold capitalize cursor-pointer ${
                      activeTheme === th
                        ? 'bg-[#FDF0ED] border-[#EB5E4C] text-[#D94E38]'
                        : 'bg-white border-[#E3E5EA] text-[#1E2022]'
                    }`}
                  >
                    {th}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Default Connection Safety Preferences */}
        <section className="bg-white border border-[#E3E5EA] shadow-[0_1px_4px_rgba(0,0,0,0.05)] rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#EB5E4C]" />
            <h2 className="text-base font-bold text-[#1E2022]">Default Safety Settings</h2>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-semibold text-[#1E2022] mb-1">
                Default Transfer Profile
              </label>
              <select
                value={settings.defaultTransferProfile}
                onChange={(e) =>
                  updateSettings({ defaultTransferProfile: e.target.value as TransferProfileId })
                }
                className="w-full px-3 py-2 min-h-[40px] border border-[#E3E5EA] rounded-lg bg-white text-[#1E2022]"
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
                <label className="block font-semibold text-[#1E2022] mb-1">
                  Default Winter Buffer
                </label>
                <select
                  value={settings.defaultWinterBufferMinutes}
                  onChange={(e) =>
                    updateSettings({ defaultWinterBufferMinutes: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 min-h-[40px] border border-[#E3E5EA] rounded-lg bg-white text-[#1E2022] font-mono-tabular"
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
                <label className="block font-semibold text-[#1E2022] mb-1">
                  Default Safety Margin
                </label>
                <select
                  value={settings.defaultSafetyMarginMinutes}
                  onChange={(e) =>
                    updateSettings({ defaultSafetyMarginMinutes: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 min-h-[40px] border border-[#E3E5EA] rounded-lg bg-white text-[#1E2022] font-mono-tabular"
                >
                  {[0, 5, 10, 15].map((m) => (
                    <option key={m} value={m}>
                      {m} {t.common.mins}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="pt-2 border-t border-[#E3E5EA]">
              <button
                type="button"
                onClick={clearAllLocalData}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg border border-[#D93829]/40 text-[#D93829] hover:bg-[#D93829]/10 text-xs font-semibold cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear Saved Local Journeys</span>
              </button>
            </div>
          </div>
          <div className="pt-2 border-t border-[#E3E5EA]">
            <label className="block text-xs font-semibold text-[#1E2022] mb-1.5">
              Display Theme
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['light', 'dark', 'night'] as const).map((th) => {
                const activeTheme = (settings as any).theme || 'light';
                return (
                  <button
                    key={th}
                    type="button"
                    onClick={() => updateSettings({ theme: th } as any)}
                    className={`py-2 px-3 rounded-lg border text-xs font-semibold capitalize cursor-pointer ${
                      activeTheme === th
                        ? 'bg-[#FDF0ED] border-[#EB5E4C] text-[#D94E38]'
                        : 'bg-white border-[#E3E5EA] text-[#1E2022]'
                    }`}
                  >
                    {th}
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* Help & Calculation Guide */}
      <section className="bg-white border border-[#E3E5EA] shadow-[0_1px_4px_rgba(0,0,0,0.05)] rounded-xl p-5 space-y-4">
        <div className="flex items-center gap-2">
          <HelpCircle className="w-4 h-4 text-[#EB5E4C]" />
          <h2 className="text-base font-bold text-[#1E2022]">Passenger Help & Formula Guide</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-[#52565E] leading-relaxed">
          <div className="p-4 rounded-lg bg-[#F6F4F0] border border-[#E5E2DC] space-y-1">
            <h3 className="font-bold text-[#1E2022]">How Connection Slack is Calculated</h3>
            <p className="font-mono-tabular text-[#EB5E4C]">
              Slack = Expected Departure B − (Predicted Arrival A + Transfer + Winter Buffer +
              Safety Margin + Walking)
            </p>
            <p>
              <strong>SAFE</strong>: 20m or more · <strong>RISKY</strong>: 0 to &lt;20m ·{' '}
              <strong>MISSED</strong>: below 0m · <strong>UNCERTAIN</strong>: unavailable or stale
              (&gt;15m) data.
            </p>
          </div>

          <div className="p-4 rounded-lg bg-[#F6F4F0] border border-[#E5E2DC] space-y-1">
            <h3 className="font-bold text-[#1E2022] inline-flex items-center gap-1.5">
              <PhoneCall className="w-3.5 h-3.5 text-[#E07A22]" />
              <span>Indian Railway Emergency & Assistance</span>
            </h3>
            <p>
              Rail Madad / RPF Security: <strong className="font-mono-tabular text-[#1E2022]">139</strong>
            </p>
            <p>
              National Emergency Helpline:{' '}
              <strong className="font-mono-tabular text-[#1E2022]">112</strong>
            </p>
          </div>
        </div>
      </section>

      <ProtectionPromiseSection />
    </div>
  );
};
