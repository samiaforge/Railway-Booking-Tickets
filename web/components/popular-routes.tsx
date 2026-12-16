import Image from "next/image"
import Link from "next/link"
import { ArrowRight } from "lucide-react"

type RouteCardProps = {
  title: string
  bengaliTitle: string
  description: string
  image: string
  imageAlt: string
  className: string
  objectPosition?: string
  large?: boolean
}

const routes: RouteCardProps[] = [
  {
    title: "Dhaka → Chattogram",
    bengaliTitle: "ঢাকা — চট্টগ্রাম",
    description: "Subarna, Sonar Bangla · from 5h 10m",
    image: "/Photo.png",
    imageAlt: "Bangladesh railway locomotive",
    className:
      "h-72 sm:col-span-2 sm:h-96 lg:col-span-4 lg:row-span-2 lg:h-auto",
    large: true,
  },
  {
    title: "Dhaka → Cox's Bazar",
    bengaliTitle: "ঢাকা — কক্সবাজার",
    description: "Overnight · the sea in 8h 50m",
    image: "/Photo_2.png",
    imageAlt: "Dhaka railway station exterior",
    className: "h-84 sm:col-span-2 sm:h-72 lg:col-span-6 lg:h-auto",
    objectPosition: "center top",
    large: true,
  },
  {
    title: "Dhaka → Sylhet",
    bengaliTitle: "ঢাকা — সিলেট",
    description: "Through tea country · 6h 40m",
    image: "/sylhet.jpeg",
    imageAlt: "Railway scenery through green tea country",
    className: "h-64 sm:h-72 lg:col-span-3 lg:h-auto",
  },
  {
    title: "Dhaka → Rajshahi",
    bengaliTitle: "ঢাকা — রাজশাহী",
    description: "Silk City Express · 6h 15m",
    image: "/rajshahi.jpeg",
    imageAlt: "Passenger train at a Bangladesh railway platform",
    className: "h-64 sm:h-72 lg:col-span-3 lg:h-auto",
  },
]

function RouteCard({
  title,
  bengaliTitle,
  description,
  image,
  imageAlt,
  className,
  objectPosition = "center",
  large = false,
}: RouteCardProps) {
  return (
    <Link
      href="/search"
      aria-label={`Find trains for ${title}`}
      className={`group relative block min-w-0 overflow-hidden rounded-xl bg-[#153B50] ${className}`}
    >
      <Image
        src={image}
        alt={imageAlt}
        fill
        sizes="(max-width: 639px) 100vw, (max-width: 1023px) 100vw, (max-width: 1279px) 60vw, 40vw"
        className="object-cover"
        style={{ objectPosition }}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#153B50]/90 via-[#153B50]/25 to-transparent" />

      <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
        <h3
          className={`font-semibold text-white ${large ? "text-xl sm:text-2xl" : "text-lg sm:text-xl"}`}
        >
          {title}
        </h3>
        <p className="mt-1 text-sm text-white/85">{bengaliTitle}</p>
        <p className="mt-2 text-xs leading-5 text-white/70 sm:text-sm">
          {description}
        </p>
      </div>
    </Link>
  )
}

export default function PopularRoutes() {
  return (
    <section className="bg-[#F4F6F3] px-5 py-20 sm:px-8 lg:px-10 lg:py-28">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-xs tracking-wider text-[#287A67]">
              POPULAR ROUTES
            </p>
            <h2 className="mt-4 text-3xl leading-tight font-bold tracking-tight text-[#153B50] sm:text-4xl">
              Where are you heading today?
            </h2>
          </div>

          <Link
            href="/search"
            className="inline-flex shrink-0 items-center gap-2 self-start text-sm font-semibold text-[#153B50] transition-colors hover:text-[#287A67] sm:self-auto"
          >
            All routes
            <ArrowRight size={16} strokeWidth={1.8} aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-10 lg:grid-rows-[18rem_16rem]">
          {routes.map((route) => (
            <RouteCard key={route.title} {...route} />
          ))}
        </div>
      </div>
    </section>
  )
}
