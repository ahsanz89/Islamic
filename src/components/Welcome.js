'use client';
// First visit only: choose the language and translations. Skippable; always changeable later in Settings.
import { useEffect, useState } from 'react';
import { useApp } from '@/components/Providers';
import { LanguageSelect, TranslationChips } from '@/components/ui';

const FLAG = 'hl.onboarded';

export default function Welcome() {
  const { t } = useApp();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    // Runs before Providers saves the defaults, so "no saved settings" really means a first visit.
    try {
      if (localStorage.getItem(FLAG)) return;
      if (localStorage.getItem('hl.settings')) { localStorage.setItem(FLAG, '1'); return; }
      setOpen(true);
    } catch {}
  }, []);

  if (!open) return null;
  const finish = () => { try { localStorage.setItem(FLAG, '1'); } catch {} setOpen(false); };
  return (
    <div className="drawer" role="dialog" aria-modal="true" aria-label="Welcome to DALIL" data-testid="welcome">
      <div className="panel" style={{ maxWidth: 480 }}>
        <h2 style={{ marginTop: 0 }}>Welcome to DALIL · دليل</h2>
        <p className="muted">Choose your language and the translations you want under each verse and hadith. The Arabic is always shown. You can change this any time in Settings.</p>
        <div className="field"><span>{t('uiLanguage')}</span><LanguageSelect id="welcome-lang" /></div>
        <div className="field"><span>{t('translationsShown')}</span><TranslationChips /></div>
        <div className="row" style={{ marginTop: 16 }}>
          <button className="btn primary" onClick={finish}>Start</button>
          <button className="btn ghost" onClick={finish}>Skip</button>
        </div>
      </div>
    </div>
  );
}
