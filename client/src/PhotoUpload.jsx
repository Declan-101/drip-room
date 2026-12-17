import React, { useEffect, useRef, useState } from 'react';

// Store a smaller JPEG, rather than the original camera photo, in this local prototype.
export function preparePhoto(file) {
  return new Promise((resolve, reject) => {

    // Validate Supported Image Formats
    if (!file || !/^image\/(jpeg|png|webp)$/i.test(file.type)) {
      reject(
        new Error(
          'Choose a JPG, PNG, or WebP photo. Export HEIC photos as JPG first.'
        )
      );

      return;
    }

    // Validate Maximum File Size
    if (file.size > 20 * 1024 * 1024) {
      reject(new Error('Choose a photo smaller than 20 MB.'));
      return;
    }

    // Create Temporary Image URL
    const url = URL.createObjectURL(file);
    const image = new Image();

    // Handle Image Loading Errors
    const fail = () => {
      URL.revokeObjectURL(url);

      reject(
        new Error('This photo could not be opened. Try another image.')
      );
    };

    image.onerror = fail;

    // Process Image After Loading
    image.onload = () => {
      try {

        // Calculate Image Scaling
        const scale = Math.min(
          1,
          1000 / Math.max(image.naturalWidth, image.naturalHeight)
        );

        // Create Canvas for Image Resizing
        const canvas = document.createElement('canvas');

        canvas.width = Math.max(
          1,
          Math.round(image.naturalWidth * scale)
        );

        canvas.height = Math.max(
          1,
          Math.round(image.naturalHeight * scale)
        );

        const context = canvas.getContext('2d');

        // Apply White Background
        context.fillStyle = '#ffffff';

        context.fillRect(
          0,
          0,
          canvas.width,
          canvas.height
        );

        // Draw Resized Image
        context.drawImage(
          image,
          0,
          0,
          canvas.width,
          canvas.height
        );

        // Convert Image to Compressed JPEG
        const photo = canvas.toDataURL('image/jpeg', 0.8);

        // Release Temporary Image URL
        URL.revokeObjectURL(url);

        // Validate Compressed Image Size
        if (photo.length > 700000) {
          reject(
            new Error(
              'This photo is too detailed to save. Try a smaller image.'
            )
          );

          return;
        }

        resolve(photo);

      } catch {
        fail();
      }
    };

    // Begin Loading Image
    image.src = url;
  });
}

// Photo Upload Component
export default function PhotoUpload({
  value,
  onChange,
  name = 'clothing',
  onBusy
}) {

  // Photo Upload State
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  // Track Active Upload Requests
  const request = useRef(0);
  const latestChange = useRef(onChange);

  latestChange.current = onChange;

  // Reference Hidden File Input
  const input = useRef(null);

  // Invalidate Pending Requests When Component Unmounts
  useEffect(() => {
    return () => {
      request.current += 1;
    };
  }, []);

  // Receive and Process Selected Photos
  async function receive(files) {

    // Ignore Empty File Selections
    if (!files?.length) return;

    // Allow Only One Photo at a Time
    if (files.length !== 1) {
      setMessage('Drop one photo at a time.');
      return;
    }

    // Start New Upload Request
    const current = ++request.current;

    setBusy(true);
    onBusy?.(true);
    setMessage('Preparing photo…');

    try {

      // Prepare and Compress Selected Photo
      const photo = await preparePhoto(files[0]);

      // Ignore Outdated Upload Requests
      if (current !== request.current) return;

      // Save Prepared Photo
      const saved = await latestChange.current(photo);

      // Display Upload Result
      setMessage(
        saved === false
          ? 'Photo could not be saved. Free some browser storage and try again.'
          : 'Photo ready.'
      );

    } catch (error) {

      // Display Errors for Current Upload Request
      if (current === request.current) {
        setMessage(error.message);
      }

    } finally {

      // Reset Upload Status
      if (current === request.current) {
        setBusy(false);
        onBusy?.(false);
      }
    }
  }

  return (
    <div
      className={`photo-upload ${dragging ? 'dragging' : ''}`}

      // Handle Dragging Over Upload Area
      onDragOver={event => {
        event.preventDefault();
        event.dataTransfer.dropEffect = 'copy';
        setDragging(true);
      }}

      // Handle Leaving Upload Area
      onDragLeave={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setDragging(false);
        }
      }}

      // Handle Dropped Photo
      onDrop={event => {
        event.preventDefault();
        setDragging(false);
        receive(event.dataTransfer.files);
      }}
    >

      {/* Display Clothing Photo or Placeholder */}
      {value ? (
        <img
          className="clothing-photo"
          src={value}
          alt={name}
        />
      ) : (
        <div className="photo-placeholder">
          Drop a clothing photo here
        </div>
      )}

      {/* Photo Upload Controls */}
      <div className="photo-controls">

        {/* Choose or Replace Photo */}
        <button
          type="button"
          className="secondary"
          disabled={busy}
          onClick={() => input.current.click()}
        >
          {busy
            ? 'Preparing…'
            : value
              ? 'Replace photo'
              : 'Choose photo'}
        </button>

        {/* Remove Existing Photo */}
        {value && (
          <button
            type="button"
            className="text-button"
            disabled={busy}
            onClick={async () => {
              const saved = await onChange('');

              setMessage(
                saved === false
                  ? 'Photo could not be removed.'
                  : 'Photo removed.'
              );
            }}
          >
            Remove photo
          </button>
        )}
      </div>

      {/* Hidden File Selection Input */}
      <input
        ref={input}
        className="photo-input"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        aria-label={`Choose photo for ${name}`}
        onChange={event => {
          receive(event.target.files);
          event.target.value = '';
        }}
      />

      {/* Supported Image Formats */}
      <small>
        Drag a photo here or choose one from your library. JPG, PNG or WebP.
      </small>

      {/* Photo Upload Status Message */}
      <span className="photo-status" role="status">
        {message}
      </span>
    </div>
  );
}