"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { apiMessage } from "@/lib/api-client";
import styles from "@/app/admin/admin.module.css";

export function useManagementResource<T>(load: (signal: AbortSignal) => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        setData(result);
        setError("");
      })
      .catch((failure) => {
        if (controller.signal.aborted) return;
        setData(null);
        setError(apiMessage(failure));
      });
    return () => controller.abort();
  }, [load, attempt]);

  function retry() {
    setError("");
    setAttempt((count) => count + 1);
  }

  return { data, error, retry, setData };
}

export function ManagementRequestState({ error, loading, onRetry }: { error: string; loading: string; onRetry: () => void }) {
  if (!error) return <p className={styles.notice} role="status">{loading}</p>;
  return (
    <div className={styles.notice}>
      <p role="alert" className={styles.error}>{error}</p>
      <Button variant="outline" onClick={onRetry}>Coba lagi</Button>
    </div>
  );
}
