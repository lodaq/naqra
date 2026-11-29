import { localizeError, t } from "@/i18n/messages"
import { cn } from "@/lib/utils"
import { Icon } from "@/design-system/Icon"
import * as Toast from "@radix-ui/react-toast"
import type { ComponentPropsWithoutRef } from "react"
import { useToast } from "./use-toast"

export type ToastProps = ComponentPropsWithoutRef<typeof Toast.Root> & {
  variant?: "default" | "destructive"
}

export function Toaster() {
  const { toasts } = useToast()
  return (
    <Toast.Provider duration={1800} swipeDirection="up">
      {toasts.map(({ id, title, description, variant, className, ...props }) => (
        <Toast.Root key={id} role="status" aria-live="polite"
          data-variant={variant} className={cn("zed-toast pointer-events-auto flex items-center gap-2", className)} {...props}>
          <div className="grid gap-1">
            {title && <Toast.Title className="font-semibold">{typeof title === "string" ? localizeError(title) : title}</Toast.Title>}
            {description && <Toast.Description className="opacity-90">{typeof description === "string" ? localizeError(description) : description}</Toast.Description>}
          </div>
          <Toast.Close aria-label={t("Dismiss notification")} toast-close=""
            className="zed-icon-button">
            <Icon name="close" size={12} />
          </Toast.Close>
        </Toast.Root>
      ))}
      <Toast.Viewport className="absolute bottom-4 left-1/2 -translate-x-1/2 z-30 flex max-w-full flex-col outline-none" />
    </Toast.Provider>
  )
}
