import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import {
  LanguageCode,
  DEFAULT_LANGUAGE,
  translations,
  TranslationKeys,
} from "@/locales";

const LANGUAGE_STORAGE_KEY = "clarity-deck-language";

interface LanguageContextType {
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  t: TranslationKeys;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

function getInitialLanguage(): LanguageCode {
  if (typeof window === "undefined") return DEFAULT_LANGUAGE;
  const stored = localStorage.getItem(LANGUAGE_STORAGE_KEY);
  if (stored && (stored === "en" || stored === "ko")) {
    return stored as LanguageCode;
  }
  // Fallback to browser language (will be updated by system locale)
  const browserLang = navigator.language.split("-")[0];
  if (browserLang === "ko") return "ko";
  return DEFAULT_LANGUAGE;
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<LanguageCode>(getInitialLanguage);
  const [initialized, setInitialized] = useState(false);

  // Load system locale from Electron on first mount
  useEffect(() => {
    const loadSystemLocale = async () => {
      // Skip if already has stored preference
      const stored = localStorage.getItem(LANGUAGE_STORAGE_KEY);
      if (stored && (stored === "en" || stored === "ko")) {
        // Sync tray with stored language
        window.clarityDeck?.setTrayLanguage?.(stored);
        setInitialized(true);
        return;
      }

      // Try to get system locale from Electron
      if (window.clarityDeck?.getLocale) {
        try {
          const locale = await window.clarityDeck.getLocale();
          const lang = locale.split("-")[0];
          const finalLang = lang === "ko" ? "ko" : "en";
          setLanguageState(finalLang);
          // Sync tray with detected language
          window.clarityDeck?.setTrayLanguage?.(finalLang);
        } catch (error) {
          console.error("Failed to get system locale:", error);
        }
      }
      setInitialized(true);
    };

    loadSystemLocale();
  }, []);

  const setLanguage = useCallback((lang: LanguageCode) => {
    setLanguageState(lang);
    localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
    // Update tray menu language
    window.clarityDeck?.setTrayLanguage?.(lang);
  }, []);

  useEffect(() => {
    if (initialized) {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    }
  }, [language, initialized]);

  const t = translations[language];

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
}

// Helper function to interpolate variables in translation strings
export function interpolate(
  template: string,
  variables: Record<string, string | number>
): string {
  return template.replace(/{(\w+)}/g, (_, key) => {
    return variables[key]?.toString() ?? `{${key}}`;
  });
}
