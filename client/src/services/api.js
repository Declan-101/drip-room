
// Store CSRF Security Token
let csrf = '';

// Handle API Requests
export async function request(path, { method = 'GET', body } = {}) {
  let response;

  // Send Request to the Server
  try {
    response = await fetch(`/api${path}`, {
      method,
      credentials: 'same-origin',

      headers: {
        ...(body
          ? { 'Content-Type': 'application/json' }
          : {}),

        ...(method !== 'GET'
          ? { 'X-CSRF-Token': csrf }
          : {})
      },

      ...(body
        ? { body: JSON.stringify(body) }
        : {})
    });

  } catch {
    throw new Error(
      'You are offline or the server is unavailable. Reconnect and try again.'
    );
  }

  // Validate Server Response Format
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new Error(
      'Account server is unavailable. Your device wardrobe is still available.'
    );
  }

  // Parse Server Response
  const data = await response.json();

  // Update CSRF Security Token
  if (data.csrf) {
    csrf = data.csrf;
  }

  // Handle Unsuccessful Requests
  if (!response.ok) {
    const error = new Error(
      data.error || 'Could not save. Try again.'
    );

    error.status = response.status;

    throw error;
  }

  return data;
}

// Upload Wardrobe and Outfit Photos
export async function uploadWardrobePhotos(data) {

  // Prevent Duplicate Photo Uploads
  const converted = new Map();

  // Convert Local Photos to Server-Stored Photos
  async function itemWithPhoto(item) {

    // Skip Photos That Are Already Stored or Unavailable
    if (!item.photo?.startsWith('data:')) {
      return item;
    }

    // Upload Photo if It Has Not Already Been Processed
    if (!converted.has(item.photo)) {
      converted.set(
        item.photo,
        request('/photos', {
          method: 'POST',
          body: {
            photo: item.photo
          }
        }).then(data => data.photo)
      );
    }

    return {
      ...item,
      photo: await converted.get(item.photo)
    };
  }

  // Process Individual Wardrobe Items
  const items = [];

  for (const item of data.items) {
    items.push(await itemWithPhoto(item));
  }

  // Process Saved Outfits
  const outfits = [];

  for (const outfit of data.outfits) {
    const pieces = [];

    for (const item of outfit.items) {
      pieces.push(await itemWithPhoto(item));
    }

    outfits.push({
      ...outfit,
      items: pieces
    });
  }

  // Return Updated Wardrobe and Outfit Data
  return {
    ...data,
    items,
    outfits
  };
}
