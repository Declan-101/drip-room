import React, { useEffect, useRef, useState } from 'react';

// Store a smaller JPEG, rather than the original camera photo, in this local prototype.
export function preparePhoto(file) {
  return new Promise((resolve, reject) => {
    if (!file || !/^image\/(jpeg|png|webp)$/i.test(file.type)) {
      reject(new Error('Choose a JPG, PNG, or WebP photo. Export HEIC photos as JPG first.')); return;
    }
    if (file.size > 20 * 1024 * 1024) { reject(new Error('Choose a photo smaller than 20 MB.')); return; }
    const url = URL.createObjectURL(file);
    const image = new Image();
    const fail = () => { URL.revokeObjectURL(url); reject(new Error('This photo could not be opened. Try another image.')); };
    image.onerror = fail;
    image.onload = () => {
      try {
        const scale = Math.min(1, 1000 / Math.max(image.naturalWidth, image.naturalHeight));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
        const context = canvas.getContext('2d');
        context.fillStyle = '#ffffff'; context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        const photo = canvas.toDataURL('image/jpeg', 0.8);
        URL.revokeObjectURL(url);
        if (photo.length > 700000) { reject(new Error('This photo is too detailed to save. Try a smaller image.')); return; }
        resolve(photo);
      } catch { fail(); }
    };
    image.src = url;
  });
}

export default function PhotoUpload({ value, onChange, name = 'clothing', onBusy }) {
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const request = useRef(0);
  const latestChange = useRef(onChange);
  latestChange.current = onChange;
  const input = useRef(null);
  useEffect(() => () => { request.current += 1; }, []);
  async function receive(files) {
    if (!files?.length) return;
    if (files.length !== 1) { setMessage('Drop one photo at a time.'); return; }
    const current = ++request.current;
    setBusy(true); onBusy?.(true); setMessage('Preparing photo…');
    try {
      const photo = await preparePhoto(files[0]);
      if (current !== request.current) return;
      const saved = await latestChange.current(photo);
      setMessage(saved === false ? 'Photo could not be saved. Free some browser storage and try again.' : 'Photo ready.');
    } catch (error) { if (current === request.current) setMessage(error.message); }
    finally { if (current === request.current) { setBusy(false); onBusy?.(false); } }
  }
  return <div className={`photo-upload ${dragging ? 'dragging' : ''}`} onDragOver={event => { event.preventDefault(); event.dataTransfer.dropEffect = 'copy'; setDragging(true); }} onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget)) setDragging(false); }} onDrop={event => { event.preventDefault(); setDragging(false); receive(event.dataTransfer.files); }}>
    {value ? <img className="clothing-photo" src={value} alt={name} /> : <div className="photo-placeholder">Drop a clothing photo here</div>}
    <div className="photo-controls"><button type="button" className="secondary" disabled={busy} onClick={() => input.current.click()}>{busy ? 'Preparing…' : value ? 'Replace photo' : 'Choose photo'}</button>{value && <button type="button" className="text-button" disabled={busy} onClick={async () => { const saved = await onChange(''); setMessage(saved === false ? 'Photo could not be removed.' : 'Photo removed.'); }}>Remove photo</button>}</div>
    <input ref={input} className="photo-input" type="file" accept="image/jpeg,image/png,image/webp" aria-label={`Choose photo for ${name}`} onChange={event => { receive(event.target.files); event.target.value = ''; }} />
    <small>Drag a photo here or choose one from your library. JPG, PNG or WebP.</small><span className="photo-status" role="status">{message}</span>
  </div>;
}
