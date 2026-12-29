# Account form API reference

The account page at `/account` currently provides form UI and client-side validation. It has no submission handler. The existing workspace API utility sends requests to `/api/<path>` through the Next.js catch-all route. The proxy defaults to `http://localhost:4000` and accepts `SYNORA_API_URL`.

## Public response formats

These contracts come from the Express routes, controllers, schemas, and service return values. They have not been verified against a live account flow.

| Method and path                    | Input                                                       | Successful response                                                                                                                                     |
| ---------------------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| POST /api/auth/register            | JSON `{ "name": "...", "email": "...", "password": "..." }` | 201, `{ "message": "Registration successful. Please verify your email.", "user": { "id": "...", "name": "...", "email": "...", "isVerified": false } }` |
| POST /api/auth/login               | JSON `{ "email": "...", "password": "..." }`                | 200, `{ "message": "Login successful", "user": { "id": "...", "name": "...", "email": "...", "isVerified": true } }`                                    |
| POST /api/auth/resend-verification | JSON `{ "email": "..." }`                                   | 200, `{ "message": "Verification email sent successfully" }`                                                                                            |
| GET /api/auth/verify-email         | Query parameter `token` from the verification link          | 200, `{ "message": "Email verified successfully" }`                                                                                                     |
| POST /api/auth/logout              | No JSON body required                                       | 200, `{ "message": "Logout successful" }`                                                                                                               |

Error responses contain a `message` string. Validation failures also include an `errors` array of Zod issues. Registration can return 409 for an existing email. Login can return 401 for invalid credentials and 403 for an unverified or inactive account. Verification and resend can return 400 or 404 for invalid or missing account information. Controllers also return 500 for unexpected errors.

## Form constraints

Registration requires a trimmed name of 2–150 characters, an email of at most 254 characters, and a password of 8–72 characters. Login requires an email and a password of 1–72 characters. Resend requires an email. Server validation remains authoritative.

The reusable `AccountForms` component accepts an optional async `onSubmit(mode, values)` callback. Modes are `login`, `register`, and `resend`. A callback may return a success message or throw an Error for display. The account page does not supply a callback.
