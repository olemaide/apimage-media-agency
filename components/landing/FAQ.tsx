import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "@/components/ui/accordion"
import { getSettings } from "@/lib/settings-server"
import { Button } from "@/components/ui/button"
import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowRight01Icon } from "@hugeicons/core-free-icons"

const FAQS = [
  {
    question: "How fast will I get my video?",
    answer:
      "Most orders are delivered the next business day. Place your order today and your viral product video is ready to download tomorrow.",
  },
  {
    question: "What does it cost?",
    answer:
      "No hidden fees. No surprise add-ons. Just one flat rate. Sign up to view current packages.\n\nPsst: Use code EASY10 to save $10.",
  },
  {
    question: "Do I have to send you my products?",
    answer:
      "No. We work from the assets and footage you already have. Just upload what you've got when you place your order and we handle the rest.",
  },
  {
    question: "What if I'm not happy with the result?",
    answer:
      "Every order includes at least two revisions. If something isn't right, tell us and we'll fix it until you're happy with the final video.",
  },
  {
    question: "Who owns the video?",
    answer:
      "You do. Once delivered, the video is yours to use anywhere — your website, ads, social media, and beyond, with full commercial rights.",
  },
  {
    question: "How do I get started?",
    answer:
      "Create a free account, head to your Client Dashboard, and place your first order. The whole process takes just a few minutes.",
  },
]

export async function FAQ() {
  // Tenant overrides (Admin → Settings → Content → FAQ); blank = built-in copy
  const { content } = await getSettings()
  const faq = content.faq

  return (
    <section id="faq" className="bg-muted/30 px-6 py-24">
      <div className="mx-auto max-w-3xl">
        <div className="mb-16 text-center">
          <p className="mb-3 text-sm font-medium tracking-widest text-muted-foreground uppercase">
            {faq.subtitle?.trim() || "What, when, how?"}
          </p>
          <h2 className="font-heading text-4xl font-semibold text-foreground md:text-5xl">
            {faq.title?.trim() || "Most asked"}
          </h2>
        </div>

        <Accordion type="single" collapsible className="mx-auto max-w-md rounded-2xl border bg-card px-6 py-5">
          {FAQS.map((faq) => (
            <AccordionItem
              key={faq.question}
              value={faq.question}
              className="py-2 not-last:border-b"
            >
              <AccordionTrigger className="text-base hover:no-underline">
                {faq.question}
              </AccordionTrigger>
              <AccordionContent className="pb-5 whitespace-pre-line text-muted-foreground">
                {faq.answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>

        <div className="mt-16 flex justify-center">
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
