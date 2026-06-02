import { useState, useCallback } from "react";

export function useToast() {
  const [toasts, setToasts] = useState([]);
  const notify = useCallback((msg, type = "info") => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, msg, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4000);
  }, []);
  const ToastContainer = () => (
    <div className="toast-bar">
      {toasts.map((t) => <div key={t.id} className={`toast ${t.type}`}>{t.msg}</div>)}
    </div>
  );
  return { notify, ToastContainer };
}