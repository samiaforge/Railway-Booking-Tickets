import Image from "next/image"
import { Lock } from "lucide-react"

type PaymentMethodItem = {
  name: string
  logo?: string
  width?: number
  height?: number
  large?: boolean
}

const paymentGroups: Array<{
  label: string
  description: string
  methods: PaymentMethodItem[]
}> = [
  {
    label: "Mobile banking",
    description: "Pay from your wallet",
    methods: [
      {
        name: "bKash",
        logo: "/Bkash-Logo.png",
        width: 3840,
        height: 2160,
        large: true,
      },
      { name: "Nagad", logo: "/nogod-logo.png", width: 738, height: 258 },
      {
        name: "Rocket",
        logo: "/rocket-logo.png",
        width: 563,
        height: 355,
        large: true,
      },
    ],
  },
  {
    label: "Cards",
    description: "Visa, Mastercard, Amex",
    methods: [
      {
        name: "Visa",
        logo: "/visa-logo.png",
        width: 600,
        height: 600,
        large: true,
      },
      {
        name: "Mastercard",
        logo: "/Mastercard-Logo.png",
        width: 3840,
        height: 2160,
      },
      {
        name: "Amex",
        logo: "/Amex-logo.png",
        width: 512,
        height: 512,
        large: true,
      },
    ],
  },
]

function PaymentMethod({ method }: { method: PaymentMethodItem }) {
  return (
    <li className="flex min-h-[4.75rem] min-w-0 items-center justify-center px-2 py-4 sm:justify-start sm:px-5">
      {method.logo ? (
        <Image
          src={method.logo}
          alt={method.name}
          width={method.width ?? 600}
          height={method.height ?? 600}
          className={`h-auto w-auto max-w-full object-contain ${
            method.large ? "max-h-10" : "max-h-8"
          }`}
          sizes="(max-width: 1639px) 96px, 128px"
        />
      ) : (
        <span className="text-[0.8rem] leading-5 font-semibold text-[#153B50] sm:text-sm">
          {method.name}
        </span>
      )}
    </li>
  )
}

export default function PaymentMethods() {
  return (
    <section
      aria-labelledby="payment-methods-heading"
      className="bg-[#F4F6F3] px-5 py-20 sm:px-8 lg:px-10 lg:py-28"
    >
      <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:items-center lg:gap-20">
        <div>
          <h2
            id="payment-methods-heading"
            className="mt-4 max-w-md text-3xl leading-[1.15] font-bold tracking-tight text-[#153B50] sm:text-4xl"
          >
            Pay the way you already pay.
          </h2>

          <p className="mt-5 max-w-md text-sm leading-7 text-[#61747B] sm:text-base">
            Every payment runs through SSLCommerz and is verified on our server
            before your seat is confirmed. No card details or PINs ever reach
            SIGNAL&SCHEDULE.
          </p>

          <p className="mt-7 inline-flex items-center gap-2 text-xs font-medium text-[#287A67]">
            <Lock size={14} strokeWidth={1.8} aria-hidden="true" />
            Secured by SSLCommerz
          </p>
        </div>

        <div>
          <div className="min-w-0 overflow-hidden rounded-md border border-[#DCE5E7] bg-white">
            <div className="divide-y divide-[#DCE5E7]">
              {paymentGroups.map((group) => (
                <div
                  key={group.label}
                  className="grid grid-cols-1 sm:grid-cols-[9rem_minmax(0,1fr)]"
                >
                  <div className="px-5 py-5 sm:px-6 sm:py-6">
                    <h3 className="text-sm font-semibold text-[#153B50]">
                      {group.label}
                    </h3>
                    <p className="mt-1 text-xs leading-5 text-[#61747B]">
                      {group.description}
                    </p>
                  </div>

                  <ul className="grid grid-cols-3 divide-x divide-[#DCE5E7] border-t border-[#DCE5E7] sm:border-t-0 sm:border-l sm:border-[#DCE5E7]">
                    {group.methods.map((method) => (
                      <PaymentMethod key={method.name} method={method} />
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          <p className="mt-5 text-sm leading-6 text-[#61747B]">
            <span className="font-semibold text-[#153B50]">Net banking</span>{" "}
            from most Bangladeshi banks, on the same secure page.
          </p>
        </div>
      </div>
    </section>
  )
}
