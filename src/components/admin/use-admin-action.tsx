"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

type Message = { kind: "ok" | "error"; text: string } | null;

/** Ejecuta una Server Action del panel, muestra el resultado y refresca la página. */
export function useAdminAction() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<Message>(null);

  function run(action: () => Promise<{ ok: boolean; message?: string }>, okText?: string, onOk?: () => void) {
    setMessage(null);
    start(async () => {
      const res = await action();
      if (!res.ok) {
        setMessage({ kind: "error", text: res.message ?? "Algo salió mal." });
        return;
      }
      if (okText) setMessage({ kind: "ok", text: okText });
      onOk?.();
      router.refresh();
    });
  }

  return { pending, message, run };
}

export function ActionMessage({ message }: { message: Message }) {
  if (!message) return null;
  return (
    <p role={message.kind === "error" ? "alert" : "status"} className={`text-sm ${message.kind === "error" ? "text-red-200" : "text-gold-soft"}`}>
      {message.text}
    </p>
  );
}
