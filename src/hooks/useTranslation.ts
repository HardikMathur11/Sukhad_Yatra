import { UI_TRANSLATIONS } from '../i18n/translations';
import { useFogModeStore } from '../store/useFogModeStore';
import { Language } from '../types/fogMode';

export function useTranslation(overrideLang?: Language) {
  const { settings, setLanguage } = useFogModeStore();
  const lang: Language = overrideLang ?? settings.language;
  const t = UI_TRANSLATIONS[lang] ?? UI_TRANSLATIONS.en;

  return {
    t,
    lang,
    setLanguage,
  };
}
