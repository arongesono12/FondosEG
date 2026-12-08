"use client"

import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { Menu, X } from "lucide-react"
import { useEffect, useId, useRef, useState, type ReactNode } from "react"

interface DashboardNavbarProps {
  items: { href: string; label: string }[]
  activeHref: string
  logo: ReactNode
  mobileLogo: ReactNode
  actions: ReactNode
  mobileActions: ReactNode
  onNavigate: (href: string) => void
}

export function DashboardNavbar({
  items, activeHref, logo, mobileLogo, actions, mobileActions, onNavigate,
}: DashboardNavbarProps) {
  const [open, setOpen] = useState(false)
  const panelId = useId()
  const header = useRef<HTMLElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const reduceMotion = useReducedMotion()

  useEffect(() => {
    if (!open) return
    const desktop = window.matchMedia("(min-width: 1280px)")
    function closeOnDesktop() {
      if (desktop.matches) setOpen(false)
    }
    function handlePointer(event: PointerEvent) {
      if (event.target instanceof Node && !header.current?.contains(event.target)) setOpen(false)
    }
    desktop.addEventListener("change", closeOnDesktop)
    document.addEventListener("pointerdown", handlePointer)
    return () => {
      desktop.removeEventListener("change", closeOnDesktop)
      document.removeEventListener("pointerdown", handlePointer)
    }
  }, [open])

  function renderItems() {
    return items.map(({ href, label }) => (
      <button
        key={href}
        type="button"
        aria-current={href === activeHref ? "page" : undefined}
        className="dashboard-navbar-link"
        onClick={() => {
          setOpen(false)
          onNavigate(href)
        }}
      >
        {label}
      </button>
    ))
  }

  return (
    <header
      ref={header}
      className="dashboard-navbar"
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          setOpen(false)
          toggle.current?.focus()
        }
      }}
    >
      <div className="dashboard-navbar-row hidden xl:flex">
        {logo}
        <nav className="dashboard-navbar-center" aria-label="Navegación del dashboard">
          {renderItems()}
        </nav>
        {actions}
      </div>
      <div className="dashboard-navbar-row flex xl:hidden">
        {mobileLogo}
        <div className="flex items-center gap-2">
          {mobileActions}
          <button
            type="button"
            ref={toggle}
            className="dashboard-navbar-toggle"
            aria-label={open ? "Cerrar menú del dashboard" : "Abrir menú del dashboard"}
            aria-expanded={open}
            aria-controls={open ? panelId : undefined}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X size={17} aria-hidden="true" /> : <Menu size={17} aria-hidden="true" />}
          </button>
        </div>
      </div>
      <AnimatePresence initial={false}>
        {open && (
          <motion.nav
            id={panelId}
            className="dashboard-navbar-mobile xl:hidden"
            aria-label="Navegación del dashboard"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.2 }}
          >
            <div className="grid gap-1 p-3">{renderItems()}</div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  )
}
