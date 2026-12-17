import React, { useState, useEffect, useRef } from 'react';
import { BrowserRouter, Routes, Route, NavLink, Link } from 'react-router-dom';

// Application Styles
import './styles/App.scss';

// React Components
import PhotoUpload from './components/PhotoUpload';
import AccountForm from './components/AccountForm';

// Progressive Web Application
import InstallApp from './pwa/InstallApp';

// API Services
import { request, uploadWardrobePhotos } from './services/api';

// Utility Functions
import { styles, filterClothes } from './utils/wardrobeFilters';

// Sample Clothing and Example Outfits
import { sampleClothes, addMissingSamples } from './data/sampleClothes';
import { prepareExampleWardrobe, addExampleOutfits } from './data/exampleOutfits';

// Wardrobe and Outfit Configuration
const categories = ['Top', 'Bottom', 'Shoes', 'Outerwear', 'Accessory'];
const outfitCategories = ['Top', 'Bottom', 'Shoes', 'Outerwear', 'Accessory'];
const requiredCategories = ['Top', 'Bottom', 'Shoes'];
const starter = sampleClothes;

// Read Saved Local Storage Data
function readSaved(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return Array.isArray(value) ? value : fallback;
  } catch {
    return fallback;
  }
}

// Home Page Component
function Home({ items, outfits }) {

  const featured = [
    items.find(item => item.category === 'Top' && item.photo),
    items.find(item => item.category === 'Bottom' && item.photo),
    items.find(item => item.category === 'Shoes' && item.photo)
  ];

  return (
    <>
      {/* Hero Section */}
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">THE AFTER HOURS WARDROBE</p>

          <h1>
            GOOD FITS.<br />
            ALREADY<br />
            <em>YOURS.</em>
          </h1>

          <p>Your closet. Your style. A fresh way to put it all together.</p>

          <div className="actions">
            <Link className="button" to="/wardrobe">
              Open my wardrobe <span aria-hidden="true">↗</span>
            </Link>

            <Link className="button secondary" to="/builder">
              Build an outfit
            </Link>
          </div>

          {/* Wardrobe Statistics */}
          <div className="stats">
            <p>
              <strong>{items.length.toString().padStart(2, '0')}</strong> pieces in rotation
            </p>

            <p>
              <strong>{outfits.length.toString().padStart(2, '0')}</strong> looks on standby
            </p>
          </div>
        </div>

        {/* Featured Clothing Preview */}
        <div className="hero-art" aria-label="A preview of your wardrobe">
          <div className="orbit orbit-one" aria-hidden="true" />
          <div className="orbit orbit-two" aria-hidden="true" />

          <span className="art-label">
            THE DAILY ROTATION / 01
          </span>

          <div className="collage">
            {featured.map((item, i) => (
              <div
                className={`collage-card collage-card-${i}`}
                key={i}
              >
                <span className="piece-number">
                  0{i + 1} / {['TOP', 'BOTTOM', 'SHOES'][i]}
                </span>

                {item ? (
                  <img src={item.photo} alt={item.name} />
                ) : (
                  <div className="collage-empty">
                    Your next favourite
                  </div>
                )}

                <span className="collage-name">
                  {item?.name || 'Make it yours'}
                </span>
              </div>
            ))}
          </div>

          <span className="rotation-stamp">
            LESS SCROLL.<br />
            MORE STYLE.<span aria-hidden="true">↗</span>
          </span>

          <p className="art-footnote">
            A new look. Nothing new needed.
          </p>
        </div>
      </section>

      {/* Decorative Style Strip */}
      <div className="style-strip" aria-hidden="true">
        <span>YOUR CLOSET</span>
        <b>✳</b>
        <span>YOUR RULES</span>
        <b>✳</b>
        <span>ON REPEAT</span>
        <b>✳</b>
        <span>DRIP ROOM</span>
      </div>

      {/* Home Navigation Cards */}
      <section className="home-paths">
        <div>
          <p className="eyebrow">MAKE ROOM FOR YOUR STYLE</p>

          <h2>
            Your next look starts<br />
            with your own rotation.
          </h2>
        </div>

        <Link to="/wardrobe" className="path-card">
          <span>01 / COLLECT</span>

          <h3>
            All your pieces.<br />
            One place.
          </h3>

          <p>
            Drop in your clothing photos and build a wardrobe that feels like you.
          </p>

          <b aria-hidden="true">↗</b>
        </Link>

        <Link to="/builder" className="path-card">
          <span>02 / REMIX</span>

          <h3>
            Mix it up.<br />
            Save the fit.
          </h3>

          <p>
            Try new combinations, layer your favourites, and keep the good ones.
          </p>

          <b aria-hidden="true">↗</b>
        </Link>
      </section>
    </>
  );
}

