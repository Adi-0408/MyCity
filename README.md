# ApnoCity — Landing Page, App-Like Website & Admin Panel

Local city services, jobs, and business advertisements platform sharing a single Firebase project (`mycity-89136`) across the **ApnoCity Flutter APK**, **App-Like Website**, and **Admin Portal**.

## Tech Stack
- **React 18 + Vite 5 + React Router v6 + TypeScript (`allowJs: true`) + Tailwind CSS 3**
- **Zustand** + `localStorage` TTL caching + **Firebase modular SDK** (`persistentLocalCache` + `persistentMultipleTabManager`)
- **Theme**: Matches the Admin Portal **Editorial Plum, Blush-Lavender & Coral** theme with **Light / Dark / System** mode (`app_theme_mode`) and **EN / मराठी / हिंदी** (`app_language`).

## Routes
| Route | Description |
| --- | --- |
| `/` | Marketing Landing Page (read-only TTL-cached store; links straight to `/app`) |
| `/app` (and `/home`) | ApnoCity App Home — Master Search & Filter Drawer, City Selector, Live Ads Carousel, Quick Pills, Services Grid |
| `/login` | Unified Sign In / Register / Google Sign-In / Forgot Password |
| `/providers/:serviceId` | Service Provider Listing with filters, pagination, Call/WhatsApp/Save/Book/Reviews |
| `/join-service` | Service Partner category picker showing per-service `FREE` vs `₹price` |
| `/register/:serviceId` | Dynamic `categoryFields` registration (`subscriptionPrice` read strictly from `services/{id}`) |
| `/business-ad` | Post Business Ad / Job Vacancy (always saves `status: 'pending_approval'`, `isActive: false`) |
| `/jobs` | Live non-expired job ads with search, job type, experience, salary sort & Quick Apply |
| `/deals` | Live local deals & approved offers |
| `/bookings` | Customer & Service Partner bookings/call logs (scoped `onSnapshot` while mounted) |
| `/favorites` | Saved providers & ads hydrated from `users/{uid}` |
| `/emergency` | Emergency helplines from Firestore with built-in 8 Indian fallback numbers |
| `/help` | FAQs, WhatsApp/Call links from `settings/platform`, Support Ticket form |
| `/profile` | Clean profile editor (batch-syncs to `providers`), My Advertisements tracker, theme/lang, logout, permanent account deletion |
| `/admin/*` | Role-based Admin Portal (isolated `StoreProvider`) |

## Running Locally
```bash
npm install
npm run dev
```

## Validation Commands
```bash
npx tsc --noEmit
npm test
npm run build
```

## Firestore Optimization & Indexes
- **IndexedDB persistent cache** enabled in [firebase.js](file:///d:/itpl/Mycity/src/lib/firebase.js).
- **`localStorage` TTL cache**: `services` (30m), `locations` (60m), `settings/platform` (30m), `categoryFields` (30m/category), `emergencyHelplines` (60m).
- **Zero unauthenticated `onSnapshot` listeners** on `/` and public app pages.
- **Composite indexes** configured in [firestore.indexes.json](file:///d:/itpl/Mycity/firestore.indexes.json):
  - `jobAds`: `(status ASC, createdAt DESC)` and `(userId ASC, createdAt DESC)`
  - `providers`: `(categoryId ASC, createdAt DESC)`
  - `bookings`: `(customerUid ASC, createdAt DESC)` and `(providerUid ASC, createdAt DESC)`

Deploy indexes via:
```bash
npx -y firebase-tools@latest deploy --only firestore:indexes
```

## Notes for Production Launch
- Current `firestore.rules` is set to open read/write (`allow read, write: if true;`) per development configuration — replace with authenticated, validated rules before launching publicly.
- Image uploads currently compress client-side to `<250 KB` base64 data URIs inside Firestore (`src/lib/imageUpload.ts`). Swap to Firebase Storage once upgraded.
- Razorpay checkout currently runs in Demo Mode (`pay_rzp_*` IDs). Wire live Razorpay order verification before accepting real payments.
