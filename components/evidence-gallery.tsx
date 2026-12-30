"use client";
import { useEffect, useRef, useState } from "react";
import { Expand, ImageOff, X } from "lucide-react";
import type { EvidenceItem } from "@/lib/evidence";

function EvidenceImage({item,large=false}:{item:EvidenceItem;large?:boolean}) {
  const [failed,setFailed] = useState(false);
  if (failed) return <span className="evidence-missing"><ImageOff size={20}/> Image unavailable</span>;
  // eslint-disable-next-line @next/next/no-img-element
  return <img className={large ? "evidence-full" : "evidence-thumb"} src={"/api/evidence/"+encodeURIComponent(item.id)}
    alt={item.title} loading={large ? "eager" : "lazy"} onError={() => setFailed(true)}/>;
}
function Preview({item,onClose}:{item:EvidenceItem;onClose:()=>void}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { dialog.current?.showModal(); },[]);
  return <dialog ref={dialog} className="evidence-dialog" onClose={onClose}
    onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
    <div className="evidence-dialog-head"><div><small>Synthetic assessment evidence</small><h2>{item.title}</h2></div>
      <button className="button" aria-label="Close image preview" onClick={() => dialog.current?.close()}><X size={17}/></button></div>
    <EvidenceImage item={item} large/>
    <p>{item.description}</p><p className="body-copy">{item.grantName} · {item.month} · {item.category}</p>
    <details className="evidence-source-details"><summary>Source details</summary>
      <p>Indexed caption: {item.sourceDescription}</p><small>{item.usageNote} · {item.sourceFile}, row {item.sourceRow} · {item.id}</small>
    </details>
  </dialog>;
}
export function EvidenceCards({items,selectedIds,onSelect}:{items:EvidenceItem[];selectedIds?:string[];onSelect?:(id:string)=>void}) {
  const [preview,setPreview] = useState<EvidenceItem|null>(null);
  if (!items.length) return <p className="empty">No indexed evidence matches this selection.</p>;
  return <>
    <div className="evidence-grid">{items.map(item => <article className="evidence-card" key={item.id}>
      <button className="evidence-open" aria-label={`Preview ${item.title}, ${item.id}`} onClick={() => setPreview(item)}>
        <EvidenceImage key={item.id} item={item}/><span className="expand-icon"><Expand size={15}/></span>
      </button>
      <div><span className="evidence-category">{item.category}</span><b>{item.title}</b><p>{item.description}</p>
        <small>{item.grantName} · {item.month}</small><small>Synthetic assessment evidence</small>
        <a className="evidence-source-link" href={"/api/evidence/"+encodeURIComponent(item.id)} target="_blank" rel="noreferrer">Open image</a>
        {onSelect && <label className="evidence-check"><input type="checkbox" checked={selectedIds?.includes(item.id) ?? false}
          onChange={() => onSelect(item.id)}/> Include in report</label>}
      </div>
    </article>)}</div>
    {preview && <Preview key={preview.id} item={preview} onClose={() => setPreview(null)}/>}
  </>;
}
export function EvidenceGallery({grants}:{grants:{id:string;name:string}[]}) {
  const [items,setItems] = useState<EvidenceItem[]|null>(null);
  const [error,setError] = useState(""), [grant,setGrant] = useState(""), [category,setCategory] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/evidence",{signal:controller.signal}).then(async r => {
      if (!r.ok) throw new Error("Evidence index unavailable");
      setItems(await r.json());
    }).catch(e => { if (e.name !== "AbortError") setError(e.message); });
    return () => controller.abort();
  },[]);
  const categories = [...new Set((items ?? []).map(e => e.category))].sort();
  const filtered = (items ?? []).filter(e => (!grant || e.grantId === grant) && (!category || e.category === category));
  return <section className="panel gallery-panel"><div className="panel-head"><div><h2>Evidence & media gallery</h2>
    <p>Indexed synthetic assessment evidence across grants. Open a thumbnail to inspect its source details.</p></div></div>
    <div className="gallery-filters"><label className="select-field"><span>Grant</span>
      <select value={grant} onChange={e => setGrant(e.target.value)}><option value="">All grants</option>
        {grants.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}</select></label>
      <label className="select-field"><span>Evidence category</span><select value={category} onChange={e => setCategory(e.target.value)}>
        <option value="">All categories</option>{categories.map(c => <option key={c}>{c}</option>)}</select></label>
    </div>
    {error ? <p className="alert">{error}</p> : !items ? <p className="body-copy">Loading evidence index…</p> : <>
      <p className="body-copy">{filtered.length} indexed assets</p><EvidenceCards items={filtered}/>
    </>}
  </section>;
}