// Wardrobe Page Component
function Wardrobe({ items, setItems }) {

  // Wardrobe State
  const [filter, setFilter] = useState('All');
  const [styleFilter, setStyleFilter] = useState('All');
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState(null);
  const [photo, setPhoto] = useState('');
  const [photoBusy, setPhotoBusy] = useState(false);
  const [message, setMessage] = useState('');

  const formRef = useRef(null);

  // Scroll to Clothing Editor
  function showEditor() {
    formRef.current?.scrollIntoView({ block: 'start' });

    formRef.current?.elements
      .namedItem('name')
      ?.focus({ preventScroll: true });
  }

  useEffect(() => {
    if (editing) {
      showEditor();
    }
  }, [editing]);

  // Save New or Edited Clothing Item
  async function save(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const data = new FormData(form);
    const name = data.get('name').trim();

    if (photoBusy) {
      setMessage('Wait for your photo to finish preparing.');
      return;
    }

    if (!name) {
      setMessage('Enter a clothing name.');
      return;
    }

    const item = {
      ...(editing || {}),
      id: editing?.id || crypto.randomUUID(),
      name,
      category: data.get('category'),
      color: data.get('color'),
      style: data.get('style'),
      photo
    };

    if (!await setItems(
      editing
        ? items.map(existing =>
            existing.id === editing.id ? item : existing
          )
        : [...items, item]
    )) {
      return;
    }

    setMessage(
      editing
        ? 'Item updated.'
        : 'Item added to your wardrobe.'
    );

    setEditing(null);
    setPhoto('');
    form.reset();
  }

  // Filter Visible Clothing Items
  const visible = filterClothes(items, {
    category: filter,
    style: styleFilter,
    query
  });

  return (
    <>
      {/* Wardrobe Heading */}
      <div className="page-heading">
        <div>
          <p className="eyebrow">YOUR COLLECTION</p>

          <h1>YOUR <em>ROTATION.</em></h1>

          <p className="page-intro">
            Every piece, in one place. Make it yours.
          </p>
        </div>

        <label>
          Category
          <select
            value={filter}
            onChange={e => setFilter(e.target.value)}
          >
            {['All', ...categories].map(value => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
      </div>

      {/* Search and Style Filters */}
      <div className="wardrobe-filters">
        <label>
          Search your wardrobe
          <input
            type="search"
            value={query}
            onChange={event => setQuery(event.target.value)}
            placeholder="Search pieces, styles or categories"
            maxLength={100}
          />
        </label>

        <label>
          Style
          <select
            value={styleFilter}
            onChange={event => setStyleFilter(event.target.value)}
          >
            {['All', ...styles].map(style => (
              <option key={style}>{style}</option>
            ))}
          </select>
        </label>

        <p role="status">
          {visible.length} of {items.length} pieces
        </p>
      </div>

      {/* Add Sample Clothing */}
      <div className="sample-wardrobe">
        <p>
          Try different looks with sample clothes, or add your own photos.
        </p>

        <button
          type="button"
          className="secondary"
          onClick={async () => {
            const next = addMissingSamples(items);

            if (await setItems(next)) {
              setMessage(
                next.length === items.length
                  ? 'All sample clothes are already in your wardrobe.'
                  : 'Sample clothes added. Your existing items are unchanged.'
              );
            }
          }}
        >
          Add sample clothes
        </button>
      </div>

      {/* Clothing Editor */}
      <h2 id="item-form-heading">
        {editing ? `Edit ${editing.name}` : 'Add a piece'}
      </h2>

      <form
        ref={formRef}
        key={editing?.id || 'new'}
        className="add-form"
        onSubmit={save}
        aria-labelledby="item-form-heading"
      >
        <label>
          Item name
          <input
            name="name"
            required
            maxLength="80"
            defaultValue={editing?.name || ''}
            placeholder="e.g. Blue denim jacket"
          />
        </label>

        <label>
          Category
          <select
            name="category"
            defaultValue={editing?.category || 'Top'}
          >
            {categories.map(value => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>

        <label>
          Style
          <select
            name="style"
            defaultValue={editing?.style || 'Casual'}
          >
            {styles.map(style => (
              <option key={style}>{style}</option>
            ))}
          </select>
        </label>

        <label>
          Colour
          <input
            name="color"
            type="color"
            defaultValue={editing?.color || '#a4b7a1'}
          />
        </label>

        {/* Clothing Photo Upload */}
        <div className="form-photo">
          <PhotoUpload
            value={photo}
            onChange={setPhoto}
            onBusy={setPhotoBusy}
            name={editing?.name || 'new clothing item'}
          />
        </div>

        <button disabled={photoBusy}>
          {editing ? 'Save changes' : 'Add item'}
        </button>

        {editing && (
          <button
            type="button"
            className="secondary"
            onClick={() => {
              setEditing(null);
              setPhoto('');
              setPhotoBusy(false);
              setMessage('Editing cancelled.');
            }}
          >
            Cancel
          </button>
        )}
      </form>

      <p role="status">{message}</p>

      {/* Clothing Collection Grid */}
      <div className="wardrobe-grid">
        {visible.map(item => (
          <article className="piece" key={item.id}>

            <PhotoUpload
              value={item.photo}
              name={item.name}
              onChange={photo =>
                setItems(
                  items.map(existing =>
                    existing.id === item.id
                      ? { ...existing, photo }
                      : existing
                  )
                )
              }
            />

            <h2>{item.name}</h2>

            <p>
              {item.category} / {item.style || 'Casual'}
              {item.sample && (
                <span className="sample-tag">Sample</span>
              )}
            </p>

            {item.source && (
              <a
                className="photo-credit"
                href={item.source}
                target="_blank"
                rel="noreferrer"
              >
                Photo source ↗
              </a>
            )}

            {/* Clothing Card Actions */}
            <div className="card-actions">
              <button
                className="text-button"
                aria-label={`Edit ${item.name}`}
                onClick={() => {
                  setEditing(item);
                  setPhoto(item.photo || '');
                  setPhotoBusy(false);
                  setMessage('Edit the item in the form above.');

                  if (editing === item) {
                    showEditor();
                  }
                }}
              >
                Edit
              </button>

              <button
                className="text-button"
                onClick={async () => {
                  if (!await setItems(
                    items.filter(other => other.id !== item.id)
                  )) {
                    return;
                  }

                  if (editing?.id === item.id) {
                    setEditing(null);
                    setPhoto('');
                    setPhotoBusy(false);
                  }

                  setMessage(
                    'Item removed. Saved outfits keep their original pieces.'
                  );
                }}
                aria-label={`Remove ${item.name}`}
              >
                Remove
              </button>
            </div>
          </article>
        ))}
      </div>

      {/* Empty Wardrobe Message */}
      {!visible.length && (
        <p>
          {items.length
            ? 'No pieces match these filters. Try another search or category.'
            : 'Add your first piece to get started.'}
        </p>
      )}
    </>
  );
}

// Outfit Builder Component
function Builder({ items, outfits, setOutfits, onAddExamples }) {

  // Outfit Builder State
  const [selection, setSelection] = useState({});
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');

  const formRef = useRef(null);

  // Scroll to Outfit Editor
  function showEditor() {
    formRef.current?.scrollIntoView({ block: 'start' });

    formRef.current?.elements
      .namedItem('name')
      ?.focus({ preventScroll: true });
  }

  useEffect(() => {
    if (editingId) {
      showEditor();
    }
  }, [editingId]);

  // Reset Outfit Form
  function reset() {
    setEditingId(null);
    setName('');
    setSelection({});
  }

  // Save New or Edited Outfit
  async function save(event) {
    event.preventDefault();

    const pieces = outfitCategories
      .map(category =>
        items.find(item =>
          item.id === selection[category] &&
          item.category === category
        )
      )
      .filter(Boolean);

    // Validate Required Clothing Categories
    if (
      !name.trim() ||
      requiredCategories.some(category =>
        !pieces.some(piece => piece.category === category)
      ) ||
      outfitCategories.some(category =>
        selection[category] &&
        !pieces.some(piece => piece.category === category)
      )
    ) {
      setMessage(
        'Name your outfit and select a top, bottom, and shoes from your wardrobe.'
      );

      return;
    }

    const outfit = {
      id: editingId || crypto.randomUUID(),
      name: name.trim(),
      items: pieces.map(item => ({ ...item }))
    };

    if (!await setOutfits(
      editingId
        ? outfits.map(existing =>
            existing.id === editingId ? outfit : existing
          )
        : [...outfits, outfit]
    )) {
      return;
    }

    setMessage(editingId ? 'Outfit updated.' : 'Outfit saved.');

    reset();
  }

  // Edit an Existing Outfit
  function edit(outfit) {
    const selected = {};

    outfit.items.forEach(piece => {
      if (items.some(item =>
        item.id === piece.id &&
        item.category === piece.category
      )) {
        selected[piece.category] = piece.id;
      }
    });

    setSelection(selected);
    setName(outfit.name);
    setEditingId(outfit.id);

    if (editingId === outfit.id) {
      showEditor();
    }

    setMessage(
      outfit.items.some(piece =>
        selected[piece.category] !== piece.id
      )
        ? 'One or more original pieces are no longer in your wardrobe. Choose replacements before saving.'
        : 'Edit your outfit in the form above.'
    );
  }

  return (
    <>
      {/* Outfit Builder Heading */}
      <div className="builder-heading">
        <p className="eyebrow">PUT IT TOGETHER</p>

        <h1>
          BUILD YOUR<br />
          <em>NEXT FIT.</em>
        </h1>

        <p className="page-intro">
          Good style is a combination. Find yours.
        </p>
      </div>

      {/* Example Outfits */}
      <div className="sample-wardrobe">
        <p>
          Start from an example or combine your own pieces. Jacket and accessory are optional.
        </p>

        <button
          type="button"
          className="secondary"
          onClick={async () => {
            if (await onAddExamples()) {
              setMessage(
                'Example outfits are ready below. Click Edit to try different combinations.'
              );
            }
          }}
        >
          Add example outfits
        </button>
      </div>

      <h2>
        {editingId ? 'Edit saved outfit' : 'Create an outfit'}
      </h2>

      {/* Outfit Selection Form */}
      <form ref={formRef} onSubmit={save}>

        <div className="builder-grid">
          {outfitCategories.map(category => {

            const chosen = items.find(item =>
              item.id === selection[category] &&
              item.category === category
            );

            return (
              <label className="builder-slot" key={category}>

                <div
                  className="swatch"
                  style={{
                    backgroundColor: chosen?.color || '#eae6df'
                  }}
                >
                  {chosen?.photo ? (
                    <img
                      className="clothing-photo"
                      src={chosen.photo}
                      alt={chosen.name}
                    />
                  ) : (
                    chosen?.name || `Choose ${category.toLowerCase()}`
                  )}
                </div>

                {category}
                {!requiredCategories.includes(category) && ' (optional)'}

                <select
                  required={requiredCategories.includes(category)}
                  value={chosen?.id || ''}
                  onChange={e =>
                    setSelection({
                      ...selection,
                      [category]: e.target.value
                    })
                  }
                >
                  <option value="">
                    {requiredCategories.includes(category)
                      ? `Select ${category.toLowerCase()}`
                      : `No ${category.toLowerCase()}`}
                  </option>

                  {items
                    .filter(item => item.category === category)
                    .map(item => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                </select>
              </label>
            );
          })}
        </div>

        {/* Outfit Name and Save Controls */}
        <div className="actions">
          <label>
            Outfit name
            <input
              name="name"
              required
              maxLength="80"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="e.g. Friday casual"
            />
          </label>

          <button>
            {editingId ? 'Save outfit changes' : 'Save outfit'}
          </button>

          {editingId && (
            <button
              type="button"
              className="secondary"
              onClick={() => {
                reset();
                setMessage('Editing cancelled.');
              }}
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      <p role="status">{message}</p>

      {/* Saved Outfit Collection */}
      <h2 className="saved-heading">Saved outfits</h2>

      {!outfits.length && (
        <p>Your saved outfits will appear here.</p>
      )}

      <div className="outfit-list">
        {outfits.map(outfit => (
          <article key={outfit.id}>

            <h3>
              {outfit.name}
              {outfit.example && (
                <span className="sample-tag">Example</span>
              )}
            </h3>

            <div className="outfit-photos">
              {outfit.items.map(item =>
                item.photo && (
                  <img
                    key={item.id}
                    src={item.photo}
                    alt={item.name}
                  />
                )
              )}
            </div>

            <p>
              {outfit.items.map(item => item.name).join(' + ')}
            </p>

            {/* Saved Outfit Actions */}
            <div className="card-actions">
              <button
                className="text-button"
                onClick={() => edit(outfit)}
              >
                Edit {outfit.name}
              </button>

              <button
                className="text-button"
                onClick={async () => {
                  if (!await setOutfits(
                    outfits.filter(other => other.id !== outfit.id)
                  )) {
                    return;
                  }

                  if (editingId === outfit.id) {
                    reset();
                  }

                  setMessage('Outfit removed.');
                }}
              >
                Remove {outfit.name}
              </button>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}

// Main Application Component
export default function App() {

  // Application State
  const [items, updateItems] = useState(() =>
    readSaved('drip-room-items', starter)
  );

  const [outfits, updateOutfits] = useState(() =>
    readSaved('drip-room-outfits', [])
  );

  const [storageError, setStorageError] = useState('');
  const [user, setUser] = useState(null);
  const [accountOpen, setAccountOpen] = useState(false);
  const [accountReady, setAccountReady] = useState(false);
  const [saving, setSaving] = useState(false);

  // Track Current Wardrobe and Saving Status
  const snapshot = useRef({
    items,
    outfits,
    revision: 0
  });

  const savingRef = useRef(false);

  // Apply Updated Wardrobe Data
  function apply(data) {
    snapshot.current = data;
    updateItems(data.items);
    updateOutfits(data.outfits);
  }

  // Load Private Account Wardrobe
  async function loadAccount(account) {
    const data = await request('/wardrobe');

    apply(data);
    setUser(account);
    setAccountOpen(false);
    setStorageError('');
  }

  // Restore Existing Account Session
  useEffect(() => {
    let active = true;

    request('/auth/session')
      .then(async data => {
        if (!active) {
          return;
        }

        if (data.user) {
          const wardrobe = await request('/wardrobe');

          if (active) {
            apply(wardrobe);
            setUser(data.user);
          }
        }
      })
      .catch(error => {
        if (active) {
          setStorageError(error.message);
        }
      })
      .finally(() => {
        if (active) {
          setAccountReady(true);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  // Save Wardrobe and Outfit Data
  async function persistData(next) {

    // Prevent Simultaneous Save Requests
    if (savingRef.current) {
      setStorageError(
        'Wait for the current change to finish saving.'
      );

      return false;
    }

    // Ensure Account Data Has Finished Loading
    if (!accountReady) {
      setStorageError(
        'Your wardrobe is still loading. Please wait.'
      );

      return false;
    }

    savingRef.current = true;
    setSaving(true);

    try {

      // Save Authenticated Account Data to Server
      if (user) {
        const saved = await request('/wardrobe', {
          method: 'PUT',
          body: {
            ...await uploadWardrobePhotos(next),
            revision: snapshot.current.revision
          }
        });

        apply(saved);

      } else {

        // Keep the account and the device demo separate.
        const oldItems = localStorage.getItem('drip-room-items');

        localStorage.setItem(
          'drip-room-items',
          JSON.stringify(next.items)
        );

        try {
          localStorage.setItem(
            'drip-room-outfits',
            JSON.stringify(next.outfits)
          );

        } catch (error) {

          // Restore Previous Data if Saving Fails
          if (oldItems === null) {
            localStorage.removeItem('drip-room-items');
          } else {
            localStorage.setItem('drip-room-items', oldItems);
          }

          throw error;
        }

        apply({
          ...next,
          revision: 0
        });
      }

      setStorageError('');
      return true;

    } catch (error) {
      setStorageError(
        error.message ||
        'Your browser storage is full. Remove some photos and try again.'
      );

      return false;

    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  // Update Wardrobe Items
  const setItems = value =>
    persistData({
      items: value,
      outfits: snapshot.current.outfits
    });

  // Update Saved Outfits
  const setOutfits = value =>
    persistData({
      items: snapshot.current.items,
      outfits: value
    });

  // Install Example Wardrobe and Outfits
  async function installExamples() {
    const wardrobe = prepareExampleWardrobe(items);

    return persistData({
      items: wardrobe,
      outfits: addExampleOutfits(wardrobe, outfits)
    });
  }

  // Sign Out and Restore Device Demo
  async function logout() {
    if (savingRef.current) {
      return;
    }

    try {
      await request('/auth/logout', {
        method: 'POST'
      });

      setUser(null);

      apply({
        items: readSaved('drip-room-items', starter),
        outfits: readSaved('drip-room-outfits', []),
        revision: 0
      });

      await request('/auth/session');

      setStorageError('');

    } catch (error) {
      setStorageError(error.message);
    }
  }

  return (
    <BrowserRouter>

      {/* Application Header */}
      <header>
        <Link className="brand" to="/">
          DRIP ROOM<span>THE DIGITAL WARDROBE</span>
        </Link>

        {/* Main Navigation */}
        <nav aria-label="Main navigation">
          <NavLink to="/">Home</NavLink>
          <NavLink to="/wardrobe">My Wardrobe</NavLink>
          <NavLink to="/builder">Outfit Builder</NavLink>
        </nav>

        {/* Account Controls */}
        <div className="account-controls">
          {user ? (
            <>
              <span>{user.name}</span>

              <button
                className="secondary"
                disabled={saving}
                onClick={logout}
              >
                Sign out
              </button>
            </>
          ) : (
            <button
              disabled={!accountReady}
              onClick={() => setAccountOpen(true)}
            >
              Sign in / Join
            </button>
          )}
        </div>
      </header>

      {/* Main Application Content */}
      <main>

        {/* PWA Installation */}
        <InstallApp />

        {/* Account Synchronisation Status */}
        <p className="sync-status" role="status">
          {saving
            ? 'Saving…'
            : user
              ? 'Private wardrobe · saved to your account'
              : accountReady
                ? 'Device demo · sign in to save across devices'
                : 'Loading your wardrobe…'}
        </p>

        {/* Storage and Account Errors */}
        {storageError && (
          <p role="alert">{storageError}</p>
        )}

        {/* Import Device Demo into Private Account */}
        {user && (
          <div className="import-demo">
            <button
              type="button"
              className="text-button"
              disabled={saving}
              onClick={async () => {

                if (!window.confirm(
                  'Copy the device demo into this account? Existing account items and outfits will be kept.'
                )) {
                  return;
                }

                const deviceItems = readSaved(
                  'drip-room-items',
                  []
                );

                const deviceOutfits = readSaved(
                  'drip-room-outfits',
                  []
                );

                // Merge Data Without Duplicating Existing Items
                const merge = (current, incoming) => [
                  ...current,
                  ...incoming.filter(item =>
                    !current.some(existing =>
                      existing.id === item.id
                    )
                  )
                ];

                await persistData({
                  items: merge(items, deviceItems),
                  outfits: merge(outfits, deviceOutfits)
                });
              }}
            >
              Copy device demo into my account
            </button>
          </div>
        )}

        {/* Account Form and Application Routes */}
        {accountOpen ? (
          <AccountForm
            onSuccess={loadAccount}
            onClose={() => setAccountOpen(false)}
          />
        ) : (
          <Routes>

            {/* Home Page */}
            <Route
              path="/"
              element={
                <Home
                  items={items}
                  outfits={outfits}
                />
              }
            />

            {/* Wardrobe Page */}
            <Route
              path="/wardrobe"
              element={
                <Wardrobe
                  items={items}
                  setItems={setItems}
                />
              }
            />

            {/* Outfit Builder Page */}
            <Route
              path="/builder"
              element={
                <Builder
                  items={items}
                  outfits={outfits}
                  setOutfits={setOutfits}
                  onAddExamples={installExamples}
                />
              }
            />

            {/* Page Not Found */}
            <Route
              path="*"
              element={
                <>
                  <h1>Page not found</h1>
                  <Link to="/">Home</Link>
                </>
              }
            />

          </Routes>
        )}
      </main>

      {/* Application Footer */}
      <footer>
        <strong>YOUR CLOSET. YOUR STYLE.</strong>
        <span>DRIP ROOM / Declan Wilde · Project 3</span>
      </footer>

    </BrowserRouter>
  );
}