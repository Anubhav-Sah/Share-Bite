# ShareBite 🍎
**A community-driven platform connecting surplus food donors with those in need through real-time local reservations.**

ShareBite facilitates the efficient distribution of surplus food by allowing donors (businesses or individuals) to list extra food and receivers to reserve it for pickup.

---

## 🚀 Tech Stack

### Frontend
- **Framework:** [React 19](https://react.dev/)
- **Build Tool:** [Vite](https://vitejs.dev/)
- **Styling:** [Tailwind CSS 4](https://tailwindcss.com/)
- **Animations:** [Framer Motion (motion/react)](https://www.framer.com/motion/)
- **Icons:** [Lucide React](https://lucide.dev/)
- **Routing:** [React Router 7](https://reactrouter.com/)
- **Date Handling:** [date-fns](https://date-fns.org/)

### Backend & Infrastructure
- **Database:** [Firebase Firestore](https://firebase.google.com/docs/firestore) (NoSQL Real-time Database)
- **Authentication:** [Firebase Auth](https://firebase.google.com/docs/auth) (Google Login)
- **Security:** Firestore Security Rules (Attribute-Based Access Control)

---

## 📂 Project Structure

```text
src/
├── components/       # UI components (Button, Navbar, FoodCard, etc.)
├── hooks/            # Custom hooks (useAuth for context)
├── lib/              # Core configs (firebase.ts, error-handler.ts)
├── pages/            # View components
│   ├── auth/         # Login & Role Selection
│   ├── donor/        # Donor Dashboard & Listing Management
│   └── receiver/     # Marketplace & Reservation tracking
├── types/            # TypeScript interfaces
└── App.tsx           # Main router & App layout
```

---

## ⚙️ Core Implementation Details

### 1. Unified Authentication & RBAC
- **Google Authentication:** Managed via Firebase Auth `signInWithPopup`.
- **Role System:** New users select a role (`donor` or `receiver`) upon first login, which is persisted in their Firestore profile.
- **RBAC:** Routes and actions are guarded based on the user's role.

### 2. Real-time Database (Firestore)
- **Real-time Sync:** Uses Firestore `onSnapshot` to update the marketplace and dashboards instantly when data changes.
- **Atomic Operations:** Mark-as-picked and reservation actions use Firestore Transactions to ensure data consistency (e.g., decrementing available quantity).
- **Security Rules:** Robust rules prevent unauthorized edits. Only the donor of a listing can edit it; only receivers can reserve.

### 3. Responsive UI
- Built with a fluid, mobile-first approach using Tailwind utility classes.
- Interactive elements feature smooth transitions powered by Framer Motion.

---

## 🛠️ Database Schema

### `users` collection
| Field | Type | Description |
| :--- | :--- | :--- |
| `uid` | string | Firebase Auth UID (Doc ID) |
| `name` | string | User's display name |
| `role` | enum | `donor`, `receiver`, or `admin` |
| `verified` | boolean | Verified status |

### `foods` collection
| Field | Type | Description |
| :--- | :--- | :--- |
| `donorId` | string | UID of the donor |
| `title` | string | Name of the food item |
| `quantityAvailable`| number | Remaining items available |
| `status` | string | `ACTIVE`, `FULL`, `EXPIRED`, etc. |
| `expiryTime` | timestamp| When the food expires |

### `reservations` collection
| Field | Type | Description |
| :--- | :--- | :--- |
| `foodId` | string | Reference to the food item |
| `receiverId` | string | UID of the receiver |
| `status` | string | `PENDING`, `PICKED`, `CANCELLED` |

---

## 💻 Local Setup & Running

### 1. Prerequisites
- [Node.js](https://nodejs.org/) (v18+)
- npm

### 2. Installation
```bash
# Install all dependencies
npm install
```

### 3. Development
```bash
# Start the development server
npm run dev
```
The app will run on `http://localhost:3000`.

### 4. Production Build
```bash
# Create a production bundle
npm run build

# Preview the production build locally
npm run preview
```

### 5. Environment Variables
Local development requires a `firebase-applet-config.json` in the root containing your Firebase credentials. 

**Firebase Console Setup:**
1. Create a project at [firebase.google.com](https://firebase.google.com/).
2. Enable **Firestore Database** in your preferred region.
3. Enable **Authentication** and activate the **Google sign-in provider**.
4. Go to Project Settings > General > Your Apps and add a Web App to get your config.
5. Create `firebase-applet-config.json` in the project root with the following structure:
```json
{
  "apiKey": "...",
  "authDomain": "...",
  "projectId": "...",
  "storageBucket": "...",
  "messagingSenderId": "...",
  "appId": "...",
  "firestoreDatabaseId": "(default)"
}
```

---

## 🛡️ Security
Security is enforced at the database level via `firestore.rules`. These rules:
1. Prevent non-owners from modifying listings.
2. Enforce strict data validation (schema checks).
3. Ensure users can only read/update their own private profile data.
4. Mandatory authentication for all write operations.
