'use client';
// Offline downloads: the web version of the phone's Download Manager.
import { useEffect, useRef, useState } from 'react';
import { getCollections } from '@/lib/client-data';
import { download, loadState, remove, supported } from '@/lib/offline';

function Item({ id, title, hint, state, busy, start, cancel, del }) {
  const saved = state[id];
  const mine = busy && busy.id === id;
  return (
    <div className="card pad" style={{ marginBottom: 12 }} data-testid={`dl-${id}`}>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <div>
          <strong>{title}</strong>
          <div className="muted" style={{ fontSize: 14 }}>{mine ? `${busy.done} / ${busy.total || '…'} files` : saved ? `Saved on this device · ${saved.files} files` : hint}</div>
        </div>
        <div className="row">
          {mine ? <button className="btn small" onClick={cancel}>Cancel</button>
            : <>
              <button className="btn small primary" disabled={!!busy} onClick={() => start(id)}>{saved ? 'Update' : 'Download'}</button>
              {saved && <button className="btn small" disabled={!!busy} onClick={() => del(id)}>Remove</button>}
            </>}
        </div>
      </div>
    </div>
  );
}

export default function OfflinePage() {
  const [cols, setCols] = useState([]);
  const [state, setState] = useState({});
  const [busy, setBusy] = useState(null); // { id, done, total }
  const [err, setErr] = useState('');
  const [ok, setOk] = useState(true);
  const ctl = useRef(null);

  useEffect(() => {
    setOk(supported());
    setState(loadState());
    getCollections().then((c) => setCols(c.collections || [])).catch(() => {});
  }, []);

  const start = async (id) => {
    setErr('');
    ctl.current = new AbortController();
    setBusy({ id, done: 0, total: 0 });
    try {
      await download(id, (done, total) => setBusy({ id, done, total }), ctl.current.signal);
    } catch (e) {
      if (e.message !== 'cancelled' && e.name !== 'AbortError') setErr('The download stopped. Check your internet and try again; files already saved are kept.');
    }
    setBusy(null);
    setState(loadState());
  };
  const cancel = () => ctl.current && ctl.current.abort();
  const del = async (id) => { await remove(id); setState(loadState()); };

  const p = { state, busy, start, cancel, del };
  return (
    <div className="container narrow">
      <header className="page-head">
        <h1>Offline downloads</h1>
        <p className="muted" style={{ margin: 0 }}>Save content in this browser so it opens without internet. Saved files stay until you remove them or clear your browser data. Nothing is sent anywhere.</p>
      </header>
      {!ok && <p className="muted" role="alert">This browser cannot save files for offline use.</p>}
      {err && <p role="alert" style={{ color: 'var(--danger, #b3261e)' }}>{err}</p>}
      {ok && (
        <>
          <Item {...p} id="essentials" title="Essentials" hint="Book list, duas, glossary and the prayer book (small)" />
          <Item {...p} id="quran" title="Quran text" hint="All 114 surahs with translations" />
          <h2 style={{ marginTop: 24 }}>Hadith books</h2>
          {cols.map((c) => <Item {...p} key={c.id} id={`hadith:${c.id}`} title={c.en} hint={`${c.count} hadith`} />)}
        </>
      )}
    </div>
  );
}
