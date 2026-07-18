"use client"

import { motion } from "motion/react"
import { cn } from "@/lib/utils"

/**
 * Empty-state illustration: the glass folder with two translucent "sheets"
 * fanned out behind it. On hover the sheets spring slightly closer together.
 *
 * Uses a plain <img> (not next/image) so the static asset always renders.
 */
export function EmptyFolderVisual({
  className,
  hovered,
}: {
  className?: string
  /** When provided, a parent controls the animation (e.g. hovering the CTA).
   *  When omitted, the visual animates on its own hover. */
  hovered?: boolean
}) {
  const cardBase =
    "absolute z-0 h-24 w-32 rounded-2xl border border-white/50 bg-gradient-to-br from-sky-200/70 to-white/40 shadow-sm backdrop-blur-sm dark:border-white/10 dark:from-sky-400/10 dark:to-white/5"
  const spring = { type: "spring" as const, stiffness: 260, damping: 22 }
  const controlled = hovered !== undefined

  return (
    <motion.div
      initial="rest"
      animate={controlled ? (hovered ? "hover" : "rest") : "rest"}
      whileHover={controlled ? undefined : "hover"}
      className={cn("relative isolate flex h-36 w-44 items-center justify-center", className)}
    >
      <motion.div
        aria-hidden
        variants={{ rest: { x: -26, y: -10, rotate: -11 }, hover: { x: -12, y: -2, rotate: -8 } }}
        transition={spring}
        className={cardBase}
      />
      <motion.div
        aria-hidden
        variants={{ rest: { x: 26, y: -4, rotate: 11 }, hover: { x: 12, y: -2, rotate: 15 } }}
        transition={spring}
        className={cardBase}
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <motion.img
        src="/glass-blue-folder.webp"
        alt=""
        variants={{ rest: { y: 10 }, hover: { y: 2 } }}
        transition={spring}
        className="relative z-10 w-32 object-contain drop-shadow-md"
      />
    </motion.div>
  )
}
