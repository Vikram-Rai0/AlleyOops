const STORAGE_KEY = "alleyoops.bookingDraft.v1";
const MAX_AGE_MS = 30 * 60 * 1000;

export const readBookingDraft = () => {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;

    const draft = JSON.parse(raw);
    if (
      draft?.version !== 1 ||
      !Number.isFinite(draft.createdAt) ||
      Date.now() - draft.createdAt > MAX_AGE_MS ||
      !draft.formData ||
      !["cash", "esewa"].includes(draft.paymentMethod)
    ) {
      sessionStorage.removeItem(STORAGE_KEY);
      return null;
    }

    return draft;
  } catch {
    return null;
  }
};

export const saveBookingDraft = (formData, paymentMethod, quotedTotal) => {
  sessionStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      version: 1,
      createdAt: Date.now(),
      formData,
      paymentMethod,
      quotedTotal,
    }),
  );
};

export const clearBookingDraft = () => {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Booking completion must not depend on browser storage availability.
  }
};
