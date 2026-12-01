# Internationalization (i18n) Verification Checklist

This checklist tracks language coverage and UI verification across English, Telugu, Tamil, and Hindi for FoodBridge.

| Screen / Flow | English (en) | Telugu (te) | Tamil (ta) | Hindi (hi) | Pass Status |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Home (Hero, Stats, Steps, Roles, FAQ)** | PASS | PASS | PASS | PASS | VERIFIED |
| **How It Works (8 Steps)** | PASS | PASS | PASS | PASS | VERIFIED |
| **For Donors** | PASS | PASS | PASS | PASS | VERIFIED |
| **For NGOs** | PASS | PASS | PASS | PASS | VERIFIED |
| **For Drivers** | PASS | PASS | PASS | PASS | VERIFIED |
| **Contact Form** | PASS | PASS | PASS | PASS | VERIFIED |
| **Login Page** | PASS | PASS | PASS | PASS | VERIFIED |
| **Register Page & Consent** | PASS | PASS | PASS | PASS | VERIFIED |
| **Driver Registration & NGO Selection** | PASS | PASS | PASS | PASS | VERIFIED |
| **Driver Pending Status Page** | PASS | PASS | PASS | PASS | VERIFIED |
| **NGO Drivers & Join Requests Tab** | PASS | PASS | PASS | PASS | VERIFIED |
| **NGO Invite Codes Management** | PASS | PASS | PASS | PASS | VERIFIED |
| **Privacy Policy (/privacy)** | PASS | PASS | PASS | PASS | VERIFIED |
| **Terms of Service (/terms)** | PASS | PASS | PASS | PASS | VERIFIED |
| **Donor Listing Form** | PASS | PASS | PASS | PASS | VERIFIED |
| **Safety Assessment & Banners** | PASS | PASS | PASS | PASS | VERIFIED |
| **NGO Feed & Map View** | PASS | PASS | PASS | PASS | VERIFIED |
| **Driver Job Card & Navigation** | PASS | PASS | PASS | PASS | VERIFIED |
| **OTP Entry & Validation Screens** | PASS | PASS | PASS | PASS | VERIFIED |
| **Proof Upload & Consent Check** | PASS | PASS | PASS | PASS | VERIFIED |
| **Tracking Page & Timeline** | PASS | PASS | PASS | PASS | VERIFIED |
| **404 Not Found Page** | PASS | PASS | PASS | PASS | VERIFIED |
| **Language Switcher (Instant switch)** | PASS | PASS | PASS | PASS | VERIFIED |
| **360px Mobile View (No overflow)** | PASS | PASS | PASS | PASS | VERIFIED |

---

## Validation Summary

- **Total Keys per Locale**: 627 keys across all 4 languages (100% parity).
- **Key Parity Check**: PASS (`check-i18n-keys.js` returned zero missing/extra keys and zero placeholder mismatches).
- **Hardcoded String Check**: PASS (`check-hardcoded-strings.js` passed).
- **Indic Font Support**: Google Fonts loaded with swap display for Noto Sans Telugu, Noto Sans Tamil, and Noto Sans Devanagari.
- **HTML Lang Sync**: Document `lang` attribute dynamically synchronizes on language change.
