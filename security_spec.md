# ShareBite Security Specification

## 1. Data Invariants
- A **User** must have a unique email and a valid role (donor, receiver, or admin).
- A **FoodListing** can only be created by a user with the 'donor' role.
- A **Reservation** can only be created for an 'ACTIVE' listing that hasn't expired.
- The `quantityAvailable` in a **FoodListing** must decrease when a reservation is made and increase when one is cancelled (before pickup).
- A user cannot reserve their own food.
- A user has a limit on active reservations to prevent hoarding (Anti-Abuse).
- Reservations are restricted to the `maxPerUser` limit defined in the listing.

## 2. The "Dirty Dozen" Payloads (Denial Tests)

1. **Identity Spoofing**: Attempt to create a FoodListing where `donorId` is not the `request.auth.uid`.
2. **Privilege Escalation**: A user with 'receiver' role attempting to create a FoodListing.
3. **Ghost Update**: Attempt to update a Reservation's `status` to 'PICKED' without being the authorized receiver or donor.
4. **Shadow Field Injection**: Attempt to create a User profile with an extra `isAdmin: true` field.
5. **Role Tampering**: Attempt to change own `role` from 'receiver' to 'admin'.
6. **Resource Poisoning**: Use a document ID longer than 128 characters or containing malicious scripts.
7. **Quantity Manipulation**: Attempt to reserve a quantity greater than `quantityAvailable` or `maxPerUser`.
8. **Time Travel**: Attempt to cancel a reservation after the `pickupEnd` window has passed.
9. **Relational Sync Break**: Create a reservation for a `foodId` that does not exist.
10. **Self-Reservation**: Donor attempting to reserve their own food listing.
11. **Overwrite Protection**: Attempt to change the `createdAt` timestamp on an update.
12. **Public PII Exposure**: Attempt to read another user's private profile data (if we have private fields).

## 3. Test Runner (Conceptual logic for firestore.rules.test.ts)
- `test('unauthenticated users cannot read/write anything')`
- `test('donors can only create/update their own listings')`
- `test('receivers can only create/update their own reservations')`
- `test('updating status to terminal states is protected')`
- `test('only admins can read reports')`
