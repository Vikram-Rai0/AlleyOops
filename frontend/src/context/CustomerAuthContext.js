import { createContext, useContext } from "react";

export const CustomerAuthCtx = createContext(null);

export const useCustomerAuth = () => {
  const context = useContext(CustomerAuthCtx);
  if (!context) {
    throw new Error(
      "useCustomerAuth must be used inside <CustomerAuthProvider>",
    );
  }
  return context;
};
