import { forwardRef, type ButtonHTMLAttributes } from "react"
import { cn } from "@/lib/utils"

const variants = {
  default: "zed-btn--primary", destructive: "zed-btn--danger", outline: "",
  secondary: "", ghost: "zed-ghost", link: "underline",
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof variants
  size?: "default" | "sm" | "lg" | "icon"
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "outline", size = "default", type = "button", ...props }, ref) => (
    <button ref={ref} type={type} className={cn(
      size === "icon" ? "zed-icon-button" : ["zed-btn", variants[variant]], className
    )} {...props} />
  )
)
Button.displayName = "Button"
