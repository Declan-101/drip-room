let csrf = '';
export async function request(path, { method = 'GET', body } = {}) {
  let response;
  try { response = await fetch(`/api${path}`, { method, credentials: 'same-origin', headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(method !== 'GET' ? { 'X-CSRF-Token': csrf } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }); }
  catch { throw new Error('You are offline or the server is unavailable. Reconnect and try again.'); }
  if (!response.headers.get('content-type')?.includes('application/json')) throw new Error('Account server is unavailable. Your device wardrobe is still available.');
  const data = await response.json(); if (data.csrf) csrf = data.csrf;
  if (!response.ok) { const error = new Error(data.error || 'Could not save. Try again.'); error.status = response.status; throw error; }
  return data;
}

export async function uploadWardrobePhotos(data) {
  const converted = new Map();
  async function itemWithPhoto(item) {
    if (!item.photo?.startsWith('data:')) return item;
    if (!converted.has(item.photo)) converted.set(item.photo, request('/photos', {method:'POST',body:{photo:item.photo}}).then(data=>data.photo));
    return {...item, photo:await converted.get(item.photo)};
  }
  const items=[];for(const item of data.items)items.push(await itemWithPhoto(item));
  const outfits=[];for(const outfit of data.outfits){const pieces=[];for(const item of outfit.items)pieces.push(await itemWithPhoto(item));outfits.push({...outfit,items:pieces});}
  return {...data,items,outfits};
}
