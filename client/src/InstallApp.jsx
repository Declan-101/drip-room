import React, { useEffect, useState } from 'react';

// Progressive Web App Installation Component
export default function InstallApp() {

  // Installation, Update and Connection State
  const [prompt, setPrompt] = useState(null);
  const [update, setUpdate] = useState(null);
  const [offline, setOffline] = useState(!navigator.onLine);

  useEffect(() => {

    // Capture Browser Installation Prompt
    const install = event => {
      event.preventDefault();
      setPrompt(event);
    };

    // Clear Prompt After Installation
    const installed = () => setPrompt(null);

    // Monitor Internet Connection
    const online = () => setOffline(!navigator.onLine);

    let mounted = true;

    // Register Browser Event Listeners
    window.addEventListener('beforeinstallprompt', install);
    window.addEventListener('appinstalled', installed);
    window.addEventListener('online', online);
    window.addEventListener('offline', online);

    // Register Service Worker in Production
    if ('serviceWorker' in navigator && import.meta.env.PROD) {
      navigator.serviceWorker
        .register('/sw.js')
        .then(registration => {

          // Prevent Updates After Component Unmounts
          if (!mounted) return;

          // Check for Waiting Service Worker
          if (registration.waiting) {
            setUpdate(registration.waiting);
          }

          // Detect New Application Versions
          registration.addEventListener('updatefound', () => {
            const worker = registration.installing;

            worker?.addEventListener('statechange', () => {
              if (
                mounted &&
                worker.state === 'installed' &&
                navigator.serviceWorker.controller
              ) {
                setUpdate(worker);
              }
            });
          });
        })
        .catch(() => {
          /* App still works online if installation is unavailable. */
        });
    }

    // Clean Up Event Listeners
    return () => {
      mounted = false;

      window.removeEventListener('beforeinstallprompt', install);
      window.removeEventListener('appinstalled', installed);
      window.removeEventListener('online', online);
      window.removeEventListener('offline', online);
    };
  }, []);

  return (
    <>
      {/* Offline Connection Notification */}
      {offline && (
        <p className="offline-notice" role="status">
          You’re offline. Your device demo is available; account changes need a connection.
        </p>
      )}

      {/* Installation and Update Controls */}
      {(prompt || update) && (
        <div className="install-controls">

          {/* Install Application Button */}
          {prompt && (
            <button
              type="button"
              className="text-button"
              onClick={async () => {
                await prompt.prompt();
                await prompt.userChoice;

                setPrompt(null);
              }}
            >
              Install Drip Room ↗
            </button>
          )}

          {/* Application Update Button */}
          {update && (
            <button
              type="button"
              className="text-button"
              onClick={() => {

                // Confirm Before Reloading Application
                if (!window.confirm(
                  'Reload to update Drip Room? Finish and save any edits first.'
                )) {
                  return;
                }

                // Reload When Updated Service Worker Takes Control
                navigator.serviceWorker.addEventListener(
                  'controllerchange',
                  () => window.location.reload(),
                  { once: true }
                );

                // Activate Waiting Service Worker
                update.postMessage('SKIP_WAITING');
              }}
            >
              New version available · reload
            </button>
          )}
        </div>
      )}
    </>
  );
}