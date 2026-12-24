# Customer phone sign-in

Customer checkout uses a phone one-time code and a Redis-backed session. It is
separate from the admin username/password login. The customer account is
created only after the phone code is verified; a booking or payment record is
created only after the customer returns to checkout and confirms.

## Database and environment

Run `scripts/customer-auth-migration.sql` once before deploying. It creates
customer and OTP challenge tables, links new bookings to customers, and permits
the booking form's optional email field to remain empty.

Configure these backend variables using credentials from the Sparrow SMS
dashboard. Sparrow SMS is disabled until `SPARROW_SMS_ENABLED=true` is set:

| Variable | Description |
| --- | --- |
| `SPARROW_SMS_ENABLED` | Set to `true` to allow OTP SMS delivery; defaults to disabled. |
| `SPARROW_SMS_TOKEN` | Private Sparrow SMS API token. |
| `SPARROW_SMS_SENDER` | Sender identity enabled for the account. |

The backend sends OTP messages over HTTPS to Sparrow's documented
`/v2/sms/` endpoint. See the [Sparrow SMS API documentation](https://docs.sparrowsms.com/sms/documentation/).

## Flow and safeguards

- Codes are six digits, expire after five minutes, and are stored only as
  phone-bound HMAC digests keyed with `SESSION_SECRET_CURRENT`.
- A challenge allows at most five guesses; resends are throttled per phone,
  with additional Redis rate limits per phone and client IP.
- Successful verification regenerates the session ID and rotates the CSRF
  token. Customer sessions expire absolutely after 24 hours.
- Booking creation and eSewa status polling do not require phone sign-in.
- On the return from login, checkout refreshes court prices and bypasses the
  slot cache to recheck availability. The booking transaction still locks and
  validates the price and slots again on the server.
- Leaving the login page, requesting a code, or entering an incorrect code
  does not create a booking or payment transaction.
