"use client"

import { useEffect, useRef, type ReactNode } from "react"
import { useSettings } from "@/components/settings-provider"
import { Button } from "@/components/ui/button"

type ScrollVideoProps = {
  id?: string
  reverse?: boolean
  eyebrow: string
  title: ReactNode
  paragraphs: string[]
  src: string
}

function ScrollVideo({
  id,
  reverse = false,
  eyebrow,
  title,
  paragraphs,
  src,
}: ScrollVideoProps) {
  const sectionRef = useRef<HTMLElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const section = sectionRef.current
    const video = videoRef.current
    if (!section || !video) return

    // The scroll-scrub effect uses a tall sticky section, which hijacks scrolling
    // on touch devices. Only enable it on desktop; on mobile the video simply
    // autoplays on a loop and the page scrolls past it normally.
    const desktop = window.matchMedia("(min-width: 768px)")

    let raf = 0
    const update = () => {
      raf = 0
      const rect = section.getBoundingClientRect()
      const scrollable = rect.height - window.innerHeight
      if (scrollable <= 0) return
      // 0 when the section's top hits the viewport top, 1 when its bottom does.
      const progress = Math.min(Math.max(-rect.top / scrollable, 0), 1)
      const duration = video.duration
      if (Number.isFinite(duration) && duration > 0) {
        video.currentTime = progress * duration
      }
    }

    const onScroll = () => {
      // Coalesce scroll events into one seek per frame for smooth scrubbing.
      if (!raf) raf = requestAnimationFrame(update)
    }

    const enableScrub = () => {
      // Scroll drives playback, so the video must never play on its own.
      video.loop = false
      video.pause()
      window.addEventListener("scroll", onScroll, { passive: true })
      window.addEventListener("resize", onScroll)
      video.addEventListener("loadedmetadata", update)
      update()
    }

    const disableScrub = () => {
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onScroll)
      video.removeEventListener("loadedmetadata", update)
      if (raf) cancelAnimationFrame(raf)
    }

    const enableAutoplay = () => {
      video.loop = true
      const play = video.play()
      if (play) play.catch(() => {})
    }

    const apply = () => {
      if (desktop.matches) {
        video.loop = false
        enableScrub()
      } else {
        disableScrub()
        enableAutoplay()
      }
    }

    apply()
    desktop.addEventListener("change", apply)

    return () => {
      desktop.removeEventListener("change", apply)
      disableScrub()
      video.loop = false
    }
  }, [])

  return (
    <section id={id} ref={sectionRef} className="relative bg-background md:h-[200vh]">
      <div className="flex items-center overflow-hidden py-16 md:sticky md:top-0 md:h-screen md:py-0">
        <div className="mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-12 px-6 md:grid-cols-2">
          {/* Description */}
          <div className={reverse ? "order-2 md:order-2" : "order-2 md:order-1"}>
            <p className="mb-3 text-sm font-medium tracking-widest text-muted-foreground uppercase">
              {eyebrow}
            </p>
            <h2 className="font-heading text-4xl font-semibold text-foreground md:text-5xl">
              {title}
            </h2>
            {paragraphs.map((p, i) => (
              <p key={i} className={`max-w-md text-muted-foreground ${i === 0 ? "mt-5" : "mt-3"}`}>
                {p}
              </p>
            ))}
            <Button asChild size="lg" className="mt-8">
              <a href="/signup">Get your video</a>
            </Button>
          </div>

          {/* Scroll-scrubbed video */}
          <div
            className={`overflow-hidden rounded-3xl border border-border/60 bg-muted ${
              reverse ? "order-1 md:order-1" : "order-1 md:order-2"
            }`}
          >
            <video
              ref={videoRef}
              src={src}
              muted
              playsInline
              preload="auto"
              className="aspect-[4/5] h-full w-full object-cover"
            />
          </div>
        </div>
      </div>
    </section>
  )
}

export function Portfolio() {
  // Tenant overrides for both showcase blocks (Admin → Settings → Content),
  // including their videos.
  const { settings } = useSettings()
  const portfolio = settings.content.portfolio
  const portfolio2 = settings.content.portfolio2

  return (
    <>
      <ScrollVideo
        id="portfolio"
        eyebrow={portfolio.subtitle?.trim() || "Made to sell"}
        title={portfolio.title?.trim() || <>From viewer to buyer.</>}
        paragraphs={
          portfolio.body?.trim()
            ? portfolio.body.split("\n").filter(Boolean)
            : [
                "Scroll-stopping footage that turns viewers into buyers.",
                "Studio quality. No studio. No five-figure invoice.",
              ]
        }
        src={portfolio.videoUrl?.trim() || "/product-video-example-3.mp4"}
      />
      <ScrollVideo
        reverse
        eyebrow={portfolio2.subtitle?.trim() || "Built to convert"}
        title={portfolio2.title?.trim() || "Tomorrow's ad, today."}
        paragraphs={
          portfolio2.body?.trim()
            ? portfolio2.body.split("\n").filter(Boolean)
            : [
                "Order in a click. It's ready by morning.",
                "No phone calls, no briefs, no waiting.",
              ]
        }
        src={portfolio2.videoUrl?.trim() || "/apimage-video-example-6.mov"}
      />
    </>
  )
}
