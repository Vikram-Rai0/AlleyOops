import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { AlertCircle, CheckCircle2, Clock3 } from "lucide-react";
import { publicApi } from "../api";
import PublicLayout from "../layouts/PublicLayout";

const copyForStatus = (status) => {
  if (status === "paid") {
    return {
      title: "Payment verified",
      message: "Your eSewa payment was verified and the booking is confirmed.",
      Icon: CheckCircle2,
      color: "text-[#1D7245]",
    };
  }
  if (status === "review_required") {
    return {
      title: "Payment needs review",
      message:
        "eSewa reported a payment, but the slot could not be confirmed automatically. Please contact AlleyOops with your transaction details.",
      Icon: AlertCircle,
      color: "text-amber-700",
    };
  }
  if (["cancelled", "expired", "failed"].includes(status)) {
    return {
      title: "Payment not completed",
      message:
        "The payment was not completed and the time slot has been released. You can try booking again.",
      Icon: AlertCircle,
      color: "text-red-700",
    };
  }
  return {
    title: "Checking your payment",
    message:
      "We’re checking the transaction with eSewa. This page will update when verification finishes.",
    Icon: Clock3,
    color: "text-gray-700",
  };
};

export default function PaymentResult() {
  const [searchParams] = useSearchParams();
  const transactionUuid = searchParams.get("transaction_uuid");

  const {
    data: payment,
    error,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ["esewaPayment", transactionUuid],
    queryFn: async () => {
      const response = await publicApi.verifyEsewaPayment(transactionUuid);
      return response.data.data;
    },
    enabled: Boolean(transactionUuid),
    retry: 1,
    refetchInterval: (query) =>
      query.state.data?.paymentStatus === "pending" ? 5_000 : false,
  });

  const status =
    payment?.paymentStatus ||
    (transactionUuid ? "processing" : "verification_error");
  const { title, message, Icon, color } = copyForStatus(status);

  return (
    <PublicLayout bgColor="#F9F8F5" padTop>
      <main className="mx-auto max-w-xl px-4 py-16 sm:px-6">
        <section className="rounded-lg border border-gray-200 bg-white p-7 text-center shadow-sm sm:p-10">
          <Icon className={`mx-auto mb-4 h-10 w-10 ${color}`} aria-hidden="true" />
          <h1 className="font-display text-2xl font-bold uppercase text-gray-900">
            {title}
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-gray-600">
            {error
              ? "We couldn’t reach eSewa to confirm the result yet. Check again in a moment."
              : message}
          </p>

          {payment?.displayId && (
            <p className="mt-4 text-sm text-gray-600">
              Booking ID: <strong className="text-gray-900">{payment.displayId}</strong>
            </p>
          )}
          {payment?.referenceId && (
            <p className="mt-1 text-xs text-gray-500">
              eSewa reference: {payment.referenceId}
            </p>
          )}

          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            {transactionUuid &&
              ["pending", "processing", "verification_error"].includes(status) && (
              <button
                type="button"
                onClick={() => refetch()}
                disabled={isFetching}
                className="rounded-md bg-red-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-800 disabled:opacity-60"
              >
                {isFetching ? "Checking…" : "Check payment"}
              </button>
              )}
            <Link
              to="/"
              className="rounded-md border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50"
            >
              Back to home
            </Link>
            {["cancelled", "expired", "failed"].includes(status) && (
              <Link
                to="/book"
                className="rounded-md border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50"
              >
                Book again
              </Link>
            )}
          </div>
        </section>
      </main>
    </PublicLayout>
  );
}
