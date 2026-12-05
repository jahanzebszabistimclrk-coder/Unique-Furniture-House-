# Security Specification & Dirty Dozen Payloads — Unique Furniture Foam House

## 1. Data Invariants
1. Only verified shop admins (`isAdmin()`) may create, edit, publish/unpublish, or delete `products`, `reviews`, and `admins` documents.
2. Public visitors may only read (`get`, `list`) `products` and `reviews` where `isPublished == true`.
3. `customRequests` contain PII (`customerName`, `phone`, `area`) and are strictly isolated: only the creator (`userId == request.auth.uid`) or an admin (`isAdmin()`) can read them, and unverified/unauthenticated users cannot scrape them.
4. Once a `customRequest` reaches `status == "completed"`, non-admin updates are blocked (terminal state locking).
5. All string fields enforce explicit `.size()` bounds; `images` array on `products` is optional and strictly bounded to `size() <= 5` with per-element type & size validation (`<= 350KB`).
6. Document IDs on single-doc paths match `^[a-zA-Z0-9_\-]+$` and `<= 128` characters.
7. `createdAt` and `updatedAt` timestamps must match `request.time` on creation, and `createdAt` is immutable on update.

## 2. Dirty Dozen Attack Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Product Creation**: Anonymous client POSTs to `/products/p1` -> Denied by `isAdmin()`.
2. **Unverified Admin Email Spoof**: User with admin email but `email_verified: false` attempts write -> Denied by `email_verified == true`.
3. **Product Shadow Field Injection**: Admin update includes unexpected field `ghostFlag: true` -> Denied by `affectedKeys().hasOnly(...)`.
4. **Product Type/Boundary Poisoning**: `nameEn` > 120 chars or `dimensions` > 100 chars -> Denied by `isValidProduct()`.
5. **Product Image Array Flood**: `images` array with 6+ elements or non-string elements -> Denied by `images.size() <= 5` and per-element string checks.
6. **Unpublished Draft Scraping**: Unauthenticated visitor queries `/products` without `where('isPublished', '==', true)` -> Denied by `allow list: if existing().isPublished == true || isAdmin()`.
7. **ID Poisoning**: Single doc `get` or `create` with 500-char ID `/products/AAAA...` -> Denied by `isValidId(productId)`.
8. **PII Blanket Read on Custom Requests**: Signed-in non-admin user tries `get` on another user's `/customRequests/{id}` -> Denied by `existing().userId == request.auth.uid || isAdmin()`.
9. **Identity Spoofing on Custom Request**: Signed-in user submits `/customRequests/r1` with `userId: "other-uid"` -> Denied by `data.userId == request.auth.uid`.
10. **Custom Request Status Shortcutting**: Customer tries to set `status: "completed"` on creation -> Denied (`data.status == 'pending'`).
11. **Terminal State Mutation**: Non-admin tries to update a `customRequest` whose `existing().status == "completed"` -> Denied by terminal state lock.
12. **Self-Assigned Admin Escalation**: Regular user writes `/admins/{theirUid}` with `role: "owner"` -> Denied by `allow create, update, delete: if isAdmin()`.
