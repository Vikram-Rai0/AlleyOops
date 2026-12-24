export const normalizeCustomerPhone = (value) => {
  const digits = String(value ?? "").replace(/\D/g, "");
  const phone = digits.startsWith("977") ? digits.slice(3) : digits;
  return /^9[6-9]\d{8}$/.test(phone) ? phone : null;
};
