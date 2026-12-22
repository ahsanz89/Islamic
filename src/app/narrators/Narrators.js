'use client';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useApp } from '@/components/Providers';
import { getJSON } from '@/lib/client-data';
import { normalizeArabic } from '@/lib/arabic.mjs';

// Data: Ibn Hajar al-Asqalani, Taqrib al-Tahdhib (OpenITI, CC BY-NC-SA 4.0).
import { BOOKS, GRADE_GROUPS, L10N, SIX, TAB, groupOf } from '@/lib/narrators-core';

const PAGE = 60;

export default function Narrators() {
  const { settings } = useApp();
  const lg = settings.ui === 'ur' || settings.ui === 'ar' ? settings.ui : 'en';
  const T = L10N[lg];
  const bi = lg === 'ar' ? 1 : 0;
  const [data, setData] = useState(null);
  const [q, setQ] = useState('');
  const [grp, setGrp] = useState('');
  const [tab, setTab] = useState('');
  const [book, setBook] = useState('');
  const [shown, setShown] = useState(PAGE);
  const [open, setOpen] = useState(null);

  useEffect(() => { getJSON('narrators/index.json').then(setData).catch(() => setData({ narrators: [] })); }, []);

  const prepared = useMemo(() => (data?.narrators || []).map((n) => ({ ...n, norm: normalizeArabic(n.name), grp: groupOf(n.g).k })), [data]);

  const counts = useMemo(() => {
    const c = {};
    for (const n of prepared) c[n.grp] = (c[n.grp] || 0) + 1;
    return c;
  }, [prepared]);

  const list = useMemo(() => {
    const nq = normalizeArabic(q);
    const words = nq ? nq.split(' ') : [];
    return prepared.filter((n) => (
      (!grp || n.grp === grp) &&
      (!tab || String(n.t) === tab) &&
      (!book || (book === 'six' ? n.b.some((x) => SIX.includes(x) || x === 'ع' || x === '4') : n.b.includes(book) || (n.b.includes('ع') && SIX.includes(book)) || (n.b.includes('4') && ['د', 'ت', 'س', 'ق'].includes(book)))) &&
      words.every((w) => n.norm.includes(w))
    ));
  }, [prepared, q, grp, tab, book]);

  useEffect(() => setShown(PAGE), [q, grp, tab, book]);

  if (!data) return <div className="container"><div className="empty">{T.loading}</div></div>;

  return (
    <div className="container">
      <header className="nr-hero">
        <h1>{T.title}</h1>
        <p>{T.lead}</p>
        <div className="nr-search">
          <span className="lead" aria-hidden="true">⌕</span>
          <label className="sr-only" htmlFor="nq">{T.search}</label>
          <input id="nq" className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder={T.search} dir="auto" />
          <p className="nr-tip">{T.tip}</p>
        </div>
      </header>

      <div className="nr-filters" role="group" aria-label={T.grade}>
        <button type="button" className={`chip ${!grp ? 'on' : ''}`} aria-pressed={!grp} onClick={() => setGrp('')}>{T.all} <small>{prepared.length.toLocaleString()}</small></button>
        {GRADE_GROUPS.filter((g) => counts[g.k]).map((g) => (
          <button key={g.k} type="button" className={`chip tone-${g.tone} ${grp === g.k ? 'on' : ''}`} aria-pressed={grp === g.k} onClick={() => setGrp(grp === g.k ? '' : g.k)}>
            {lg === 'ar' ? g.al : g[lg] || g.en} <small>{counts[g.k].toLocaleString()}</small>
          </button>
        ))}
      </div>
      <div className="nr-selects">
        <label>
          <span>{T.gen}</span>
          <select value={tab} onChange={(e) => setTab(e.target.value)}>
            <option value="">{T.all}</option>
            {TAB[lg].slice(1).map((s, i) => <option key={i} value={i + 1}>{s}</option>)}
          </select>
        </label>
        <label>
          <span>{T.book}</span>
          <select value={book} onChange={(e) => setBook(e.target.value)}>
            <option value="">{T.all}</option>
            <option value="six">{lg === 'ar' ? 'الكتب الستة (أي منها)' : lg === 'ur' ? 'صحاح ستہ (کوئی بھی)' : 'Any of the Six Books'}</option>
            {SIX.map((c) => <option key={c} value={c}>{BOOKS[c][bi]}</option>)}
          </select>
        </label>
        <p className="nr-count" aria-live="polite">{list.length.toLocaleString()} {T.results}</p>
      </div>

      <div className="nr-grid">
        {list.slice(0, shown).map((n) => {
          const g = groupOf(n.g);
          const isOpen = open === n.id;
          const firstWords = n.name.split(' ').slice(0, 3).join(' ');
          return (
            <article key={n.id} className={`nr-card spot ${isOpen ? 'open' : ''}`}>
              <div className="nr-top">
                <span className="nr-id">{n.id}</span>
                <h3 className="ar nr-name" lang="ar" dir="rtl">{n.name}</h3>
              </div>
              <div className="nr-tags">
                {n.g && <span className={`nr-badge tone-${g.tone}`}>{lg === 'ar' ? (n.r || g.al) : (g[lg] || g.en)}</span>}
                {n.r && n.r !== n.g && lg !== 'ar' && <span className="nr-badge plain" lang="ar" dir="rtl">{n.r}</span>}
                {n.t ? <span className="nr-badge plain">{T.gen1} {n.t}</span> : null}
                {n.d ? <span className="nr-badge plain" lang="ar" dir="rtl">{n.d}</span> : null}
              </div>
              {n.b.length > 0 && (
                <div className="nr-books" aria-label={T.book}>
                  {n.b.map((c, i) => <span key={i} className="nr-book" title={BOOKS[c]?.[bi]}>{BOOKS[c]?.[bi] || c}</span>)}
                </div>
              )}
              {isOpen && (
                <p className="nr-full ar" lang="ar" dir="rtl">{n.name} {n.x}</p>
              )}
              <div className="nr-actions">
                <button type="button" className="btn small" onClick={() => setOpen(isOpen ? null : n.id)} aria-expanded={isOpen}>{isOpen ? T.less : T.full}</button>
                <Link className="btn small" href={`/search/?q=${encodeURIComponent(firstWords)}&lang=ar`}>{T.find}</Link>
              </div>
            </article>
          );
        })}
      </div>
      {!list.length && <div className="empty">{T.none}</div>}
      {shown < list.length && (
        <div className="nr-more"><button type="button" className="btn primary" onClick={() => setShown(shown + PAGE * 2)}>{T.more} ({(list.length - shown).toLocaleString()})</button></div>
      )}
      <p className="nr-source">{T.source} {T.note}</p>
    </div>
  );
}
