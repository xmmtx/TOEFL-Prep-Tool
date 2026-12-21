import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type UiLocale = "en" | "zh-Hans" | "zh-Hant";

const STORAGE_KEY = "toefl-prep-ui-locale";

const copy = {
  en: {
    practice: "Practice",
    progress: "Progress",
    sets: "Sets",
    drillLab: "Drill Lab",
    generateSets: "Generate Sets",
    sections: "Sections",
  },
  "zh-Hans": {
    practice: "练习",
    progress: "进度",
    sets: "题集",
    drillLab: "练习间",
    generateSets: "生成题集",
    sections: "科目",
  },
  "zh-Hant": {
    practice: "練習",
    progress: "進度",
    sets: "題集",
    drillLab: "練習間",
    generateSets: "產生題集",
    sections: "科目",
  },
} as const;

export type CopyKey = keyof typeof copy.en;

function initialLocale(): UiLocale {
  const saved = window.localStorage.getItem(STORAGE_KEY);
  if (saved === "zh-Hans" || saved === "zh-Hant") return saved;
  if (saved === "en") return saved;

  const language = navigator.language.toLowerCase();
  if (language === "zh-tw" || language === "zh-hk" || language === "zh-mo") return "zh-Hant";
  if (language.startsWith("zh")) return "zh-Hans";
  return "en";
}

const defaultLocale = { locale: "en" as const, setLocale: (_locale: UiLocale) => undefined };
const LocaleContext = createContext<{ locale: UiLocale; setLocale: (locale: UiLocale) => void }>(defaultLocale);

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<UiLocale>(initialLocale);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, locale);
    document.documentElement.lang = locale;
  }, [locale]);

  function setLocale(next: UiLocale) {
    setLocaleState(next);
  }

  return <LocaleContext.Provider value={{ locale, setLocale }}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  return useContext(LocaleContext);
}

export function useT() {
  const { locale } = useLocale();
  return (key: CopyKey) => copy[locale][key];
}
