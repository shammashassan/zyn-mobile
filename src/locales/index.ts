import { en, Translations } from './en';
import { ml } from './ml';
import { hi } from './hi';
import { ar } from './ar';

export type LanguageCode = 'en' | 'ml' | 'hi' | 'ar';

export interface LanguageInfo {
  code: LanguageCode;
  label: string;
  nativeLabel: string;
  flag: string;
  isRTL?: boolean;
}

export const SUPPORTED_LANGUAGES: LanguageInfo[] = [
  { code: 'en', label: 'English', nativeLabel: 'English', flag: '🇬🇧' },
  { code: 'ml', label: 'Malayalam', nativeLabel: 'മലയാളം', flag: '🇮🇳' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी', flag: '🇮🇳' },
  { code: 'ar', label: 'Arabic', nativeLabel: 'العربية', flag: '🇦🇪', isRTL: true },
];

export const DICTIONARIES: Record<LanguageCode, Translations> = {
  en,
  ml: ml as unknown as Translations,
  hi: hi as unknown as Translations,
  ar: ar as unknown as Translations,
};

export { en };
export type { Translations };
