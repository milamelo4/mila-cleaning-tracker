import { useContext, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle } from "lucide-react";
import {
  collection,
  onSnapshot,
  query,
  where,
} from "firebase/firestore";

import { db } from "../firebase";
import { MemberContext } from "../context/MemberContext";

type BillingReview = {
  id: string;
  clientName: string;
  billingMonth: string;
  reason: string;
};

type ReviewState = {
  reviews: BillingReview[];
  error: boolean;
};

function formatMonth(month: string): string {
  if (!/^\d{4}-\d{2}$/.test(month)) {
    return month;
  }

  const date = new Date(`${month}-01T12:00:00Z`);

  if (Number.isNaN(date.getTime())) {
    return month;
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function getReason(reason: string): string {
  if (reason === "LEGACY_MONTHLY_CONFLICT") {
    return "Older payment records exist for this month. Review them before adjusting the monthly invoice.";
  }

  if (reason === "PAID_MONTHLY_PAYOUT_EXCEEDS_CHARGE") {
    return "Helper payouts exceed the recorded charge on a paid monthly invoice.";
  }

  return "This month's payment records need a manual review.";
}

export default function BillingReviewAlerts() {
  const member = useContext(MemberContext);
  const isAdmin =
    member?.role === "admin" && member.loadingRole === false;

  const [state, setState] = useState<ReviewState>({
    reviews: [],
    error: false,
  });

  useEffect(() => {
    if (!isAdmin) {
      return;
    }

    const reviewsQuery = query(
      collection(
        db,
        "businesses",
        "mila-cleaning-tracker",
        "billingReviews",
      ),
      where("status", "==", "Open"),
    );

    return onSnapshot(
      reviewsQuery,
      (snapshot) => {
        const reviews: BillingReview[] = snapshot.docs.map(
          (document) => {
            const data = document.data();

            return {
              id: document.id,
              clientName:
                typeof data.clientName === "string"
                  ? data.clientName
                  : "Unknown client",
              billingMonth:
                typeof data.billingMonth === "string"
                  ? data.billingMonth
                  : "",
              reason:
                typeof data.reason === "string"
                  ? data.reason
                  : "",
            };
          },
        );

        reviews.sort((a, b) =>
          a.clientName.localeCompare(b.clientName),
        );

        setState({ reviews, error: false });
      },
      (error) => {
        console.error("Failed to load billing reviews:", error);
        setState({ reviews: [], error: true });
      },
    );
  }, [isAdmin]);

  if (!isAdmin) {
    return null;
  }

  if (state.error) {
    return (
      <section role="alert" className="rounded-2xl border border-amber-300 p-4">
        Could not load billing reviews. Please try again later.
      </section>
    );
  }

  if (state.reviews.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="Billing reviews"
      role="alert"
      className="rounded-2xl border border-amber-300 bg-amber-50 p-5 text-amber-950"
    >
      <h2 className="flex items-center gap-2 text-lg font-bold">
        <AlertTriangle size={20} aria-hidden="true" />
        Billing Review Needed ({state.reviews.length})
      </h2>

      <p className="mt-2 text-sm">
        These cleanings were completed, but their payments need attention.
        Existing payment records were preserved.
      </p>

      <ul className="mt-4 space-y-3">
        {state.reviews.map((review) => (
          <li
            key={review.id}
            className="rounded-xl border border-amber-200 bg-white p-4"
          >
            <div className="flex flex-wrap items-center gap-2 font-semibold">
              <span>{review.clientName}</span>
              <span>— {formatMonth(review.billingMonth)}</span>
            </div>

            <p className="mt-2 text-sm">
              {getReason(review.reason)}
            </p>
          </li>
        ))}
      </ul>

      <Link
        to="/payments"
        className="mt-4 inline-block font-semibold underline underline-offset-4"
      >
        Review payments
      </Link>
    </section>
  );
}
