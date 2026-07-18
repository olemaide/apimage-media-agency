import { Navbar } from "@/components/landing/Navbar"
import { HeroV2 } from "@/components/landing/HeroV2"
import { Services } from "@/components/landing/Services"
import { Portfolio } from "@/components/landing/Portfolio"
import { About } from "@/components/landing/About"
import { Clients } from "@/components/landing/Clients"
import { KeySellingPoint } from "@/components/landing/KeySellingPoint"
import { FAQ } from "@/components/landing/FAQ"
import { Footer } from "@/components/landing/Footer"
import { Hero } from "@/components/landing/Hero"

export default function Page() {
  return (
    <div className="bg-background">
      <Navbar />
      <main>
        <Hero />
        <Clients />
        <KeySellingPoint />
        <Services />
        <Portfolio />
        <About />
        <FAQ />
      </main>
      <Footer />
    </div>
  )
}
