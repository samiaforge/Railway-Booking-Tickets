import ClosingCTA from "@/components/closingCta"
import FAQ from "@/components/FAQ"
import Footer from "@/components/footer"
import PaymentMethods from "@/components/payment-methods"
import PopularRoutes from "@/components/popular-routes"
import { SiteHero } from "@/components/site-hero"
import { SiteNavbar } from "@/components/site-navbar"

export default function Page() {
  return (
    <div className="min-h-svh bg-background text-foreground">
      <SiteNavbar />
      <main>
        <SiteHero />
        <PopularRoutes />
      </main>
      <PaymentMethods />
      <FAQ />
      <ClosingCTA />
      <Footer />
    </div>
  )
}
