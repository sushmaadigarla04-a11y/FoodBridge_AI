# Firebase Security Rules

FoodBridge utilizes Firebase Authentication for user identity management, and optional Firebase Storage for media asset storage.

---

## 1. Firebase Storage Rules (`storage.rules`)

Food listings require 1 to 3 photos of cooked food (max 5 MB). Completed distributions require 1 to 5 proof photos uploaded with recipient consent.

```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    
    // Helper functions
    function isAuthenticated() {
      return request.auth != null;
    }
    
    function isImageUnder5MB() {
      return request.resource.size <= 5 * 1024 * 1024
        && request.resource.contentType.matches('image/(jpeg|png|webp)');
    }

    // Food listing photos (uploaded by authenticated donors)
    match /listings/{donationId}/{fileName} {
      allow read: if true; // Publicly readable for listings feed
      allow create, update: if isAuthenticated() && isImageUnder5MB();
      allow delete: if isAuthenticated() && request.auth.token.role == 'admin';
    }

    // Distribution proof photos (uploaded by assigned driver or claiming NGO)
    match /proofs/{donationId}/{fileName} {
      allow read: if isAuthenticated();
      allow create: if isAuthenticated() && isImageUnder5MB();
      allow update, delete: if isAuthenticated() && request.auth.token.role == 'admin';
    }
  }
}
```

---

## 2. Firestore / Realtime DB (If used as auxiliary storage)

If Firestore is enabled, strict role-based rules apply:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    function isAuthenticated() {
      return request.auth != null;
    }
    
    function isAdmin() {
      return isAuthenticated() && request.auth.token.role == 'admin';
    }
    
    // User accounts
    match /users/{userId} {
      allow read: if isAuthenticated();
      allow write: if isAuthenticated() && (request.auth.uid == userId || isAdmin());
    }

    // Donations
    match /donations/{donationId} {
      allow read: if true; // Public listings
      allow create: if isAuthenticated();
      allow update: if isAuthenticated();
    }
  }
}
```
