# Base64 Text Converter

A lightweight, 100% client-side terminal-styled Base64 encoder & decoder. Zero external runtime scripts, zero external font requests — your data never leaves the browser.

## Features

- **Bidirectional live & manual conversion** for UTF-8 text (full CJK & Emoji support)
- **RFC 4648 URL-Safe (`-` / `_`)** and **No-Padding** toggles for JWT and URL tokens
- **File drag-and-drop & picker encoding** (up to 10 MB) for both text and binary files
- **Strict UTF-8 binary detection**: valid binary Base64 / Data URLs are safely detected and can be downloaded directly as files
- **Multi-language UI**: Chinese (`zh`), English (`en`), Japanese (`ja`), Korean (`ko`)
- **Paper / Phosphor terminal themes** with zero-FOUC startup persistence
- **Keyboard shortcuts**: `⌘/Ctrl+Enter` convert, `⌘/Ctrl+Shift+K` clear all

## Tech Stack

- **React 19** + **TypeScript 6** (`strict: true`) + **Vite 8**
- **Tailwind CSS v4** (`@tailwindcss/vite`)
- **Zustand 5** + **Lucide React**
- **Vitest 5** + **ESLint 9**

## Quick Start

```bash
# Install dependencies (Node.js 22+ / 24 LTS recommended)
npm install

# Start development server (http://localhost:5173)
npm run dev

# Run unit tests
npm test

# Run linter
npm run lint

# Build for production
npm run build
```
