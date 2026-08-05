import { useState, useSyncExternalStore } from 'react';
import { I18nManager } from 'react-native';
import { storage } from '@/lib/mmkv';
import {
  DICTIONARIES,
  SUPPORTED_LANGUAGES,
  type LanguageCode,
  type Translations,
} from '@/locales';

const STORAGE_KEY = 'zynmobile-language';

type NestedObject = { [key: string]: string | NestedObject };

type PathsToFields<T> = T extends object
  ? {
      [K in keyof T]: K extends string
        ? T[K] extends object
          ? `${K}.${PathsToFields<T[K]>}`
          : K
        : never;
    }[keyof T]
  : never;

export type TranslationKey = PathsToFields<Translations>;

function isValidLanguage(code: any): code is LanguageCode {
  return SUPPORTED_LANGUAGES.some((lang) => lang.code === code);
}

// Safely load system locales with graceful fallback
function getSystemLanguage(): LanguageCode | null {
  try {
    const Localization = require('expo-localization');
    const locales = Localization?.getLocales?.();
    if (locales && locales.length > 0) {
      const code = locales[0].languageCode;
      if (isValidLanguage(code)) {
        return code;
      }
    }
  } catch (err) {
    // expo-localization fallback when module not linked yet
  }
  return null;
}

// Initial language detect: MMKV preference > Device System Language > Default 'en'
function getInitialLanguage(): LanguageCode {
  try {
    const stored = storage.getString(STORAGE_KEY);
    if (stored && isValidLanguage(stored)) {
      return stored;
    }

    const systemLang = getSystemLanguage();
    if (systemLang) {
      return systemLang;
    }
  } catch (err) {
    // Fallback
  }
  return 'en';
}

let currentLanguage: LanguageCode = getInitialLanguage();
const listeners = new Set<() => void>();

function notifyListeners() {
  listeners.forEach((l) => l());
}

export function getLanguage(): LanguageCode {
  return currentLanguage;
}

export function isRTL(): boolean {
  return currentLanguage === 'ar';
}

export function setLanguage(language: LanguageCode): void {
  if (!isValidLanguage(language)) return;

  currentLanguage = language;

  try {
    storage.set(STORAGE_KEY, language);
  } catch (err) {}

  try {
    const rtl = isRTL();
    if (I18nManager.isRTL !== rtl) {
      I18nManager.allowRTL(rtl);
    }
  } catch (err) {}

  notifyListeners();
}

function getValueByPath(obj: any, path: string): string | undefined {
  const parts = path.split('.');
  let curr = obj;
  for (const part of parts) {
    if (curr && typeof curr === 'object' && part in curr) {
      curr = curr[part];
    } else {
      return undefined;
    }
  }
  return typeof curr === 'string' ? curr : undefined;
}

function humanizeKey(key: string): string {
  if (!key) return '';
  const parts = String(key).split('.');
  const lastPart = parts[parts.length - 1] || key;

  let words = lastPart
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/_/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!words) return key;

  const lower = words.toLowerCase();
  if (lower === 'b2b') return 'B2B Wholesale';
  if (lower === 'pos') return 'POS';
  if (lower === 'pdf') return 'PDF';
  if (lower === 'sku') return 'SKU';

  return words.charAt(0).toUpperCase() + words.slice(1);
}

export function t(
  key: TranslationKey | (string & {}),
  params?: Record<string, string | number>,
): string {
  // 1. Check requested language dictionary
  let result = getValueByPath(DICTIONARIES[currentLanguage], key);

  // 2. Fallback to English dictionary
  if (result === undefined && currentLanguage !== 'en') {
    result = getValueByPath(DICTIONARIES['en'], key);
  }

  // 3. Smart Human-Readable Fallback
  if (result === undefined) {
    result = humanizeKey(String(key));
  }

  // Interpolation: {{var}} or {var}
  if (params && typeof result === 'string') {
    Object.entries(params).forEach(([paramKey, value]) => {
      const stringValue = String(value);
      result = (result as string)
        .replace(new RegExp(`{{\\s*${paramKey}\\s*}}`, 'g'), stringValue)
        .replace(new RegExp(`{\\s*${paramKey}\\s*}`, 'g'), stringValue);
    });
  }

  return result;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  return currentLanguage;
}

export function useTranslation() {
  const lang = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  return {
    t,
    language: lang,
    setLanguage,
    isRTL: lang === 'ar',
    supportedLanguages: SUPPORTED_LANGUAGES,
  };
}
