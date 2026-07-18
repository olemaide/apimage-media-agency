"use client"

import { DiaTextReveal } from "@/components/ui/dia-text-reveal"
import { useSettings } from "@/components/settings-provider"
import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowRight01Icon } from "@hugeicons/core-free-icons"

// Color of the dark "cutout" the title sits on (dark mode). Light mode is white.
const PANEL = "#0a0a0a"
// Theme-aware classes for the cutout: white panel in light mode, dark in dark mode.
const PANEL_CLASS = "bg-white dark:bg-[#0a0a0a]"
// Radius of the concave (inverted) step corner, in px.
const R = 72

const REVEAL_COLORS = ["#e8ff4f", "#ba8cf3", "#61e2ff"]
const TITLE_CLASS =
  "font-heading text-left text-[2.5rem] font-semibold leading-[1.1] tracking-tight text-primary dark:text-white sm:text-6xl md:text-8xl"
// Resolved/trail color for the reveal sweep: primary in light, white in dark.
const TITLE_FG_VARS = "[--hero-title-fg:var(--primary)] dark:[--hero-title-fg:#ffffff]"

/** Masked "ear" that carves a concave (inverted) corner at a step's top-right. */
function StepCorner() {
  return (
    <span
      aria-hidden
      className={`pointer-events-none absolute left-full top-0 ${PANEL_CLASS}`}
      style={{
        width: R,
        height: R,
        WebkitMaskImage: `radial-gradient(circle ${R}px at 100% 100%, transparent ${R}px, #000 ${R + 0.5}px)`,
        maskImage: `radial-gradient(circle ${R}px at 100% 100%, transparent ${R}px, #000 ${R + 0.5}px)`,
      }}
    />
  )
}

export function Hero() {
  // Admin-configurable copy (Admin → Settings → Content); blank = built-in text
  const { settings } = useSettings()
  const hero = settings.content.hero
  const line1 = hero.titleLine1?.trim() || "Get Product Videos"
  const line2 = hero.titleLine2?.trim() || "That Sell"
  const mobileLine1 = hero.titleLine1?.trim() || "Get Product"
  const mobileLine2 = hero.titleLine2?.trim() || "Videos That Sell"
  const cardTitle = hero.cardTitle?.trim() || "Get +63% more sales."
  const cardText =
    hero.cardText?.trim() || "Order your viral product video today. Watch the customers roll in."
  const ctaLabel = hero.ctaLabel?.trim() || "Buy Product Video"
  const ctaHref = hero.ctaHref?.trim() || "/signup"
  const videoUrl = hero.videoUrl?.trim() || "/gravitas.mov"

  return (
    <section className="px-4 pb-4 pt-28 sm:px-6 sm:pb-6 sm:pt-[10.5rem]">
      <div className="relative h-[34rem] mx-auto max-w-7xl overflow-hidden rounded-3xl rounded-tl-none rounded-tr-none sm:h-[40rem] sm:rounded-tr-[1.5rem] md:h-[44rem]">
        {/* Background video */}
        <video
          src={videoUrl}
          autoPlay
          loop
          muted
          playsInline
          className="absolute inset-0 h-full w-full object-cover"
        />

        {/* Gradient overlay: fully fades the top-left of the footage to the panel
            color so the title cutout has no visible edge, while keeping the subject
            (bottom-right) clear. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-10"
          style={{
            background: [
              // Strong top-left fade — video dissolves into the panel color.
              "radial-gradient(80% 80% at 0% 0%, rgba(10,10,10,1) 0%, rgba(10,10,10,0.9) 22%, transparent 58%)",
              // Soft overall vignette toward the edges.
              "radial-gradient(120% 120% at 80% 80%, transparent 45%, rgba(10,10,10,0.5) 100%)",
            ].join(", "),
          }}
        />

        {/* Mobile: full-width panel that cuts off the top of the video (the stepped SVG cutout doesn't hold up at small sizes) */}
        <div
          className={`absolute inset-x-0 top-0 z-20 rounded-b-[2rem] px-5 py-7 sm:hidden ${TITLE_FG_VARS} ${PANEL_CLASS}`}
        >
          <h1 className={TITLE_CLASS}>
            <DiaTextReveal
              text={mobileLine1}
              className="block"
              colors={REVEAL_COLORS}
              textColor="var(--hero-title-fg)"
              keepVisible
              duration={1.2}
            />
            <DiaTextReveal
              text={mobileLine2}
              className="block"
              colors={REVEAL_COLORS}
              textColor="var(--hero-title-fg)"
              keepVisible
              duration={1.2}
              delay={0.15}
            />
          </h1>
        </div>

        {/* Desktop: stepped cutout — line 1 (wider) → line 2 (narrower) */}
        <div className={`absolute left-0 top-0 z-20 hidden flex-col items-start sm:flex ${TITLE_FG_VARS}`}>
          {/* Line 1 */}
          <div className={`w-fit max-w-full rounded-br-[3.25rem] pb-8 pl-6 pr-20 pt-8 md:pl-12 ${PANEL_CLASS}`}>
            <h1 className={TITLE_CLASS}>
              <DiaTextReveal
                text={line1}
                className="block"
                colors={REVEAL_COLORS}
                textColor="var(--hero-title-fg)"
                keepVisible
                duration={1.2}
              />
            </h1>
          </div>

          {/* Line 2 (steps in from line 1) */}
          <div className={`relative w-fit max-w-full rounded-br-[3.25rem] pb-8 pl-6 pr-20 md:pl-12 ${PANEL_CLASS}`}>
            <StepCorner />
            <p className={TITLE_CLASS}>
              <DiaTextReveal
                text={line2}
                className="block"
                colors={REVEAL_COLORS}
                textColor="var(--hero-title-fg)"
                keepVisible
                duration={1.2}
                delay={0.15}
              />
            </p>
          </div>
        </div>

        {/* Bottom-right info card — subtext + CTA live here, not in the cutout */}
        <div
          className="absolute bottom-4 left-1/2 z-20 w-[18rem] max-w-[calc(100%-2rem)] -translate-x-1/2 rounded-3xl p-2.5 sm:bottom-6 sm:left-auto sm:right-6 sm:w-[19rem] sm:max-w-[calc(100%-3rem)] sm:translate-x-0"
          style={{ backgroundColor: PANEL }}
        >
          <div className="px-3 pb-2 pt-4">
            <h2 className="font-heading text-lg font-semibold text-white">
              {cardTitle}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-white/60">
              {cardText}
            </p>
            <a
              href={ctaHref}
              className="mt-4 flex items-center justify-between text-xl bg-white rounded-md font-semibold text-primary dark:text-primary-foreground pl-4 pr-3 py-1 transition-opacity hover:opacity-80"
            >
              {ctaLabel}
              <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} className="size-5" />
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
