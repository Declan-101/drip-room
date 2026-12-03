import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({plugins:[react()],build:{outDir:'build'},server:{proxy:{'/api':'http://127.0.0.1:3008'}},test:{environment:'jsdom',globals:true,setupFiles:['./src/setupTests.js'],restoreMocks:true}});
