import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, ShieldCheck } from "lucide-react";
import toast from "react-hot-toast";
import { customerApi } from "../api";
import { ensureCsrfToken } from "../api/client";
import { useCustomerAuth } from "../context/CustomerAuthContext";
import PublicLayout from "../layouts/PublicLayout";
import { readBookingDraft } from "../utils/bookingDraft";

const normalizePhone = (value) => {
  const digits = String(value).replace(/\D/g, "");
  return digits.startsWith("977") ? digits.slice(3) : digits;
};

const isValidNepalPhone = (value) => {
  const phone = normalizePhone(value);
  return /^9[6-9]\d{8}$/.test(phone);
};

export default function CustomerLogin() {
  const navigate = useNavigate();
  const {
    customer,
    loading: authLoading,
    verifyOtp,
    logout,
  } = useCustomerAuth();
  const [draftPhone] = useState(
    () => readBookingDraft()?.formData?.phone ?? "",
  );
  const [phone, setPhone] = useState(
    () => draftPhone,
  );
  const [code, setCode] = useState("");
  const [step, setStep] = useState("phone");
  const [busy, setBusy] = useState(false);

  const customerMatchesDraft =
    !draftPhone || normalizePhone(draftPhone) === customer?.phone;

  useEffect(() => {
    if (!authLoading && customer && customerMatchesDraft) {
      navigate("/book", { replace: true });
    }
  }, [authLoading, customer, customerMatchesDraft, navigate]);

  const requestCode = async (event) => {
    event?.preventDefault();
    if (!isValidNepalPhone(phone)) {
      toast.error("Enter a valid Nepali mobile number.");
      return;
    }
    setBusy(true);
    try {
      await ensureCsrfToken();
      await customerApi.requestOtp({ phone });
      setCode("");
      setStep("code");
      toast.success("Verification code sent.");
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "We could not send a code. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  };

  const verifyCode = async (event) => {
    event.preventDefault();
    if (!/^\d{6}$/.test(code)) {
      toast.error("Enter the 6-digit verification code.");
      return;
    }
    setBusy(true);
    try {
      await verifyOtp({ phone, code });
      navigate("/book", { replace: true });
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "That code could not be verified. Request a new one and try again.",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <PublicLayout bgColor="#F9F8F5" padTop>
      <main className="mx-auto max-w-lg px-4 py-12 sm:px-6 sm:py-16">
        <section className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm sm:p-9">
          <Link
            to="/book"
            className="inline-flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-gray-900"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Back to booking
          </Link>

          <div className="mt-8 flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-lg bg-[#E8F0EC] text-[#1D7245]">
              <ShieldCheck size={20} aria-hidden="true" />
            </span>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-gray-500">
                Customer sign in
              </p>
              <h1 className="mt-1 font-display text-2xl font-bold text-gray-900">
                Verify your phone
              </h1>
            </div>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-gray-600">
            We’ll text you a one-time code. Signing in does not reserve a court
            or create a booking—you’ll review and confirm your details after
            you return.
          </p>

          {customer && !customerMatchesDraft ? (
            <div className="mt-7 rounded-lg border border-amber-200 bg-amber-50 p-4">
              <p className="text-sm leading-relaxed text-amber-900">
                You’re signed in with a different phone number. Sign out to
                verify the number saved with this booking.
              </p>
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  try {
                    await logout();
                    setPhone(draftPhone);
                    setStep("phone");
                  } catch (error) {
                    toast.error(
                      error.response?.data?.message ||
                        "Could not switch accounts. Please try again.",
                    );
                  } finally {
                    setBusy(false);
                  }
                }}
                className="mt-3 rounded-lg bg-gray-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-gray-800 disabled:opacity-60"
              >
                {busy ? "Signing out…" : "Switch customer"}
              </button>
            </div>
          ) : step === "phone" ? (
            <form onSubmit={requestCode} className="mt-7 space-y-4">
              <div>
                <label
                  htmlFor="customer-phone"
                  className="mb-1.5 block text-sm font-semibold text-gray-800"
                >
                  Mobile number
                </label>
                <input
                  id="customer-phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  placeholder="98XXXXXXXX"
                  maxLength={16}
                  required
                  className="w-full rounded-lg border border-gray-300 px-3.5 py-3 text-sm outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/10"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-red-700 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {busy ? "Sending code…" : "Send verification code"}
                {!busy && <ArrowRight size={16} aria-hidden="true" />}
              </button>
            </form>
          ) : (
            <form onSubmit={verifyCode} className="mt-7 space-y-4">
              <p className="text-sm text-gray-600">
                Enter the 6-digit code sent to{" "}
                <strong className="text-gray-900">{phone}</strong>.
              </p>
              <div>
                <label
                  htmlFor="customer-otp"
                  className="mb-1.5 block text-sm font-semibold text-gray-800"
                >
                  Verification code
                </label>
                <input
                  id="customer-otp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  value={code}
                  onChange={(event) =>
                    setCode(event.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  pattern="\d{6}"
                  maxLength={6}
                  required
                  className="w-full rounded-lg border border-gray-300 px-3.5 py-3 text-center text-lg tracking-[0.35em] outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/10"
                />
              </div>
              <button
                type="submit"
                disabled={busy || code.length !== 6}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-red-700 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {busy ? "Verifying…" : "Verify and return to checkout"}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setStep("phone");
                  setCode("");
                }}
                className="w-full rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-60"
              >
                Change phone number
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => requestCode()}
                className="w-full text-sm font-semibold text-red-700 hover:text-red-800 disabled:opacity-60"
              >
                {busy ? "Sending code…" : "Resend code"}
              </button>
            </form>
          )}
        </section>
      </main>
    </PublicLayout>
  );
}
