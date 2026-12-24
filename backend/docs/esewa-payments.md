# eSewa and cash bookings

Before deploying, run `scripts/esewa-payment-migration.sql` and
`scripts/customer-auth-migration.sql` once against the existing MySQL database.
The first migration adds payment records and price snapshots; the second adds
customer accounts and links new bookings to the verified customer. See
[customer phone sign-in](./customer-auth.md) for OTP provider configuration.

Set these backend environment variables to enable eSewa:

| Variable | Description |
| --- | --- |
| `ESEWA_ENV` | `uat` for testing or `production` for live payments. Defaults to `uat`. |
| `ESEWA_PRODUCT_CODE` | Merchant product code issued by eSewa. |
| `ESEWA_SECRET_KEY` | Merchant HMAC secret issued by eSewa. Keep it server-side. |
| `API_PUBLIC_URL` | Public HTTPS origin for the backend callback in production. |
| `FRONTEND_URL` | Public frontend origin used for the payment result redirect. |

Use the eSewa-issued UAT credentials for testing. The backend creates the signed
ePay V2 form and verifies every result with eSewa's transaction-status API.
Payment holds expire after five minutes; only a verified payment can confirm an
eSewa booking. Phone OTP is not required to create or verify an eSewa booking.
Cash bookings remain pending until an administrator approves them, and cash can
be marked paid after approval.

Run the backend unit tests with `npm test` from the `backend` directory.
