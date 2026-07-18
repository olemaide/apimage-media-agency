"use client"

import { DiaTextReveal } from "@/components/ui/dia-text-reveal"
import { Button } from "@/components/ui/button"
import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowRight01Icon } from "@hugeicons/core-free-icons"

const REVEAL_COLORS = ["#e8ff4f", "#ba8cf3", "#61e2ff"]

export function HeroV2() {
  return (
    <section className="relative h-screen w-full overflow-hidden">
      {/* Full-viewport background video */}
      <video
        src="/product-video-example.mp4"
        autoPlay
        loop
        muted
        playsInline
        className="absolute inset-0 h-full w-full object-cover"
      />

      {/* Darkening overlay so the centered text stays readable over footage. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-10"
        style={{
          background:
            "radial-gradient(120% 120% at 50% 50%, rgba(10,10,10,0.6) 0%, rgba(10,10,10,0.9) 100%)",
        }}
      />

      {/* Centered content */}
      <div className="relative z-20 flex h-full flex-col items-center justify-center px-6 text-center">
        <h1 className="font-heading max-w-5xl text-5xl font-semibold leading-[1.05] tracking-tight text-white sm:text-7xl md:text-8xl">
          <DiaTextReveal
            text="Get Product"
            className="block"
            colors={REVEAL_COLORS}
            textColor="#ffffff"
            keepVisible
            duration={1.2}
          />
                    <DiaTextReveal
            text="Videos That Sell"
            className="block"
            colors={REVEAL_COLORS}
            textColor="#ffffff"
            keepVisible
            duration={1.6}
          />
        </h1>

        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-white/70 sm:text-xl">
          We make videos, not small talk. Order today. Get your video <br />tomorrow. Watch the
          customers roll in.
        </p>

        <div className="mt-10 flex flex-col items-center gap-4 sm:flex-row">
          <Button asChild variant="default" size="lg" className="text-primary-foreground">
            <a href="/signup">
              Get Product Video
            </a>
          </Button>
          <Button asChild size="lg" variant="outline">
            <a href="#portfolio">View Work</a>
          </Button>
        </div>
      </div>
    </section>
  )
}
