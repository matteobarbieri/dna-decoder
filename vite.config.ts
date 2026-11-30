/// <reference types="vitest/config" />
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
  // GitHub Pages serves a project page under /<repo>/; the deploy workflow sets BASE_PATH.
  base: process.env.BASE_PATH ?? '/',
  // Unknown paths 404 in dev instead of falling back to the Decode page at the root.
  appType: 'mpa',
  // Multi-page entries. Vite 8 uses the top-level `input` as the default for
  // build.rolldownOptions.input. Decode is the site root; decode/ only redirects there.
  input: {
    decode: resolve(import.meta.dirname, 'index.html'),
    encode: resolve(import.meta.dirname, 'encode/index.html'),
    'decode-redirect': resolve(import.meta.dirname, 'decode/index.html'),
  },
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
  },
});
