import { en, TranslationKeys } from "./en";
import { ko } from "./ko";

export type LanguageCode = "en" | "ko";

export interface LanguageOption {
  code: LanguageCode;
  name: string;
  nativeName: string;
}

export const LANGUAGES: LanguageOption[] = [
  { code: "en", name: "English", nativeName: "English" },
  { code: "ko", name: "Korean", nativeName: "한국어" },
];

export const translations: Record<LanguageCode, TranslationKeys> = {
  en,
  ko,
};

export const DEFAULT_LANGUAGE: LanguageCode = "en";

export type { TranslationKeys };
