import { useCallback, useState } from "react";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";

export function useConfirm() {
  const [state, setState] = useState({
    open: false,
    title: "",
    message: "",
    confirmLabel: "Confirm",
    confirmClass: undefined,
    resolve: null,
  });

  const confirm = useCallback(({ title, message, confirmLabel, confirmClass }) => (
    new Promise((resolve) => {
      setState({ open: true, title, message, confirmLabel, confirmClass, resolve });
    })
  ), []);

  const handleConfirm = () => {
    state.resolve?.(true);
    setState((current) => ({ ...current, open: false }));
  };

  const handleCancel = () => {
    state.resolve?.(false);
    setState((current) => ({ ...current, open: false }));
  };

  const ConfirmUI = (
    <ConfirmDialog
      open={state.open}
      title={state.title}
      message={state.message}
      confirmLabel={state.confirmLabel}
      confirmClass={state.confirmClass}
      onConfirm={handleConfirm}
      onCancel={handleCancel}
    />
  );

  return { confirm, ConfirmUI };
}
