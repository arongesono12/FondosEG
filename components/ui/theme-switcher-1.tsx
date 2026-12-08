"use client"

import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { MonitorIcon, MoonStarIcon, SunIcon } from "lucide-react"
import { useEffect, useId, useRef, useState } from "react"

import { useTheme } from "@/components/theme-provider"
import { cn } from "@/lib/utils"

export const themeOptions = [
  { icon: MonitorIcon, value: "system", label: "Sistema" },
  { icon: SunIcon, value: "light", label: "Claro" },
  { icon: MoonStarIcon, value: "dark", label: "Oscuro" },
] as const

export function ThemeSwitcher({ className }: { className?: string }) {
  const id = useId()
  const { theme, themes, systemTheme, setTheme } = useTheme()
  const reduceMotion = useReducedMotion()
  const [open, setOpen] = useState(false)
  const container = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const selectedOption = useRef<HTMLButtonElement>(null)
  const options = themeOptions.filter(({ value }) => themes.includes(value))
  const current = themeOptions.find(({ value }) => value === theme) ?? themeOptions[0]
  const ActiveIcon = current.icon
  const transition = { duration: reduceMotion ? 0 : 0.2 }

  useEffect(() => {
    if (!open) return
    selectedOption.current?.focus()

    function closeOnOutsideClick(event: PointerEvent) {
      if (event.target instanceof Node && !container.current?.contains(event.target)) {
        setOpen(false)
      }
    }

    document.addEventListener("pointerdown", closeOnOutsideClick)
    return () => document.removeEventListener("pointerdown", closeOnOutsideClick)
  }, [open])

  function closeAndFocus() {
    setOpen(false)
    trigger.current?.focus()
  }

  return (
    <div
      ref={container}
      className={cn("theme-switch inline-flex", className)}
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false)
      }}
      onKeyDown={(event) => {
        if (open && event.key === "Escape") {
          event.stopPropagation()
          closeAndFocus()
        }
      }}
    >
      <button
        ref={trigger}
        type="button"
        className="theme-switch-trigger"
        aria-label={`Cambiar tema. Actual: ${current.label}`}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        disabled={systemTheme === undefined}
        onClick={() => setOpen(!open)}
      >
        <ActiveIcon aria-hidden="true" size={16} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={id}
            className="theme-switch-panel"
            role="group"
            aria-label="Tema"
            initial={{ width: 36, opacity: 0 }}
            animate={{ width: options.length * 32, opacity: 1 }}
            exit={{ width: 36, opacity: 0 }}
            transition={transition}
          >
            {options.map(({ icon: Icon, value, label }) => (
              <button
                key={value}
                ref={theme === value ? selectedOption : undefined}
                type="button"
                className="theme-switch-option"
                aria-label={label}
                aria-pressed={theme === value}
                onClick={() => {
                  setTheme(value)
                  closeAndFocus()
                }}
              >
                <Icon aria-hidden="true" size={16} />
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
