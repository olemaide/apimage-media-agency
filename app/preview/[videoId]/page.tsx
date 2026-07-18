import type { Metadata } from "next"
import { Navbar } from "@/components/landing/Navbar"
import { Footer } from "@/components/landing/Footer"
import { Button } from "@/components/ui/button"
import { DiaTextReveal } from "@/components/ui/dia-text-reveal"
import { getBunnyVideo, bunnyEmbedUrl } from "@/lib/bunny"
import { getSettings } from "@/lib/settings-server"

interface PageProps {
  params: Promise<{ videoId: string }>
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { videoId } = await params
  const video = await getBunnyVideo(videoId)
  const { branding } = await getSettings()
  const siteName = branding.siteName || "Acme Studio"
  return {
    title: video ? `${video.title} — ${siteName} Preview` : `Preview — ${siteName}`,
    robots: { index: false },
  }
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = Math.round(seconds % 60)
  return `${m}:${s.toString().padStart(2, "0")}`
}

export default async function PreviewPage({ params }: PageProps) {
  const { videoId } = await params
  const video = await getBunnyVideo(videoId)

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar />
      <main className="mx-auto w-full max-w-5xl flex-1 px-6 pt-28 pb-16">
        {video ? (
          <>
            <div className="mb-6">
              <p className="mb-1 text-sm font-medium tracking-wide text-muted-foreground uppercase">
                Preview
              </p>
              <h1 className="font-heading text-2xl font-semibold text-foreground md:text-3xl">
                <DiaTextReveal text={video.title} keepVisible />
              </h1>
            </div>
            <div className="overflow-hidden rounded-xl border border-border bg-black shadow-sm">
              <div className="relative aspect-video">
                <iframe
                  src={bunnyEmbedUrl(video.guid)}
                  title={video.title}
                  className="absolute inset-0 h-full w-full border-0"
                  loading="lazy"
                  allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture"
                  allowFullScreen
                />
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted-foreground">
              <span>{formatDuration(video.length)} min</span>
              <span>
                {video.width}×{video.height}
              </span>
              <span>
                Uploaded{" "}
                {new Date(video.dateUploaded).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </span>
            </div>
            {video.encodeProgress < 100 && (
              <p className="mt-4 text-sm text-muted-foreground">
                This video is still processing ({video.encodeProgress}%) — playback
                quality may be limited for a few minutes.
              </p>
            )}
            <div className="mt-10 flex flex-col items-center gap-4 rounded-2xl border bg-card px-6 py-8 text-center sm:flex-row sm:justify-between sm:px-8 sm:text-left">
              <div>
                <h2 className="font-heading text-lg font-semibold text-foreground">
                  Want a video like this?
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Order today, get your video tomorrow. Revisions included.
                </p>
              </div>
              <Button asChild variant="default" size="lg" className="shrink-0 text-primary-foreground">
                <a href="/signup">Order a video</a>
              </Button>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center py-24 text-center">
            <h1 className="font-heading text-2xl font-semibold text-foreground md:text-3xl">
              Video not found
            </h1>
            <p className="mt-3 max-w-md text-muted-foreground">
              This preview link is invalid or the video is no longer available.
              Double-check the link you were given, or contact us for a new one.
            </p>
            <a
              href="/"
              className="mt-8 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              ← Back to home
            </a>
          </div>
        )}
      </main>
      <Footer />
    </div>
  )
}
