# Gemini Project Context: Notes App

This file provides foundational instructions and architectural context for Gemini CLI when working on this repository.

## Project Overview

- **Frontend:** SvelteKit (TypeScript) located in the `/frontend` directory.
- **Backend:** Express.js (TypeScript) located in the `/backend` directory.
- **API Testing:** Postman collections and requests are stored in `/.postman` and `/postman`.

## Tech Stack & Conventions

### Backend (Express)

- **Location:** `./backend`
- **Pattern:** Controller-Service-Model architecture.
- `controllers/`: Handles HTTP requests/responses.
- `services/`: Contains core business logic.
- `routes/`: Defines API endpoints.
- `middlewares/`: Auth, error handling, and file uploads (Multer).
- **TypeScript:** Strict typing is required. Avoid `any` where possible.
- **Validation:** Always validate incoming request bodies in controllers or specialized middleware.

### Frontend (SvelteKit)

- **Location:** `./frontend`
- **State Management:** Svelte stores located in `frontend/src/lib/` (e.g., `authStore.ts`).
- **Styling:** Vanilla CSS or Svelte-scoped CSS is preferred unless otherwise specified.
- **Components:** Logic-heavy components should be broken down into smaller, reusable pieces in `frontend/src/lib/components`.

### API & Data

- **REST:** Follow RESTful principles for all backend endpoints.
- **Markdown (MD) Module:** Note the specific `md/` sub-directories in both controllers and services; these handle Markdown-specific operations.

## Operational Workflows

### Environment Setup

- `frontend/package.json` controls the SvelteKit frontend.
- `backend/package.json` controls the Express backend.
- When installing packages, ensure you are in the correct directory.

### Commands

- **Root Dev:** `npm run dev` (Runs both frontend and backend)
- **Frontend Dev:** `npm run dev` (Inside `/frontend`)
- **Backend Dev:** `npm run dev` (Inside `/backend`)
- **Linting:** `npm run lint` (Inside `/frontend`)

## Engineering Mandates

1. **Surgical Updates:** When editing controllers or services, preserve existing error handling patterns.
2. **Dual-Stack Awareness:** Remember that changes to the backend API usually require corresponding updates to the frontend API calls or stores.
3. **Postman Sync:** If an API route changes, check if the corresponding Postman request in `/.postman/postman/collections/` needs an update.
4. **Security:** Never expose secrets or hardcode credentials. Use environment variables.

## General Instructions

- When you generate new code, follow the existing coding style.
- Ensure all new functions, classes or big statements/ parts are commented/ explained as simple as possible and try to use as less words as possible. (and follow the existing commenting style)

## Coding Style

- Use 2 spaces for indentation.
- Prefix interface names with `I` (for example, `IUserService`).
- Always use strict equality (`===` and `!==`).
- For a one line if statement dont use these "{}" braces (e.g. `if (true) throw new Error;`).
- Dont use conditional statements with "?" and ":" involved (e.g. do not use `const test === example ? ex1 : ex2;`)
- If a code snippet needs manual change from the user (me) or the user has something todo himself mark the snippet with `//!` or `// todo` (follow the style of commenting with the "Better Comments" extension).
