import path from 'path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      jspdf: path.resolve(__dirname, 'src/utils/pdfStub.ts'),
      html2canvas: path.resolve(__dirname, 'src/utils/pdfStub.ts'),
      jszip: path.resolve(__dirname, 'src/utils/pdfStub.ts'),
    },
  },
  server: { port: 4178, host: '127.0.0.1' },
});
