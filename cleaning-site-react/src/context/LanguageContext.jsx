import { createContext, useContext, useEffect, useState } from "react";

const STORAGE_KEY = "mk_landing_lang";
const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved === "en" || saved === "he" ? saved : "he";
    } catch {
      return "he";
    }
  });

  const dir = lang === "he" ? "rtl" : "ltr";

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }, [lang]);

  return (
    <LanguageContext.Provider value={{ lang, setLang, dir }}>
      <div dir={dir} lang={lang} className="min-h-screen">
        {children}
      </div>
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error("useLanguage must be used inside LanguageProvider");
  }
  return ctx;
}