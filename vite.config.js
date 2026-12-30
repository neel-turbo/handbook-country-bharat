import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: './', // relative paths: the build runs from any folder or static host
  plugins: [react()],
  worker: { format: 'es' }, // the people check in src/lib/people.worker.js
  optimizeDeps: { exclude: ['onnxruntime-web'] },
  build: { target: 'es2022', chunkSizeWarningLimit: 1200, rolldownOptions: { output: { codeSplitting: { groups: [{ name: 'three', test: /node_modules[\\/]three[\\/]/ }, { name: 'vendor', test: /node_modules/ }] } } } },
})
