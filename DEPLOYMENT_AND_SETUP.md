# Vendora: Multi-Vendor Marketplace with WhatsApp Checkout
## Deployment, Configuration & Architecture Guide

### 1. Architectural Overview
Vendora is a full-stack multi-vendor e-commerce platform where multiple independent merchants list and manage their products, and public visitors can browse, search, and checkout via personalized, seller-grouped WhatsApp messages without creating accounts.

- **Storefront & Public Cart**: React 19 with TypeScript, Tailwind CSS, and local guest cart persistence.
- **WhatsApp Checkout Engine**: Validates product IDs and quantities against live database state. Groups cart items by merchant ID, calculates seller subtotals, and generates standard `https://wa.me/{sellerWhatsapp}?text={encodedOrder}` click-to-chat links with normalized international Nigerian numbers (`+234...`).
- **Multi-Role Security Model**:
  - `Customer`: Free guest browsing, cart preservation, WhatsApp checkout without registration.
  - `Seller`: Authenticated dashboard to manage own listings, update prices, toggle stock, and update WhatsApp number. Cannot modify other sellers' listings.
  - `Owner Administrator`: Privileged dashboard strictly restricted to **Antonio El Yudo (`antonioelyudo@gmail.com`)** on the server.
- **Dual-Mode Backend**:
  - **Embedded Engine**: Out-of-the-box persistent relational store with salted PBKDF2 hashing, session tokens, and automated maintenance.
  - **Supabase / PostgreSQL Ready**: Complete SQL migration with Row Level Security (RLS) policies located in `supabase/migrations/20261029000000_initial_schema.sql`.

---

### 2. Designated Owner & Authentication Credentials

| Role | Email | Password | Privileges / Role |
|---|---|---|---|
| **Marketplace Owner Admin** | `antonioelyudo@gmail.com` | `OwnerAdmin2026!` | **Antonio El Yudo (Exclusive Main Owner Admin)** |

#### Test Accounts Cleanup
All previously created temporary demo/test accounts (`seller.lagoste@markethub.ng`, `seller.chronos@markethub.ng`, `applicant@afroglow.ng`, etc.) have been cleaned up from the database. New merchants can freely register via `/seller/register` with real email verification and automated seller verification.

---

### 3. Key Implemented Systems

#### A. Account Registration & Password Recognition
- Every registered account is uniquely associated with its email address (`.toLowerCase().trim()`).
- Duplicate registrations return a clean `409 Conflict` error.
- Passwords are encrypted using salted PBKDF2 (never plain text or exposed in API responses).
- Returning sellers log in with their exact email and password, immediately restoring access to their seller dashboard, store profile, and product listings.
- Functional **Password Reset / Recovery** flow (`/forgot-password`):
  1. User requests password reset by entering their email.
  2. A 6-digit one-time security code is dispatched via real email.
  3. User enters the OTP and sets a new password with client-side & server-side validation.
  4. Old sessions are invalidated for security.

#### B. Password Visibility Controls (Eye Icon)
- Reusable `PasswordField` component implemented with `Eye` / `EyeOff` icons.
- Passwords hidden by default.
- Tapping or clicking the eye icon reveals the password without clearing or modifying entered characters.
- Tapping again hides the password.
- Applied across all authentication forms: Seller Sign-Up, Seller Sign-In, Admin Sign-In, Password Reset, and Owner Security Settings.

#### C. Functional Email OTP Verification
- During registration, a 6-digit cryptographically secure numeric OTP is dispatched to the user's email address using `nodemailer`.
- When custom SMTP is configured, sends via your SMTP provider; when in development/testing without custom SMTP, automatically dispatches to an Ethereal transactional mailbox with viewable preview links.
- Codes expire after 10 minutes and enforce a 5-attempt limit with 60-second resend cooldowns.
- Email verification is strictly required before seller automated verification begins.

#### D. Automatic Seller Verification After Configurable Delay
- Replaced manual admin approval as the default requirement with an automated validation workflow.
- After successful email OTP confirmation, the seller status is set to `Pending Verification` and `autoVerificationScheduledFor` is recorded in the database.
- A server-side scheduler checks pending verified sellers every 15 seconds. Once the configurable delay (default: 5 minutes) elapses, the backend automatically transitions the seller to `approved` (`verificationMethod: 'automatic'`).
- The seller dashboard displays a live countdown timer and honest status notes: "Automated verification check — no human review is claimed."
- Once verified, sellers immediately gain product creation and catalog visibility.
- The Owner Administrator retains full capability to manually approve, suspend, reactivate, or reject any seller.

#### E. Complete Owner Admin Dashboard
- **Users & Accounts Tab**: Inspect all registered accounts (Account ID, email, display name, role, email verification status, linked shop name, and registration date). Sensitive secrets (passwords, hashes, tokens) are never returned.
- **Seller Verification Queue**: Inspect applications and choose: Approve, Reject (with recorded reason), Request Corrections (with specific notes), Suspend, or Reactivate.
- **Seller Management**: Full merchant overview with search and status filters.
- **Product Moderation**: View all products, toggle featured status, and delete inappropriate items.
- **Categories Manager**: Create, edit, and deactivate taxonomy categories.
- **Activity & Audit Log**: Immutable log capturing all administrative decisions with UTC timestamps.
- **Global Settings**: Configure platform branding, top announcement strip, automated verification delay in minutes, and transactional email SMTP credentials.
- **Owner Security**: In-dashboard password updating and display name settings with eye icon visibility toggle.

---

### 4. Local Development

```bash
# 1. Install dependencies
npm install

# 2. Start the development server (runs full-stack Express + Vite on port 3000)
npm run dev

# 3. Build for production
npm run build

# 4. Run lint and type checking
npm run lint
```
