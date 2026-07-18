"use client"

import * as React from "react"
import Image from "next/image"
import { useSettings } from "@/components/settings-provider"
import { Button } from "@/components/ui/button"
import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowRight01Icon } from "@hugeicons/core-free-icons"

const SERVICES = [
  {
    title: "Create your account",
    time: "10 seconds",
    description:
      "Register for free in a single click and request your first product video today. Zero sales calls.",
    image: "/compressed/step-1.webp",
  },
  {
    title: "Place your order",
    time: "1 minute",
    description:
      "No messy email chains. Share your vision, drop your reference, and place your order in a few clicks.",
    image: "/compressed/step-2.webp",
  },
  {
    title: "Get your video",
    time: "tomorrow",
    description:
      "We deliver your stunning, customer-ready product video the very next day — a viral asset that drives sales.",
    image: "/compressed/step-3.webp",
  },
]

export function Services() {
  const gridRef = React.useRef<HTMLDivElement>(null)
  const [spread, setSpread] = React.useState(false)
  // Tenant overrides (Admin → Settings → Content → Services)
  const { settings } = useSettings()
  const services = settings.content.services

  React.useEffect(() => {
    const el = gridRef.current
    if (!el) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          observer.disconnect()
          setSpread(true)
        }
      },
      { threshold: 0.4 }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <section id="services" className="bg-background px-6 py-24">
      <div className="mx-auto max-w-7xl">
        <div className="mb-16 text-center">
          <p className="mb-3 text-sm font-medium tracking-widest text-muted-foreground uppercase">
            {services.subtitle?.trim() || "How it works"}
          </p>
          <h2 className="font-heading text-4xl font-semibold text-foreground md:text-5xl">
            {services.title?.trim() || "It´s super easy"}
          </h2>
        </div>

        <div ref={gridRef} className="grid gap-6 sm:grid-cols-3">
          {SERVICES.map((service, i) => (
            <a
              key={service.title}
              href="/signup"
              className={`flex flex-col gap-3 rounded-2xl border bg-card p-3 transition-all duration-700 ease-out sm:hover:rotate-0 hover:border-primary/40 ${
                i === 0 ? "sm:-rotate-2" : i === 1 ? "sm:rotate-1" : "sm:rotate-2"
              } ${
                spread
                  ? "sm:translate-x-0"
                  : i === 0
                    ? "sm:translate-x-12"
                    : i === 2
                      ? "sm:-translate-x-12"
                      : "sm:translate-x-0"
              }`}
            >
              <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-muted">
                <Image src={service.image} alt={service.title} fill className="object-cover" />
                <span className="absolute left-2 top-2 flex size-6 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground shadow">
                  {i + 1}
                </span>
              </div>
              <div className="px-1 pb-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium">{service.title}</p>
                  <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[0.7rem] font-medium text-muted-foreground">
                    {service.time}
                  </span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{service.description}</p>
              </div>
            </a>
          ))}
        </div>

        <div className="mt-12 flex justify-center">
          <Button asChild size="lg" className="gap-2 text-primary-foreground">
            <a href="/signup">
              Get your video
              <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} className="size-4" />
            </a>
          </Button>
        </div>
      </div>
    </section>
  )
}
