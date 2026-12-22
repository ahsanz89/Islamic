'use client';
// Practice recitation (stage 1: word recognition), the web version of the phone's Practice screen.
// The browser's speech recogniser hears what you recite; the words it heard are compared with the verified text of the ayah.
// Nothing is guessed about tajweed: this is a word check only, and the page says so.
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useApp } from '@/components/Providers';
import { Loader } from '@/components/ui';
import { getJSON } from '@/lib/client-data';
import * as audio from '@/lib/audio-engine';
import { SELF_CONFIRM_AFTER, evaluate, isDone, markDone, nextToPractice } from '@/lib/recitation-core';
import { loadDone, recogniser, saveDone } from '@/lib/recitation-store';
import { recordRead } from '@/lib/reading-log';

export default function PracticePage({ surahs }) {
  const { t } = useApp();
  const router = useRouter();
  const sp = useSearchParams();
  const s = Math.min(114, Math.max(1, Number(sp.get('s')) || 1));
  const wantAyah = Number(sp.get('a')) || 0;
  const meta = surahs.find((x) => x.n === s);
  const [verses, setVerses] = useState(null);
  const [idx, setIdx] = useState(0);
  const [done, setDone] = useState({});
  const [phase, setPhase] = useState('idle'); // idle | listening
  const [res, setRes] = useState(null);
  const [tries, setTries] = useState(0);
  const [err, setErr] = useState('');
  const [supported, setSupported] = useState(true);
  const heard = useRef([]);
  const rec = useRef(null);
  const listening = useRef(false);

  useEffect(() => { setSupported(!!recogniser()); setDone(loadDone()); }, []);
  useEffect(() => {
    setVerses(null); setRes(null); setTries(0); setErr('');
    getJSON(`q/${s}.json`).then((d) => {
      const list = Array.isArray(d) ? d : d.verses || d;
      setVerses(list);
      setIdx(wantAyah ? Math.max(0, Math.min(list.length - 1, wantAyah - 1)) : nextToPractice(loadDone(), s, list.length) - 1);
    }).catch(() => setErr('Could not load the surah. Check your connection.'));
  }, [s, wantAyah]);
  useEffect(() => () => { try { rec.current && rec.current.abort(); } catch { /* not running */ } }, []);

  const v = verses && verses[idx];
  const ayahNo = v ? v.v : idx + 1;
  const completed = v ? isDone(done, s, ayahNo) : false;

  function start() {
    const R = recogniser();
    if (!R || !v) return;
    setErr(''); setRes(null); heard.current = [];
    const r = new R();
    rec.current = r;
    r.lang = 'ar-SA'; r.interimResults = true; r.maxAlternatives = 5; r.continuous = true;
    r.onresult = (e) => {
      const all = [];
      for (let i = 0; i < e.results.length; i++) {
        const res0 = e.results[i];
        for (let j = 0; j < res0.length; j++) { all[j] = all[j] || { text: '', confidence: res0[j].confidence }; all[j].text += (all[j].text ? ' ' : '') + res0[j].transcript; if (res0[j].confidence > 0) all[j].confidence = res0[j].confidence; }
      }
      heard.current = all.map((a) => ({ text: a.text, confidence: a.confidence > 0 ? a.confidence : undefined }));
    };
    r.onerror = (e) => {
      listening.current = false; setPhase('idle');
      setErr(e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'The microphone permission is needed to check your recitation. Allow it in the address bar and try again.'
        : e.error === 'no-speech' ? 'Nothing was heard. Try again.' : `The speech service could not run (${e.error || 'unknown'}). Try again.`);
    };
    r.onend = () => {
      if (!listening.current) return;
      listening.current = false; setPhase('idle');
      const out = evaluate(v.ar, heard.current);
      setRes(out);
      setTries((n) => (out.result === 'retry' || out.result === 'silence' ? n : n + 1));
      if (out.result === 'complete') { const next = markDone(loadDone(), s, ayahNo); saveDone(next); setDone(next); recordRead(`r:${s}:${ayahNo}`); }
    };
    try { listening.current = true; setPhase('listening'); r.start(); } catch { listening.current = false; setPhase('idle'); setErr('Could not start the microphone. Try again.'); }
  }
  const stop = () => { try { rec.current && rec.current.stop(); } catch { /* already stopped */ } };
  const go = (d) => { setIdx((i) => Math.max(0, Math.min(verses.length - 1, i + d))); setRes(null); setTries(0); setErr(''); };
  const selfConfirm = () => { const next = markDone(loadDone(), s, ayahNo); saveDone(next); setDone(next); };
  const count = verses ? verses.length : 0;
  const doneCount = (done[String(s)] || []).length;
  const words = res ? res.words : v ? v.ar.split(/\s+/) : [];
  const bad = new Set(res ? res.problems : []);
  const colour = (i) => (!res ? undefined : res.status[i] === 'ok' || res.status[i] === 'close' ? 'var(--brand)' : res.status[i] === 'pending' ? undefined : 'var(--weak)');

  return (
    <div className="container narrow">
      <header className="page-head">
        <nav className="breadcrumb"><Link href="/quran/">{t('quran')}</Link><span>/</span><Link href={`/quran/${s}/`}>{meta?.name || s}</Link><span>/</span></nav>
        <h1>Practice recitation</h1>
        <p className="muted" style={{ margin: 0 }}>Recite the ayah aloud. The words your browser heard are checked against the verified text. The next ayah opens once every word was heard.</p>
        <div className="row" style={{ marginTop: 10 }}>
          <select className="input" style={{ maxWidth: 260 }} value={s} aria-label={t('surah')} onChange={(e) => router.replace(`/practice/?s=${e.target.value}`)}>
            {surahs.map((x) => <option key={x.n} value={x.n}>{x.n}. {x.name} — {x.en}</option>)}
          </select>
        </div>
      </header>
      {!supported && <div className="empty" role="status">Your browser does not offer speech recognition. Open this page in Chrome or Edge on a computer or Android phone to check your recitation.</div>}
      {!verses ? (err ? <div className="empty">{err}</div> : <Loader label={t('loading')} />) : (
        <div className="stack">
          <div className="progress" aria-hidden="true"><span style={{ width: `${count ? (doneCount / count) * 100 : 0}%` }} /></div>
          <p className="muted small" style={{ margin: 0 }}>{doneCount} of {count} ayat completed in this surah · ayah {ayahNo}</p>
          <div className="card pad">
            <p className="quran-ar" lang="ar" dir="rtl" aria-label={`Ayah ${ayahNo}. ${completed ? 'Completed.' : 'Not completed yet.'}`}>
              {words.map((w, i) => <span key={i} data-testid={`pw-${i}`} style={{ color: colour(i), textDecoration: bad.has(i) ? 'underline' : 'none', marginInlineStart: 8 }}>{w}</span>)}
            </p>
            {completed && <p className="small" style={{ color: 'var(--brand)', textAlign: 'center', margin: 0 }}>Completed</p>}
          </div>
          {phase === 'listening' && <p role="status" style={{ textAlign: 'center', margin: 0 }}>Listening… recite the whole ayah, then press Done.</p>}
          {res && (
            <div className="card pad" role="status">
              <p style={{ margin: 0, color: res.result === 'complete' ? 'var(--brand)' : undefined }}>{res.note}</p>
              {res.problems.length > 0 && <p style={{ margin: '6px 0 0' }}>Check: <span lang="ar">{res.problems.map((i) => res.words[i]).join(' ، ')}</span></p>}
              <p className="muted small" style={{ margin: '6px 0 0' }}>Word check only. Tajweed and letter pronunciation are not judged.</p>
            </div>
          )}
          {err && <p role="alert" style={{ color: 'var(--weak)', margin: 0 }}>{err}</p>}
          <div className="row">
            {phase === 'listening'
              ? <button className="btn primary" onClick={stop} data-testid="rec-stop">Done reciting</button>
              : <button className="btn primary" onClick={start} disabled={!supported} data-testid="rec-start">{res ? 'Try again' : 'Start recitation'}</button>}
            <button className="btn" onClick={() => audio.playAyah(meta || { n: s, verses: count }, ayahNo)} data-testid="rec-listen">Listen</button>
            {!completed && tries >= SELF_CONFIRM_AFTER && <button className="btn" onClick={selfConfirm} data-testid="rec-self">I recited it correctly</button>}
          </div>
          <div className="row">
            <button className="btn" onClick={() => go(-1)} disabled={idx === 0}>Previous ayah</button>
            <span className="spacer" />
            <button className="btn primary" onClick={() => go(1)} disabled={!completed || idx >= count - 1} data-testid="rec-next">Next ayah</button>
          </div>
          {!completed && <p className="muted small" style={{ margin: 0 }}>The next ayah unlocks after this one is recited and heard completely.</p>}
        </div>
      )}
    </div>
  );
}
