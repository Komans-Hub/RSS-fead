# Frontpage

A modern RSS / Atom feed reader built with React, TypeScript, Vite, and Zustand.

## Overview

`Frontpage` is a single-page application that provides a polished reading experience for RSS and Atom content. It includes a public landing page, authentication UI, guest mode, and a dashboard with feed organization and search capabilities.

## Key Features

- RSS 1.0, RSS 2.0, and Atom 1.0 support
- Guest demo mode with sample feeds
- Auth pages for sign-in and sign-up flows
- Dashboard with feed categories, saved items, search, and list views
- Responsive layout with light/dark theme support
- OPML import/export and feed management patterns

## Tech Stack

- React
- TypeScript
- Vite
- React Router DOM
- Zustand
- lucide-react
- date-fns
- fast-xml-parser

## Getting Started

### Install dependencies

```bash
npm install
```

### Run locally

```bash
npm run dev
```

Open the local development URL shown in the terminal (usually `http://localhost:5173`).

### Build for production

```bash
npm run build
```

### Preview production build

```bash
npm run preview
```

## Project Structure

- `src/main.tsx` — entry point
- `src/App.tsx` — root app component
- `src/router.tsx` — client-side routing
- `src/pages/` — landing, auth, and dashboard pages
- `src/components/` — UI components, layout, modals, feed views
- `src/stores/` — Zustand state management
- `src/hooks/` — custom hooks
- `src/utils/` — helpers and feed parsing utilities
- `src/styles/` — global and module CSS

## Notes

- The project is configured with Vite aliases for `@` to point to `src`.
- Guest mode loads mock feed data from `src/data/mockData.ts`.
- The app currently uses client-side routing and state, making it easy to extend with backend integration later.

## License

This project is provided as-is.
