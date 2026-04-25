# ShareBite - Local Development Guide

ShareBite is a real-time food rescue platform built with React, Vite, Tailwind CSS, and Firebase.

## Prerequisites

Before you begin, ensure you have the following installed on your local machine:
- **Node.js** (v18.0.0 or higher)
- **npm** (comes with Node.js)

## Getting Started

### 1. Extract the Project
If you downloaded this as a ZIP, extract it to a folder. If you cloned it from GitHub, navigate to the project directory.

### 2. Install Dependencies
Run the following command in your terminal to install all required packages:
```bash
npm install
```

### 3. Firebase Configuration
The application uses Firebase for Authentication and Firestore. The configuration is already provided in `firebase-applet-config.json`. Ensure this file is in the root directory of your project.

### 4. Run the Development Server
Start the local development server:
```bash
npm run dev
```
By default, the application will be available at `http://localhost:3000`.

## Scripts

- `npm run dev`: Starts the Vite development server.
- `npm run build`: Compiles the application for production.
- `npm run preview`: Locally previews the production build.
- `npm run lint`: Runs TypeCheck to verify code integrity.

## Project Structure

- `src/`: Contains the application source code.
  - `components/`: Reusable UI components.
  - `hooks/`: Custom React hooks (e.g., `useAuth`).
  - `lib/`: Configuration and utility files (Firebase, utils).
  - `pages/`: Page-level components.
  - `types.ts`: TypeScript definitions.
- `firebase-applet-config.json`: Firebase environment configuration.
- `firestore.rules`: Security rules for the database.
