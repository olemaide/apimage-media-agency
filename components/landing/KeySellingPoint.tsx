"use client"

import * as React from "react"
import { useSettings } from "@/components/settings-provider"
import { Button } from "@/components/ui/button"
import { ShineBorder } from "@/components/ui/shine-border"
import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowRight01Icon } from "@hugeicons/core-free-icons"

// Likelihood-to-buy, ascending. Illustrative of the well-documented lift
// that a quality product video has over photos or no video at all.
const BARS = [
  { label: "No video", height: 22 },
  { label: "Photos", height: 38 },
  { label: "Video", height: 100, hero: true },
]

export function KeySellingPoint() {
  // Tenant overrides (Admin → Settings → Content → Key Selling Point)
  const { settings } = useSettings()
  const ksp = settings.content.keySellingPoint
  const barsRef = React.useRef<HTMLDivElement>(null)
  const [spread, setSpread] = React.useState(false)
  const [shineMounted, setShineMounted] = React.useState(false)
  const [shineVisible, setShineVisible] = React.useState(false)

  React.useEffect(() => {
    const el = barsRef.current
    if (!el) return
    const timers: ReturnType<typeof setTimeout>[] = []
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          observer.disconnect()
          // Spread the bars apart from their huddled starting position.
          setSpread(true)
          // Mount, fade in, hold, fade out, then unmount.
          setShineMounted(true)
          timers.push(setTimeout(() => setShineVisible(true), 50))
          timers.push(setTimeout(() => setShineVisible(false), 4000))
          timers.push(setTimeout(() => setShineMounted(false), 4800))
        }
      },
      { threshold: 0.5 }
    )
    observer.observe(el)
    return () => {
      observer.disconnect()
      timers.forEach(clearTimeout)
    }
  }, [])

  return (
    <section className="bg-background px-6 py-28">
      <div className="mx-auto max-w-3xl text-center">
        <p className="mb-4 text-sm font-medium tracking-widest text-muted-foreground uppercase">
          {ksp.subtitle?.trim() || "Why video"}
        </p>
        <h2 className="font-heading text-4xl font-semibold text-foreground md:text-5xl">
          {ksp.title?.trim() || "Video sells. By a lot."}
        </h2>

        {/* Ascending bars = likelihood to buy */}
        <div ref={barsRef} className="mx-auto mt-16 flex h-64 max-w-md items-end justify-center gap-6 sm:gap-10">
          {BARS.map((bar, i) => (
            <div
              key={bar.label}
              className={`flex h-full flex-1 flex-col items-center justify-end gap-3 transition-transform duration-700 ease-out ${
                spread
                  ? "translate-x-0"
                  : i === 0
                    ? "translate-x-10"
                    : i === 2
                      ? "-translate-x-10"
                      : "translate-x-0"
              }`}
            >
              <div className="relative flex w-full flex-1 items-end">
                {bar.hero && (
                  <span className="absolute inset-x-0 -top-2 -translate-y-full text-center font-heading text-3xl font-semibold text-foreground sm:text-4xl">
                    +63%
                  </span>
                )}
                <div
                  className={`relative w-full overflow-hidden rounded-t-xl transition-all duration-700 ${
                    bar.hero
                      ? "bg-primary shadow-lg shadow-primary/30"
                      : "bg-muted-foreground/15"
                  }`}
                  style={{ height: `${bar.height}%` }}
                >
                  {bar.hero && shineMounted && (
                    <ShineBorder
                      borderWidth={3}
                      duration={12}
                      shineColor={["#e8ff4f", "#ba8cf3", "#61e2ff"]}
                      className={`rounded-t-xl transition-opacity duration-700 ease-in-out ${
                        shineVisible ? "opacity-100" : "opacity-0"
                      }`}
                    />
                  )}
                </div>
              </div>
              <span
                className={`text-sm ${
                  bar.hero ? "font-semibold text-foreground" : "text-muted-foreground"
                }`}
              >
                {bar.label}
              </span>
            </div>
          ))}
        </div>

        <p className="mx-auto mt-12 max-w-md text-sm text-muted-foreground">
          Shoppers are <span className="font-medium text-foreground">63% more likely to buy</span> after watching a product video.
        </p>
        <p className="mt-2 text-xs text-muted-foreground/60">
          Source: Wyzowl, State of Video Marketing
        </p>

        <Button asChild size="lg" className="mt-10 gap-2 text-primary-foreground">
          <a href="/signup">
            Get your video
            <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} className="size-4" />
          </a>
        </Button>
      </div>
    </section>
  )
}
