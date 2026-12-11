export type FaqItem = {
  question: string;
  answer: string;
};

// Sample internal FAQ/policy knowledge for the railway ticket booking assistant.
export const railwayFaq: FaqItem[] = [
  {
    question: "Do you offer refunds?",
    answer:
      "No. We do not have a refund policy. Once a booking is confirmed and payment is completed, tickets cannot be refunded.",
  },
  {
    question: "Can I cancel my ticket and get my money back?",
    answer:
      "Tickets cannot be refunded. If you need help with a booking issue, please contact support with your booking reference.",
  },
  {
    question: "Are there trains after midnight?",
    answer:
      "No. We do not operate trains between 12:00 AM (midnight) and 6:00 AM. Available departures start from 6:00 AM onward.",
  },
  {
    question: "What are the train operating hours?",
    answer:
      "Trains run from 6:00 AM to 11:59 PM. There is no train service from 12:00 AM to 6:00 AM.",
  },
  {
    question: "How do I book a ticket?",
    answer:
      "Search for a route and date, choose an available trip, select your seat, and complete payment to confirm the booking. A booking is confirmed only after successful payment validation.",
  },
  {
    question: "When is my booking confirmed?",
    answer:
      "A booking is confirmed only after payment is successfully validated. Until then, it may remain pending payment.",
  },
  {
    question: "What payment methods are supported?",
    answer:
      "Payments are processed through SSLCommerz. Available payment options depend on SSLCommerz at checkout.",
  },
  {
    question: "Can I change my seat after booking?",
    answer:
      "Seat changes after confirmation are not supported through self-service right now. Please contact support for assistance.",
  },
  {
    question: "How can I check my booking status?",
    answer:
      "You can check your booking details from your account/dashboard using your booking information. Booking statuses include pending payment, confirmed, and cancelled.",
  },
  {
    question: "What happens if my payment fails?",
    answer:
      "If payment is not completed or fails, the booking will not be confirmed. You can try booking again, subject to seat availability.",
  },
];
