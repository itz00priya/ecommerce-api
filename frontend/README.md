# ShopKart Frontend

React 18 + Vite + Tailwind CSS frontend for the Django REST e-commerce backend.

## Prerequisites

- Node.js 18+ and npm
- Running Django REST backend (default: `http://127.0.0.1:8000`)

## Setup & Run

1. Install dependencies:

   ```bash
   npm install
   ```

2. Configure environment variables (optional; defaults to `http://127.0.0.1:8000/api`):

   ```bash
   cp .env.example .env
   ```

   > **Note on CORS during local development:** If the Django backend does not have CORS enabled for `http://localhost:5173`, set `VITE_API_URL=/api` in `.env` to use the built-in Vite dev proxy in `vite.config.js`.

3. Start the development server:

   ```bash
   npm run dev
   ```

   The app runs at **http://localhost:5173**.

## Build for Production

```bash
npm run build
```

