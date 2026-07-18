const STEPS = [
  "Create your account",
  "Place an order",
  "Enjoy your video",
]

export function Process() {
  return (
    <section id="process" className="border-b border-border/40 bg-background px-6 py-8">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
          <span className="text-xs font-medium tracking-widest text-muted-foreground/50 uppercase">
            How it works
          </span>
          <span className="hidden h-3 w-px bg-border/60 sm:block" />
          {STEPS.map((step, i) => (
            <span key={step} className="flex items-center gap-8">
              <span className="flex items-center gap-2.5 text-sm text-muted-foreground/50 transition-colors hover:text-muted-foreground">
                <span className="flex size-5 items-center justify-center rounded-full bg-primary text-[0.7rem] font-semibold text-primary-foreground">
                  {i + 1}
                </span>
                {step}
              </span>
              {i < STEPS.length - 1 && (
                <span className="hidden h-3 w-px bg-border/60 sm:block" />
              )}
            </span>
          ))}
        </div>
      </div>
    </section>
  )
}
