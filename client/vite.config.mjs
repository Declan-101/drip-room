import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Vite Application Configuration
export default defineConfig({

  // Enable React Plugin
  plugins: [
    react()
  ],

  // Production Build Configuration
  build: {
    outDir: 'build'
  },

  // Development Server Configuration
  server: {

    // Forward API Requests to Backend Server
    proxy: {
      '/api': 'http://127.0.0.1:3008'
    }
  },

  // Vitest Testing Configuration
  test: {

    // Simulate Browser Environment
    environment: 'jsdom',

    // Enable Global Testing Functions
    globals: true,

    // Load Test Environment Setup
    setupFiles: [
      './src/tests/setupTests.js'
    ],

    // Restore Mocked Functions Between Tests
    restoreMocks: true
  }
});