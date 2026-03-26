# Gemini Project Context: Notes App

    2
    3 This file provides foundational instructions and architectural context for Gemini CLI when working on this repository.
    4
    5 ## Project Overview
    6 - **Frontend:** SvelteKit (TypeScript) located in the root `/src` and `/lib` directories.
    7 - **Backend:** Express.js (TypeScript) located in the `/server` directory.
    8 - **API Testing:** Postman collections and requests are stored in `/.postman` and `/postman`.
    9

10 ## Tech Stack & Conventions
11
12 ### Backend (Express)
13 - **Location:** `./server`
14 - **Pattern:** Controller-Service-Model architecture.
15 - `controllers/`: Handles HTTP requests/responses.
16 - `services/`: Contains core business logic.
17 - `routes/`: Defines API endpoints.
18 - `middlewares/`: Auth, error handling, and file uploads (Multer).
19 - **TypeScript:** Strict typing is required. Avoid `any` where possible.
20 - **Validation:** Always validate incoming request bodies in controllers or specialized middleware.
21
22 ### Frontend (SvelteKit)
23 - **Location:** Root `/src`
24 - **State Management:** Svelte stores located in `src/lib/` (e.g., `authStore.ts`).
25 - **Styling:** Vanilla CSS or Svelte-scoped CSS is preferred unless otherwise specified.
26 - **Components:** Logic-heavy components should be broken down into smaller, reusable pieces in `src/lib/components`.
27
28 ### API & Data
29 - **REST:** Follow RESTful principles for all `/server` endpoints.
30 - **Markdown (MD) Module:** Note the specific `md/` sub-directories in both controllers and services; these handle Markdown-specific operations.
31
32 ## Operational Workflows
33
34 ### Environment Setup
35 - Root `package.json` controls the SvelteKit frontend.
36 - `server/package.json` controls the Express backend.
37 - When installing packages, ensure you are in the correct directory.
38
39 ### Commands
40 - **Frontend Dev:** `npm run dev` (Root)
41 - **Backend Dev:** `npm run dev` (Inside `/server`)
42 - **Linting:** `npm run lint` (Root)
43
44 ## Engineering Mandates
45 1. **Surgical Updates:** When editing controllers or services, preserve existing error handling patterns.
46 2. **Dual-Stack Awareness:** Remember that changes to the backend API usually require corresponding updates to the frontend API calls or stores.
47 3. **Postman Sync:** If an API route changes, check if the corresponding Postman request in `/.postman/postman/collections/` needs an update.
48 4. **Security:** Never expose secrets or hardcode credentials. Use environment variables.
Why this works for you:

1.  Contextual Awareness: It explicitly tells me that your project is split into a root frontend and a /server backend, preventing me from getting lost in the directory structure.
2.  Architectural Integrity: By defining the Controller-Service pattern, I won't accidentally put business logic in your routes.
3.  Efficiency: It identifies where your stores and components are, so I can find files faster using glob or grep_search.
