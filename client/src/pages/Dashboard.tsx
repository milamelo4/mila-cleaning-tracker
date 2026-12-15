import { useContext } from "react";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

import DashboardAttentionSection from "../components/dashboard/DashboardAttentionSection";
import DashboardNextCleanings from "../components/dashboard/DashboardNextCleanings";
import DashboardSnapshotSection from "../components/dashboard/DashboardSnapshotSection";
import { CleaningContext } from "../context/CleaningContext";
import { ClientContext } from "../context/ClientContext";
import { PaymentContext } from "../context/PaymentContext";

const getLocalDateKey = (date: Date) =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");

function Dashboard() {
  const cleaningContext = useContext(CleaningContext);
  const clientContext = useContext(ClientContext);
  const paymentContext = useContext(PaymentContext);

  if (!cleaningContext) {
    throw new Error("CleaningContext not found");
  }

  if (!clientContext) {
    throw new Error("ClientContext not found");
  }

  if (!paymentContext) {
    throw new Error("PaymentContext not found");
  }

  const { cleanings } = cleaningContext;
  const { clients } = clientContext;
  const { payments } = paymentContext;

  const now = new Date();
  const today = getLocalDateKey(now);

  const currentYear = String(now.getFullYear());
  const currentMonth = String(now.getMonth() + 1).padStart(2, "0");
  const currentMonthPrefix = `${currentYear}-${currentMonth}`;

  const currentMonthLabel = new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
  }).format(now);

  const activeClients = clients.filter((client) => client.active).length;

  const monthCleanings = cleanings.filter(
    (cleaning) =>
      cleaning.date.startsWith(currentMonthPrefix) &&
      cleaning.status !== "Cancelled",
  );

  const completedThisMonth = monthCleanings.filter(
    (cleaning) => cleaning.status === "Completed",
  ).length;

  const upcomingCleanings = cleanings
    .filter(
      (cleaning) => cleaning.status === "Scheduled" && cleaning.date >= today,
    )
    .sort((first, second) =>
      `${first.date}T${first.startTime}`.localeCompare(
        `${second.date}T${second.startTime}`,
      ),
    );

  const nextCleanings = upcomingCleanings.slice(0, 5);

  const unpaidPayments = payments.filter((payment) => !payment.paid);

  const unpaidBalance = unpaidPayments.reduce(
    (total, payment) => total + payment.amountCharged,
    0,
  );

  return (
    <div className="mx-auto w-full max-w-5xl space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-[var(--blue-dark)]">
            Business overview
          </p>

          <h1 className="mt-1 text-3xl font-bold text-[var(--charcoal)]">
            Dashboard
          </h1>

          <p className="mt-1 text-[var(--muted)]">{currentMonthLabel}</p>
        </div>

        <Link
          to="/finances"
          className="flex items-center gap-2 rounded-xl bg-[var(--blue-dark)] px-4 py-3 font-medium text-white transition hover:bg-[var(--blue)]"
        >
          View finances
          <ArrowRight size={18} />
        </Link>
      </div>

      <DashboardSnapshotSection
        activeClients={activeClients}
        appointments={monthCleanings.length}
        completed={completedThisMonth}
        upcoming={upcomingCleanings.length}
      />

      <DashboardAttentionSection
        unpaidCount={unpaidPayments.length}
        unpaidBalance={unpaidBalance}
      />

      <DashboardNextCleanings
        cleanings={nextCleanings}
        clients={clients}
      />
    </div>
  );
}

export default Dashboard;
