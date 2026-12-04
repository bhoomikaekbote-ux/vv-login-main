# VV Login

VV Login is a small login and signup example with a React frontend, an Express API, and MongoDB Atlas.

## Project layout

```text
backend/             Express API and MongoDB models
frontend/            React + TypeScript app built with Vite
shared/types.ts      Types shared by the API and frontend
.env.example         Backend environment-variable template
```

The frontend and backend are separate apps. Run them in two terminals while developing.

## Requirements

- [Bun](https://bun.sh/) for installing packages and running the backend
- [MongoDB Atlas](https://www.mongodb.com/atlas) or another MongoDB connection string

## Setup

1. Install the workspace dependencies from the project root:

   ```sh
   bun install
   ```

2. Copy `.env.example` to `.env` in the project root and set `MONGODB_URI` to your database connection string. Keep `.env` private.

3. Start the API from the project root:

   ```sh
   bun run dev:backend
   ```

   The API listens on `http://localhost:3000`.

4. In a second terminal, start the React app:

   ```sh
   bun run dev:frontend
   ```

   Open the URL printed by Vite (normally `http://localhost:5173`). Vite proxies `/api` requests to the local backend.

## Separate frontend/backend deployment

- Deploy `backend/` as a Bun application and configure `MONGODB_URI`, `PORT`, and `FRONTEND_ORIGIN`. `FRONTEND_ORIGIN` must be the exact origin hosting the frontend.
- Build the frontend with `bun run build:frontend`. Set `VITE_API_BASE_URL` to the public API origin at build time when the frontend and API are on different origins.
- Host the generated `frontend/dist/` directory on a static web host with SPA fallback enabled so `/dashboard` serves `index.html`.

## Useful commands

| Command | Description |
| --- | --- |
| `bun run dev:backend` | Start the API with watch mode |
| `bun run dev:frontend` | Start the Vite development server |
| `bun run start:backend` | Start the API without watch mode |
| `bun run typecheck:backend` | Type-check the API |
| `bun run typecheck:frontend` | Type-check the React app |
| `bun run build:frontend` | Type-check and build the frontend |

The API includes signup, login, profile editing, and account deletion endpoints under `/api`. The frontend stores the signed-in user in `localStorage`, matching the original example's behavior.
