import { toast as sonnerToast } from "sonner";

type ToastVariant = "default" | "success" | "destructive";

interface ToastOptions {
  title: string;
  description?: string;
  variant?: ToastVariant;
}

/**
 * API toast yang kompatibel dengan seluruh hooks yang sudah ada,
 * kini dirender oleh Sonner (tampilan modern ala MesenAe).
 */
export function toast({ title, description, variant = "default" }: ToastOptions) {
  const options = description ? { description } : undefined;

  if (variant === "success") {
    sonnerToast.success(title, options);
  } else if (variant === "destructive") {
    sonnerToast.error(title, options);
  } else {
    sonnerToast(title, options);
  }
}

export { sonnerToast };
