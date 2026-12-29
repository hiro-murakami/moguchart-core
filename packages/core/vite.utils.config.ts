import { defineConfig } from 'vite'

export default defineConfig({
  build: {
    emptyOutDir: false,
    copyPublicDir: false,
    lib: {
      entry: 'src/utils-entry.ts',
      fileName: () => 'utils.mjs',
      formats: ['es'],
    },
  },
})
