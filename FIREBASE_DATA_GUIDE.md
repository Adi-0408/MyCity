# My City — Firebase Firestore Data & App Integration Guide

Firebase Project ID: `mycity-89136`  
Database: Cloud Firestore `(default)`  
Client config: [firebase.js](file:///d:/itpl/Mycity/src/lib/firebase.js) and [.env](file:///d:/itpl/Mycity/.env)

This guide explains every Firestore collection and field stored in `mycity-89136` so the **My City mobile app** can consume live data directly from Firebase without hardcoding categories, forms, towns, or pricing.

> Self-describing metadata for every collection is also stored directly inside Firestore in the `schemaDocs` collection (`schemaDocs/{collectionName}`).

---

## 1. Collections Overview

| Collection | Document ID Pattern | Purpose | Primary Consumers |
| --- | --- | --- | --- |
| `settings` | `platform` (singleton) | App branding, GST & daily ad pricing, banners, push campaigns, legal terms (EN/MR), support contacts | Mobile App, Landing Page, Admin |
| `locations` | `loc_<slug>` | Hierarchical places (`district` → `taluka` → `village`) with pincodes & tab flags | Mobile App, Admin |
| `categories` | `cat_<slug>` | Dynamic service & job categories (`service_profile`, `vehicle_service`, `job_ad`) | Mobile App, Landing Page, Admin |
| `categoryFields` | `cf_<id>` | Dynamic registration form fields & customer card visibility linked by `categoryId` | Mobile App, Admin |
| `providers` | `prv_<id>` | Subscribed professionals (`isLive == true` when `status == 'active' && paymentStatus == 'paid'`) | Mobile App, Admin |
| `jobAds` | `ad_<id>` | Employer multi-role job & vacancy ads with GST billing and contact numbers | Mobile App, Landing Page, Admin |
| `subscriptionPlans` | `plan_<slug>` | Provider subscription tiers (`30`, `180`, `365` days) with bilingual benefits | Mobile App, Admin |
| `payments` | `pay_<id>` | Subscription & job ad transactions, gateway IDs, GST breakdown, and refunds | Admin |
| `users` | `usr_<id>` | Registered app customers/employers + landing early-access leads | Mobile App, Landing Page, Admin |
| `callLogs` | `call_<id>` | Direct `call` / `whatsapp` tap telemetry | Mobile App, Admin |
| `admins` | `adm_<id>` | Staff accounts and RBAC roles (`super_admin`, `moderator`, `accounts`) | Admin |
| `auditLogs` | `aud_<id>` | Security & moderation audit trail | Admin |
| `schemaDocs` | `<collectionName>` | Self-describing field dictionary and recommended queries inside Firestore | Developers |

---

## 2. Mobile App Startup & Query Flow

### A. App Bootstrap (`settings/platform`)
Fetch or subscribe to `doc(db, 'settings', 'platform')`:
- Read `gstRate` (`14`) and `adDailyRate` (`100`) and `adDurationOptions` (`[1, 2, 5]`) to render live Job Ad pricing.
- Filter `banners.filter(b => b.active)` sorted by `order` for the home screen banner carousel.
- Read `callingMode` (`'native_dialer'` vs `'in_app_voip'`) to decide how "Call" behaves.
- Render `termsEn` / `termsMr` and `privacyEn` / `privacyMr` in Legal screens.

### B. Locations (`locations`)
Query active locations (`where('active', '==', true)`), sort by `order` ascending:
- `showInTownTabs === true`: show in horizontal town filter chips (`Sangli`, `Miraj`, `Kupwad`, `Palus`, `Tasgaon`, `Islampur`, `Bhilawadi`, `Brahmanal`, `Madhavnagar`, `Karad`).
- `showInJobsPicker === true`: show in the Jobs district picker (`Sangli`, `Karad`, `Satara`, `Pune`).
- Use `districtId`, `level` (`'district' | 'taluka' | 'village'`), and `parentId` to build cascading address pickers.

### C. Categories & Dynamic Forms (`services` / `categories` + `categoryFields`)
1. Read `services/home/items` and `services/wedding/items` (with fallback to flat `services` or `categories` where `status` is `'published'`, `'active'`, or `'live'` and `isActive != false`).
2. When the Admin Panel saves a new card arrangement via **Arrange → Save Order**, it writes **both** `order` and `sortOrder` (`1, 2, 3... N`) to each document in a single batch.
3. Sort client-side (no composite Firestore index needed):
   ```dart
   int orderOf(Map<String, dynamic> d) =>
       ((d['order'] ?? d['sortOrder'] ?? 999) as num).toInt();

   items.sort((a, b) {
     final diff = orderOf(a).compareTo(orderOf(b));
     if (diff != 0) return diff;
     return (a['nameEn'] ?? '').toString().compareTo((b['nameEn'] ?? '').toString());
   });
   ```
   Use `.snapshots()` on `services/home/items` and `services/wedding/items` (or refresh on pull-to-refresh / app resume) so order changes appear immediately in the mobile app.
4. When a user taps a category (`catId`):
   - **If `type === 'job_ad'`**: open the Jobs & Vacancies feed (`jobAds`).
   - **If `type === 'service_profile'` or `'vehicle_service'`**:
     - Directory view: show live providers matching `categoryId` (and optional `townId` / `districtId`), using `categoryFields` where `showOnCard === true` to render dynamic specs from `provider.answers[field.key]`.
     - Join-as-Provider form: fetch `query(collection(db, 'categoryFields'), where('categoryId', '==', catId))` sorted by `order` ascending, render each input using `fieldType`, `labelEn`/`labelMr`, `placeholderEn`/`placeholderMr`, `helpTextEn`/`helpTextMr`, `required`, and `options`. Show Aadhaar upload if `category.aadhaarRequired === true`, and vehicle photo upload if `category.requireVehiclePhoto === true`.

### D. Service Providers (`providers`)
- Providers go live immediately upon payment (`status: 'active'`, `paymentStatus: 'paid'`, `isLive: true`), while `adminReviewed` and `aadhaarVerified` track post-live admin inspection.
- Every provider includes bilingual profile fields (`name`, `nameMr`, `bioEn`, `bioMr`, `servicesOfferedEn`, `servicesOfferedMr`), denormalized lookup labels (`categoryNameEn`, `categoryNameMr`, `townNameEn`, `townNameMr`, `districtId`), `answers` keyed to `categoryFields.key`, and contact fields (`phone`, `whatsapp`).
- **Security Note**: `providers` documents currently include `aadhaarMasked`. Before locking down production rules for non-admin mobile users, split public listing fields into a `providers_public` collection (or serve via Cloud Functions) so `aadhaarMasked` stays strictly staff-only.

### E. Jobs & Vacancies (`jobAds`)
Query `query(collection(db, 'jobAds'), where('status', 'in', ['live', 'scheduled']))`:
- Filter by `districtId` (or `talukaId` / `villageId`).
- Display `companyName` / `companyNameMr`, `place` / `placeMr`, `payRange`, `jobType`, `experience`, `educationRequired`, `workHours`, `descriptionEn` / `descriptionMr`, `totalVacancies`, and the `positions` array (`[{ role, roleMr, vacancies }]`).
- Wire Call / WhatsApp buttons directly to `phone` and `whatsapp`, and log taps to `callLogs`.

### F. Subscription Plans (`subscriptionPlans`)
Query `query(collection(db, 'subscriptionPlans'), where('active', '==', true))` sorted by `order` ascending (`Monthly Plan ₹199 / 30d`, `6-Month Plan ₹499 / 180d`, `Annual Pro Plan ₹899 / 365d`) with `descriptionEn`/`descriptionMr` and `featuresEn`/`featuresMr`.
