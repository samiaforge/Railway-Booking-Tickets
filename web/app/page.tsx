import { SiteHero } from "@/components/site-hero"
import { SiteNavbar } from "@/components/site-navbar"

export default function Page() {
  return (
    <div className="min-h-svh bg-background text-foreground">
      <SiteNavbar />
      <main>
        <SiteHero />
      </main>
    </div>
  )
}
