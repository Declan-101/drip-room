import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, NavLink, Link } from 'react-router-dom';
import './App.scss';
import PhotoUpload from './PhotoUpload';
import { sampleClothes, addMissingSamples } from './sampleClothes';
import { prepareExampleWardrobe, addExampleOutfits } from './exampleOutfits';
const categories = ['Top', 'Bottom', 'Shoes', 'Outerwear', 'Accessory'];
const outfitCategories = ['Top', 'Bottom', 'Shoes', 'Outerwear', 'Accessory'];
const requiredCategories = ['Top', 'Bottom', 'Shoes'];
const starter = sampleClothes;
function readSaved(key, fallback) {
  try { const value = JSON.parse(localStorage.getItem(key)); return Array.isArray(value) ? value : fallback; }
  catch { return fallback; }
}
function Home({ items, outfits }) {
  return <section className="hero"><p className="eyebrow">YOUR STYLE, YOUR SPACE</p><h1>Make more of<br />what you own.</h1><p>Organise your wardrobe and put your next look together.</p><div className="actions"><Link className="button" to="/wardrobe">Open wardrobe</Link><Link className="button secondary" to="/builder">Build an outfit</Link></div><div className="stats"><p><strong>{items.length}</strong> wardrobe pieces</p><p><strong>{outfits.length}</strong> saved outfits</p></div></section>;
}
function Wardrobe({ items, setItems }) {
  const [filter, setFilter] = useState('All');
  const [editing, setEditing] = useState(null);
  const [photo, setPhoto] = useState('');
  const [photoBusy, setPhotoBusy] = useState(false);
  const [message, setMessage] = useState('');
  function save(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const name = data.get('name').trim();
    if (photoBusy) { setMessage('Wait for your photo to finish preparing.'); return; }
    if (!name) { setMessage('Enter a clothing name.'); return; }
    const item = { ...(editing || {}), id: editing?.id || crypto.randomUUID(), name, category: data.get('category'), color: data.get('color'), photo };
    if (!setItems(editing ? items.map(existing => existing.id === editing.id ? item : existing) : [...items, item])) return;
    setMessage(editing ? 'Item updated.' : 'Item added to your wardrobe.');
    setEditing(null); setPhoto(''); form.reset();
  }
  const visible = items.filter(item => filter === 'All' || item.category === filter);
  return <><div className="page-heading"><div><p className="eyebrow">YOUR COLLECTION</p><h1>My wardrobe</h1></div><label>Category<select value={filter} onChange={e => setFilter(e.target.value)}>{['All', ...categories].map(value => <option key={value}>{value}</option>)}</select></label></div>
    <div className="sample-wardrobe"><p>Try different looks with sample clothes, or add your own photos.</p><button type="button" className="secondary" onClick={() => { const next = addMissingSamples(items); if (setItems(next)) setMessage(next.length === items.length ? 'All sample clothes are already in your wardrobe.' : 'Sample clothes added. Your existing items are unchanged.'); }}>Add sample clothes</button></div>
    <h2 id="item-form-heading">{editing ? `Edit ${editing.name}` : 'Add a piece'}</h2>
    <form key={editing?.id || 'new'} className="add-form" onSubmit={save} aria-labelledby="item-form-heading">
      <label>Item name<input name="name" required maxLength="80" defaultValue={editing?.name || ''} placeholder="e.g. Blue denim jacket" /></label>
      <label>Category<select name="category" defaultValue={editing?.category || 'Top'}>{categories.map(value => <option key={value}>{value}</option>)}</select></label>
      <label>Colour<input name="color" type="color" defaultValue={editing?.color || '#a4b7a1'} /></label>
      <div className="form-photo"><PhotoUpload value={photo} onChange={setPhoto} onBusy={setPhotoBusy} name={editing?.name || 'new clothing item'} /></div>
      <button disabled={photoBusy}>{editing ? 'Save changes' : 'Add item'}</button>
      {editing && <button type="button" className="secondary" onClick={() => { setEditing(null); setPhoto(''); setPhotoBusy(false); setMessage('Editing cancelled.'); }}>Cancel</button>}
    </form>
    <p role="status">{message}</p>
    <div className="wardrobe-grid">{visible.map(item => <article className="piece" key={item.id}><PhotoUpload value={item.photo} name={item.name} onChange={photo => setItems(items.map(existing => existing.id === item.id ? { ...existing, photo } : existing))} /><h2>{item.name}</h2><p>{item.category}{item.sample && <span className="sample-tag">Sample</span>}</p>{item.source && <a className="photo-credit" href={item.source} target="_blank" rel="noreferrer">Photo source ↗</a>}<div className="card-actions"><button className="text-button" aria-label={`Edit ${item.name}`} onClick={() => { setEditing(item); setPhoto(item.photo || ''); setPhotoBusy(false); setMessage('Edit the item in the form above.'); }}>Edit</button><button className="text-button" onClick={() => { setItems(items.filter(other => other.id !== item.id)); if (editing?.id === item.id) { setEditing(null); setPhoto(''); setPhotoBusy(false); } setMessage('Item removed. Saved outfits keep their original pieces.'); }} aria-label={`Remove ${item.name}`}>Remove</button></div></article>)}</div>
    {!visible.length && <p>{items.length ? 'No pieces in this category yet.' : 'Add your first piece to get started.'}</p>}</>;
}
function Builder({ items, outfits, setOutfits, onAddExamples }) {
  const [selection, setSelection] = useState({});
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  function reset() { setEditingId(null); setName(''); setSelection({}); }
  function save(event) {
    event.preventDefault();
    const pieces = outfitCategories.map(category => items.find(item => item.id === selection[category] && item.category === category)).filter(Boolean);
    if (!name.trim() || requiredCategories.some(category => !pieces.some(piece => piece.category === category)) || outfitCategories.some(category => selection[category] && !pieces.some(piece => piece.category === category))) { setMessage('Name your outfit and select a top, bottom, and shoes from your wardrobe.'); return; }
    const outfit = { id: editingId || crypto.randomUUID(), name: name.trim(), items: pieces.map(item => ({ ...item })) };
    if (!setOutfits(editingId ? outfits.map(existing => existing.id === editingId ? outfit : existing) : [...outfits, outfit])) return;
    setMessage(editingId ? 'Outfit updated.' : 'Outfit saved.'); reset();
  }
  function edit(outfit) {
    const selected = {};
    outfit.items.forEach(piece => { if (items.some(item => item.id === piece.id && item.category === piece.category)) selected[piece.category] = piece.id; });
    setSelection(selected); setName(outfit.name); setEditingId(outfit.id);
    setMessage(outfit.items.some(piece => selected[piece.category] !== piece.id) ? 'One or more original pieces are no longer in your wardrobe. Choose replacements before saving.' : 'Edit your outfit in the form above.');
  }
  return <><p className="eyebrow">PUT IT TOGETHER</p><h1>Outfit builder</h1><div className="sample-wardrobe"><p>Start from an example or combine your own pieces. Jacket and accessory are optional.</p><button type="button" className="secondary" onClick={() => { if (onAddExamples()) setMessage('Example outfits are ready below. Click Edit to try different combinations.'); }}>Add example outfits</button></div><h2>{editingId ? 'Edit saved outfit' : 'Create an outfit'}</h2><form onSubmit={save}>
    <div className="builder-grid">{outfitCategories.map(category => {
      const chosen = items.find(item => item.id === selection[category] && item.category === category);
      return <label className="builder-slot" key={category}><div className="swatch" style={{ backgroundColor: chosen?.color || '#eae6df' }}>{chosen?.photo ? <img className="clothing-photo" src={chosen.photo} alt={chosen.name} /> : chosen?.name || `Choose ${category.toLowerCase()}`}</div>{category}{!requiredCategories.includes(category) && ' (optional)'}<select required={requiredCategories.includes(category)} value={chosen?.id || ''} onChange={e => setSelection({ ...selection, [category]: e.target.value })}><option value="">{requiredCategories.includes(category) ? `Select ${category.toLowerCase()}` : `No ${category.toLowerCase()}`}</option>{items.filter(item => item.category === category).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>;
    })}</div>
    <div className="actions"><label>Outfit name<input name="name" required maxLength="80" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Friday casual" /></label><button>{editingId ? 'Save outfit changes' : 'Save outfit'}</button>{editingId && <button type="button" className="secondary" onClick={() => { reset(); setMessage('Editing cancelled.'); }}>Cancel</button>}</div></form>
    <p role="status">{message}</p><h2 className="saved-heading">Saved outfits</h2>
    {!outfits.length && <p>Your saved outfits will appear here.</p>}
    <div className="outfit-list">{outfits.map(outfit => <article key={outfit.id}><h3>{outfit.name}{outfit.example && <span className="sample-tag">Example</span>}</h3><div className="outfit-photos">{outfit.items.map(item => item.photo && <img key={item.id} src={item.photo} alt={item.name} />)}</div><p>{outfit.items.map(item => item.name).join(' + ')}</p><div className="card-actions"><button className="text-button" onClick={() => edit(outfit)}>Edit {outfit.name}</button><button className="text-button" onClick={() => { setOutfits(outfits.filter(other => other.id !== outfit.id)); if (editingId === outfit.id) reset(); setMessage('Outfit removed.'); }}>Remove {outfit.name}</button></div></article>)}</div></>;
}
export default function App() {
  const [items, updateItems] = useState(() => readSaved('drip-room-items', starter));
  const [outfits, updateOutfits] = useState(() => readSaved('drip-room-outfits', []));
  const [storageError, setStorageError] = useState('');
  function persist(key, value, update) {
    try { localStorage.setItem(key, JSON.stringify(value)); update(value); setStorageError(''); return true; }
    catch { setStorageError('Your browser storage is full or unavailable. This change was not saved. Remove some photos or use a smaller image.'); return false; }
  }
  const setItems = value => persist('drip-room-items', value, updateItems);
  const setOutfits = value => persist('drip-room-outfits', value, updateOutfits);
  function installExamples() {
    const wardrobe = prepareExampleWardrobe(items);
    if (!setItems(wardrobe)) return false;
    return setOutfits(addExampleOutfits(wardrobe, outfits));
  }
  return <BrowserRouter><header><Link className="brand" to="/">DRIP ROOM<span>THE DIGITAL WARDROBE</span></Link><nav aria-label="Main navigation"><NavLink to="/">Home</NavLink><NavLink to="/wardrobe">My Wardrobe</NavLink><NavLink to="/builder">Outfit Builder</NavLink></nav></header><main>{storageError && <p role="alert">{storageError}</p>}<Routes><Route path="/" element={<Home items={items} outfits={outfits} />} /><Route path="/wardrobe" element={<Wardrobe items={items} setItems={setItems} />} /><Route path="/builder" element={<Builder items={items} outfits={outfits} setOutfits={setOutfits} onAddExamples={installExamples} />} /><Route path="*" element={<><h1>Page not found</h1><Link to="/">Home</Link></>} /></Routes></main><footer>Drip Room · Declan Wilde · Project 3</footer></BrowserRouter>;
}
