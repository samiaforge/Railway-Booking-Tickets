import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatBdt } from "@/lib/trip-utils";

type BookingSummaryProps = {
  fareAmountMinor: number;
  selectedSeatNumbers: number[];
  onContinue?: () => void;
  continueDisabled?: boolean;
};

export function BookingSummary({
  fareAmountMinor,
  selectedSeatNumbers,
  onContinue,
  continueDisabled = false,
}: BookingSummaryProps) {
  const totalFareMinor = fareAmountMinor * selectedSeatNumbers.length;
  const hasSelection = selectedSeatNumbers.length > 0;

  return (
    <Card>
      <CardContent className="pt-5">
        <h2 className="text-base font-semibold tracking-[-0.01em] text-signal-navy">
          Booking summary
        </h2>

        <div className="mt-4 space-y-3 text-sm">
          <div className="flex items-start justify-between gap-4">
            <span className="text-[#61747B]">Selected seats</span>
            <span className="text-right font-mono text-signal-navy">
              {hasSelection ? selectedSeatNumbers.join(", ") : "None"}
            </span>
          </div>

          <div className="flex items-start justify-between gap-4">
            <span className="text-[#61747B]">Fare per seat</span>
            <span className="font-mono text-signal-navy">{formatBdt(fareAmountMinor)}</span>
          </div>

          <div className="flex items-start justify-between gap-4 border-t border-track-mist pt-3">
            <span className="font-medium text-signal-navy">Total</span>
            <span className="font-mono font-medium text-signal-navy">
              {formatBdt(totalFareMinor)}
            </span>
          </div>
        </div>

        <Button
          className="mt-5 w-full"
          disabled={continueDisabled || !hasSelection}
          onClick={onContinue}
        >
          Continue
        </Button>

        <p className="mt-3 text-[0.72rem] leading-5 text-[#61747B]">
          Passenger details and payment will be added in the next steps.
        </p>
      </CardContent>
    </Card>
  );
}
