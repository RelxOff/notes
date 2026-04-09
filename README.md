# Notes Project

This project is a full-stack application designed for managing and editing digital notes. It features a robust backend for data persistence and authentication, paired with a modern frontend for a seamless user experience.

## Getting Started

Follow these instructions to get a copy of the project up and running on your local machine for development and testing purposes.

### Prerequisites

* **Node.js**: Ensure you have Node.js installed.
* **Git**: To clone and pull the latest changes.
* **Supabase**: To save data in buckets and databases. (you can use something else if you want but then you would have to alter the code a bit)

### Installation & Setup

1. **Pull the latest changes** Before starting, ensure your local branches are up to date:
   ```bash
   git pull origin main
   ```

2. **Install Dependencies** You need to install packages in three different locations:
   * **Root:** `npm install`
   * **Backend:** `cd backend && npm install && cd ..`
   * **Frontend:** `cd frontend && npm install && cd ..`

3. **Environment Variables** ⚠️ **Note:** The `.env` files are missing from the repository for security reasons. You must create your own `.env` files in the following directories:

   **Frontend (`frontend/.env`):**
   * `PUBLIC_BEARER_TOKEN`

   **Backend (`backend/.env`):**
   * `SUPABASE_URL`
   * `SUPABASE_PUBLISHABLE_KEY`
   * `SUPABASE_SERVICE_KEY`
   * `PRIVATE_JWT_SECRET`
   * `MASTER_PASSWORD`
   * `SERVER_PORT=3000`
   * `WEB_CLIENT_PORT=3001`

### Running the Application

To start the development servers for both the frontend and backend simultaneously, run the following command from the **root** directory:

```bash
npm run dev
```