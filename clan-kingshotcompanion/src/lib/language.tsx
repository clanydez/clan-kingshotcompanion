import { createContext, useContext, useState, useEffect, type ReactNode } from "react";
import { detectLang, saveLang, type Lang } from "./i18n";

type LangContextValue = {
  lang: Lang;
  setLang: (l: Lang) => void;
};

const LangContext = createContext<LangContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    const initial = detectLang();
    setLangState(initial);
    document.documentElement.lang = initial;
  }, []);

  function setLang(next: Lang) {
    setLangState(next);
    saveLang(next);
    document.documentElement.lang = next;
  }

  return <LangContext.Provider value={{ lang, setLang }}>{children}</LangContext.Provider>;
}

export function useLanguage() {
  const ctx = useContext(LangContext);
  if (!ctx) {
    // Fallback if used outside provider (shouldn't happen)
    return { lang: "en" as Lang, setLang: () => {} };
  }
  return ctx;
}
