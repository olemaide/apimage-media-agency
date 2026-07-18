import { Button } from "@/components/ui/button"
import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowRight01Icon } from "@hugeicons/core-free-icons"
import { getSettings } from "@/lib/settings-server"

export async function About() {
  // Tenant overrides (Admin → Settings → Content → About); blank = built-in copy
  const { content } = await getSettings()
  const about = content.about

  return (
    <section id="about" className="bg-background px-6 py-24">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-12 lg:grid-cols-2 lg:items-center">
        {/* Text side */}
        <div>
          <p className="mb-4 text-sm font-medium tracking-widest text-muted-foreground uppercase">
            {about.subtitle?.trim() || "About us"}
          </p>
          <h2 className="font-heading text-4xl font-semibold text-foreground md:text-5xl">
            {about.title?.trim() ? (
              about.title
            ) : (
              <>
                A Media Agency?
                <br />
                <span className="text-muted-foreground">Yes, but better.</span>
              </>
            )}
          </h2>
          <p className="mt-6 max-w-md text-lg leading-relaxed text-muted-foreground">
            {about.body?.trim() ? (
              about.body.split("\n").map((line, i, arr) => (
                <span key={i}>
                  {line}
                  {i < arr.length - 1 && <br />}
                </span>
              ))
            ) : (
              <>
                No calls. Cheap. Quick. High quality.<br />
                Made by John and Jane, at Acme.
              </>
            )}
          </p>
          <Button asChild size="lg" className="mt-8 gap-2 text-primary-foreground">
            <a href="/signup">
              Get your video
              <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} className="size-4" />
            </a>
          </Button>
        </div>

        {/* Team photos — a slightly tilted stack of cards that swap on hover.
            Images are replaceable in Admin → Settings → Content → About. */}
        <div className="group relative mx-auto aspect-[4/5] w-full max-w-sm">
          {/* Top card */}
          <div className="absolute left-0 top-0 z-20 aspect-[4/5] w-[88%] -rotate-3 overflow-hidden rounded-2xl border border-border/60 bg-muted shadow-xl transition-all duration-500 ease-out group-hover:translate-x-[14%] group-hover:translate-y-[14%] group-hover:rotate-3 group-hover:z-10">
            {about.image1Url?.trim() ? (
              // eslint-disable-next-line @next/next/no-img-element -- runtime-configured URL
              <img src={about.image1Url} alt="Team" className="absolute inset-0 h-full w-full object-cover" />
            ) : (
              // Neutral placeholder — upload your team photo in Admin → Settings → Content → About
              <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-muted to-muted-foreground/20">
                <span className="text-sm text-muted-foreground">Your photo here</span>
              </div>
            )}
          </div>
          {/* Bottom card */}
          <div className="absolute left-0 top-0 z-10 aspect-[4/5] w-[88%] translate-x-[14%] translate-y-[14%] rotate-3 overflow-hidden rounded-2xl border border-border/60 bg-muted shadow-xl transition-all duration-500 ease-out group-hover:translate-x-0 group-hover:translate-y-0 group-hover:-rotate-3 group-hover:z-20">
            {about.image2Url?.trim() ? (
              // eslint-disable-next-line @next/next/no-img-element -- runtime-configured URL
              <img src={about.image2Url} alt="Team" className="absolute inset-0 h-full w-full object-cover" />
            ) : (
              // Neutral placeholder — upload your team photo in Admin → Settings → Content → About
              <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-tl from-muted to-muted-foreground/20">
                <span className="text-sm text-muted-foreground">Your photo here</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
