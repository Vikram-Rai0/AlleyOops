import { useCallback, useState } from "react";
import { adminApi } from "../../api";

const passwordPattern =
  /^(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9])(?=.*[^A-Za-z0-9]).{12,}$/;

export default function AdminRegister() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [bootstrapToken, setBootstrapToken] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = useCallback(async (event) => {
    event.prevent.preventDefault();
    setError("");
    setSuccess("");

    if (!username.trim()) {
      setError("Username is required.");
      return;
    }

    if (!passwordPattern.test(password)) {
      setError(
        "Password must be at least 12 characters and include uppercase, lowercase, number and special character.",
      );
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      await adminApi.register(
        { username: username.trim(), password },
        bootstrapToken,
      );
      setSuccess("Admin account created successfully.");
      setPassword("");
      setConfirmPassword("");
      setBootstrapToken("");
    } catch (err) {
      const status = err.response?.status;
      const message = err.response?.data?.message;

      if (status === 403) {
        setError(message || "Admin registration is disabled or the bootstrap token is invalid.");
      } else if (status === 409) {
        setError(message || "An admin account already exists.");
      } else if (status >= 500) {
        setError(message || "The server failed to create the admin account. Please try again.");
      } else if (!err.response) {
        setError("Unable to reach the server. Check the API connection and try again.");
      } else {
        setError(message || "Unable to create the admin account.");
      }
    } finally {
      setSubmitting(false);
    }
  }, [bootstrapToken, confirmPassword, password, username]);

  return (
    <main className="min-h-screen bg-charcoal px-4 py-12 text-foreground">
      <section className="mx-auto w-full max-w-md rounded-lg bg-card p-8 shadow-elevated">
        <h1 className="text-2xl font-bold">Create first admin</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This temporary page creates the first admin account only.
        </p>

        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <label className="block">
            <span className="block text-sm">Bootstrap token</span>
            <input
              type="password"
              autoComplete="off"
              value={bootstrapToken}
              onChange={(event) => setBootstrapToken(event.target.value)}
              className="input-field mt-1 w-full"
              required
            />
          </label>

          <label className="block">
            <span className="block text-sm">Username</span>
            <input
              type="text"
              autoComplete="username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              className="input-field mt-1 w-full"
              required
            />
          </label>

          <label className="block">
            <span className="block text-sm">Password</span>
            <input
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="input-field mt-1 w-full"
              required
            />
          </label>

          <label className="block">
            <span className="block text-sm">Confirm password</span>
            <input
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              className="input-field mt-1 w-full"
              required
            />
          </label>

          {error && (
            <div
              className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
              role="alert"
            >
              {error}
            </div>
          )}

          {success && (
            <div
              className="rounded-md border border-success/30 bg-success/10 px-3 py-2 text-sm text-success"
              role="status"
            >
              {success}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="btn-primary h-11 w-full rounded-lg"
          >
            {submitting ? "Creating..." : "Create admin"}
          </button>
        </form>
      </section>
    </main>
  );
}
