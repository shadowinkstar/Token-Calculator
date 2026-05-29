import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';
import t, { type Lang } from './translations';

interface LanguageCtx {
  lang: Lang;
  toggleLang: () => void;
  tr: (key: string) => string;
}

const LanguageContext = createContext<LanguageCtx>({
  lang: 'zh',
  toggleLang: () => {},
  tr: (key) => key,
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>('zh');

  const toggleLang = useCallback(() => {
    setLang((prev) => (prev === 'en' ? 'zh' : 'en'));
  }, []);

  const tr = useCallback(
    (key: string) => t[lang][key] || t['en'][key] || key,
    [lang],
  );

  return (
    <LanguageContext.Provider value={{ lang, toggleLang, tr }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
