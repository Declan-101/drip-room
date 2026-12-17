// Import React and React DOM
import React from 'react';
import { createRoot } from 'react-dom/client';

// Import Bootstrap Styles
import 'bootstrap/dist/css/bootstrap.min.css';

// Import Main Application Component
import App from './App';

// Render Application into the Root Element
createRoot(document.getElementById('root')).render(
  <App />
);