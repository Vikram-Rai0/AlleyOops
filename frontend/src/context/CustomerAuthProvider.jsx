import { useCallback, useEffect, useMemo, useState } from "react";
import { customerApi } from "../api";
import { clearCsrfToken, ensureCsrfToken } from "../api/client";
import { CustomerAuthCtx } from "./CustomerAuthContext";

export function CustomerAuthProvider({ children }) {
  const [customer, setCustomer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    customerApi
      .me()
      .then((response) => {
        if (active) setCustomer(response.data?.data ?? null);
      })
      .catch((requestError) => {
        if (active) setError(requestError);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const verifyOtp = useCallback(async (credentials) => {
    await ensureCsrfToken();
    const response = await customerApi.verifyOtp(credentials);
    const customerData = response.data?.data ?? null;
    if (!customerData?.id || customerData.role !== "customer") {
      throw new Error("Customer login response was incomplete.");
    }
    setCustomer(customerData);
    setError(null);
    return customerData;
  }, []);

  const logout = useCallback(async () => {
    try {
      await ensureCsrfToken();
      await customerApi.logout();
    } finally {
      clearCsrfToken();
      setCustomer(null);
    }
  }, []);

  const value = useMemo(
    () => ({ customer, loading, error, verifyOtp, logout }),
    [customer, loading, error, verifyOtp, logout],
  );

  return (
    <CustomerAuthCtx.Provider value={value}>
      {children}
    </CustomerAuthCtx.Provider>
  );
}
