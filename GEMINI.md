## Project Overview

This is a lightweight, 100% client-side terminal-styled Base64 encoder and decoder built with React 19, TypeScript 6, and Vite 8. All encoding, decoding, and file processing happen locally in the browser with zero external scripts or network requests. It supports English, Chinese, Japanese, and Korean, light/dark terminal themes, RFC 4648 URL-safe and no-padding modes, and binary file upload/download.

**Key Technologies:**

*   **Frontend:** React 19, TypeScript 6 (`strict: true`), Vite 8
*   **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`, CSS-first theme tokens in `src/index.css`)
*   **State Management:** Zustand 5 (`src/store/i18n-store.ts`, `src/store/theme-store.ts`, `src/store/toast-store.ts`)
*   **Testing:** Vitest 5 (`src/lib/base64.test.ts`)

## Building and Running

### Prerequisites

*   Node.js v22+ (v24 LTS recommended)
*   npm

### Commands

```bash
# Install dependencies
npm install

# Start development server (http://localhost:5173)
npm run dev

# Run unit tests
npm test

# Lint codebase
npm run lint

# Typecheck and build for production (outputs to dist/)
npm run build
```

## Development Conventions

*   **Core Engine (`src/lib/base64.ts`):** Pure TypeScript Base64 utilities with strict validation (`Base64Error`), URL-safe/no-padding options, Data URL prefix parsing, and strict UTF-8 binary detection. All logic changes must include unit tests in `src/lib/base64.test.ts`.
*   **Zero External Runtime Requests:** Never add third-party runtime scripts or remote font CDNs to `index.html`.
*   **UI Components (`src/components/`):** Minimal, zero-bloat terminal components (`CmdButton`, `TerminalPanel`, `LanguageSelector`, `TerminalToaster`).
*   **Styling:** Tailwind CSS v4 tokens and theme variables live in `src/index.css`. Initial theme/language hydration happens synchronously in `index.html` to prevent FOUC.
*   **Strict TypeScript & Lint:** `tsconfig.app.json` runs with `strict: true` and `eslint.config.js` runs with full `react-hooks` recommended rules.
