import type { ReactNode } from 'react';
import { useLanguage } from '../i18n/context';

interface Props {
  children: ReactNode;
}

export function Layout({ children }: Props) {
  const { tr, lang, toggleLang } = useLanguage();

  return (
    <div className="layout">
      <header className="header">
        <div className="header__inner">
          <div className="header__text">
            <h1 className="header__title">{tr('app.title')}</h1>
            <p className="header__subtitle">{tr('app.subtitle')}</p>
          </div>
          <button className="btn btn--lang" onClick={toggleLang} title={tr('lang.switch')}>
            {tr('btn.switchLang')}
          </button>
        </div>
      </header>
      <main className="main">{children}</main>
      <footer className="footer">
        <p>{tr('footer.text')}</p>
      </footer>
    </div>
  );
}
