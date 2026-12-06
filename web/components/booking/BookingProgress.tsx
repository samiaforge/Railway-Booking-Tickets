import { Check } from "lucide-react";

const steps = [
  { id: "seats", label: "Seats" },
  { id: "passengers", label: "Passengers" },
  { id: "payment", label: "Payment" },
  { id: "ticket", label: "Ticket" },
] as const;

export type BookingStep = (typeof steps)[number]["id"];

type BookingProgressProps = {
  current: BookingStep;
  completed?: boolean;
};

export function BookingProgress({ current, completed = false }: BookingProgressProps) {
  const currentIndex = steps.findIndex((step) => step.id === current);

  return (
    <ol aria-label="Booking progress" className="flex flex-wrap items-center gap-x-3 gap-y-2">
      {steps.map((step, index) => {
        const isDone = completed ? index <= currentIndex : index < currentIndex;
        const isCurrent = !completed && index === currentIndex;
        const stepNumber = index + 1;

        return (
          <li key={step.id} className="flex items-center gap-3">
            <span className="inline-flex items-center gap-2">
              <span
                className={[
                  "inline-flex h-5 w-5 items-center justify-center rounded-full text-[0.68rem] font-medium",
                  isDone
                    ? "bg-[#287A67] text-white"
                    : isCurrent
                      ? "border border-signal-navy bg-white text-signal-navy"
                      : "border border-track-mist bg-white text-[#61747B]",
                ].join(" ")}
              >
                {isDone ? <Check className="h-3 w-3" strokeWidth={2.5} /> : stepNumber}
              </span>
              <span
                className={[
                  "text-sm",
                  isCurrent ? "font-medium text-signal-navy" : "text-[#61747B]",
                ].join(" ")}
              >
                {step.label}
              </span>
            </span>

            {index < steps.length - 1 ? (
              <span aria-hidden="true" className="hidden h-px w-8 bg-track-mist sm:block" />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}