"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Toast notifications.
 *
 * Rendered into an `aria-live` region so a screen-reader user hears the result
 * of an action they cannot see. Errors use `assertive` and do not auto-dismiss,
 * because a failure the user missed is worse than one that lingers.
 */

type ToastTone = "success" | "error" | "info";

interface Toast {
  id: number;
  tone: ToastTone;
  message: string;
}

interface ToastContextValue {
  toast: (message: string, tone?: ToastTone) => void;
  success: (message: string) => void;
  error: (message: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast() {
  const context = useContext(ToastContext);

  if (!context) {
    throw new Error("useToast must be used inside <ToastProvider>.");
  }

  return context;
}

const AUTO_DISMISS_MS = 5000;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(0);
  const timers = useRef(new Map<number, number>());

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((item) => item.id !== id));
    const timer = timers.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      timers.current.delete(id);
    }
  }, []);

  const toast = useCallback(
    (message: string, tone: ToastTone = "info") => {
      const id = (nextId.current += 1);
      setToasts((current) => [...current, { id, tone, message }]);

      // Errors stay until dismissed — see the note above.
      if (tone !== "error") {
        const timer = window.setTimeout(() => dismiss(id), AUTO_DISMISS_MS);
        timers.current.set(id, timer);
      }
    },
    [dismiss],
  );

  useEffect(() => {
    const pending = timers.current;
    return () => {
      for (const timer of pending.values()) window.clearTimeout(timer);
      pending.clear();
    };
  }, []);

  const value = useMemo<ToastContextValue>(
    () => ({
      toast,
      success: (message: string) => toast(message, "success"),
      error: (message: string) => toast(message, "error"),
    }),
    [toast],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}

      <div
        className="pointer-events-none fixed inset-x-0 bottom-0 z-200 flex flex-col items-center gap-2 p-4 sm:items-end sm:p-6"
        aria-live="polite"
      >
        {toasts.map((item) => (
          <div
            key={item.id}
            role={item.tone === "error" ? "alert" : "status"}
            aria-live={item.tone === "error" ? "assertive" : "polite"}
            className={cn(
              "pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-lg border px-4 py-3 shadow-lifted motion-safe:animate-[rise-in_240ms_var(--ease-out-soft)]",
              item.tone === "success" && "border-emerald/30 bg-white text-charcoal",
              item.tone === "error" && "border-coral-600/40 bg-white text-charcoal",
              item.tone === "info" && "border-border-subtle bg-white text-charcoal",
            )}
          >
            <span className="mt-0.5 shrink-0">
              {item.tone === "success" ? (
                <CheckCircle2 className="size-4 text-emerald" aria-hidden="true" />
              ) : item.tone === "error" ? (
                <AlertCircle className="size-4 text-coral-600" aria-hidden="true" />
              ) : (
                <Info className="size-4 text-olive" aria-hidden="true" />
              )}
            </span>
            <p className="flex-1 text-sm leading-relaxed">{item.message}</p>
            <button
              type="button"
              onClick={() => dismiss(item.id)}
              aria-label="Dismiss notification"
              className="-mr-1 -mt-0.5 grid size-7 shrink-0 place-items-center rounded-full text-olive transition-colors hover:bg-ivory hover:text-charcoal"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
