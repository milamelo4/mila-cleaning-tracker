import { useContext, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  Banknote,
  Clock,
  DollarSign,
  ReceiptText,
  TrendingUp,
  Wallet,
  type LucideIcon,
} from "lucide-react";

import { CleaningContext } from "../context/CleaningContext";
import { ClientContext } from "../context/ClientContext";
import { PaymentContext } from "../context/PaymentContext";
import { MemberContext } from "../context/MemberContext";

import type { Payment } from "../types/payment";
import {
  calculateNetEarnings,
  calculateNetOnPaidInvoices,
} from "../utils/paymentCalculations";
import { calculateFinanceProjection } from "../utils/financeProjections";

import HelperPaySettings from "../components/HelperPaySettings";
import BillingReviewAlerts from "../components/BillingReviewAlerts";

type Period =
  | "this-month"
  | "last-month"
  | "this-year"
  | "last-year";

type MetricCardProps = {
  label: string;
  value: string;
  note?: string;
  icon: LucideIcon;
  className?: string;
};

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount);

const formatHours = (hours: number) =>
  `${Number(hours.toFixed(2))} hrs`;

const formatDate = (date: string) =>
  new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(`${date}T00:00:00`));

const getLocalDateKey = (date: Date) =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");

const getPaymentReferenceDate = (payment: Payment) => {
  if (
    payment.billingType === "Biweekly" &&
    payment.periodEnd
  ) {
    return payment.periodEnd;
  }

  return payment.cleaningDate;
};

const getPaymentDateLabel = (payment: Payment) => {
  if (
    payment.billingType === "Biweekly" &&
    payment.periodStart &&
    payment.periodEnd
  ) {
    return `Biweekly period ${formatDate(
      payment.periodStart
    )}  -  ${formatDate(payment.periodEnd)}`;
  }

  if (payment.cleaningDate) {
    return `Cleaning on ${formatDate(
      payment.cleaningDate
    )}`;
  }

  return "Payment date unavailable";
};

function MetricCard({
  label,
  value,
  note,
  icon: Icon,
  className = "",
}: MetricCardProps) {
  return (
    <div
      className={`rounded-2xl border border-[var(--border-soft)] bg-white p-4 shadow-sm ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--blue-dark)]">
            {label}
          </p>

          <p className="mt-2 text-xl font-bold text-[var(--charcoal)]">
            {value}
          </p>

          {note && (
            <p className="mt-1 text-xs text-[var(--muted)]">
              {note}
            </p>
          )}
        </div>

        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--cream)] text-[var(--blue-dark)]">
          <Icon size={16} />
        </div>
      </div>
    </div>
  );
}

function Finances() {
  const paymentContext = useContext(PaymentContext);
  const cleaningContext = useContext(CleaningContext);
  const clientContext = useContext(ClientContext);
  const memberContext = useContext(MemberContext);

  if (!paymentContext) {
    throw new Error("PaymentContext not found");
  }

  if (!cleaningContext) {
    throw new Error("CleaningContext not found");
  }

  if (!clientContext) {
    throw new Error("ClientContext not found");
  }

  const { payments } = paymentContext;
  const { cleanings } = cleaningContext;
  const { clients } = clientContext;
  const helpers = memberContext?.helpers ?? [];

  const [period, setPeriod] = useState<Period>("this-month");
  const [clientFilter, setClientFilter] = useState("all");

  const now = new Date();
  const today = getLocalDateKey(now);

  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;

  const lastMonthDate = new Date(
    now.getFullYear(),
    now.getMonth() - 1,
    1
  );

  const getMonthPrefix = (year: number, month: number) =>
    `${year}-${String(month).padStart(2, "0")}`;

  const matchesPeriod = (date: string) => {
    if (!date) {
      return false;
    }

    if (period === "this-month") {
      return date.startsWith(
        getMonthPrefix(currentYear, currentMonth)
      );
    }

    if (period === "last-month") {
      return date.startsWith(
        getMonthPrefix(
          lastMonthDate.getFullYear(),
          lastMonthDate.getMonth() + 1
        )
      );
    }

    if (period === "this-year") {
      return date.startsWith(String(currentYear));
    }

    return date.startsWith(String(currentYear - 1));
  };

  const matchesClient = (clientId: string) =>
    clientFilter === "all" || clientId === clientFilter;

  const filteredPayments = payments.filter(
    (payment) =>
      matchesPeriod(
        getPaymentReferenceDate(payment)
      ) &&
      matchesClient(payment.clientId)
  );

  const grossRevenue = filteredPayments.reduce(
    (total, payment) => total + payment.amountCharged,
    0
  );

  const helperPayouts = filteredPayments.reduce(
    (total, payment) => total + payment.helperPayout,
    0
  );

  const netEarnings = filteredPayments.reduce(
    (total, payment) =>
      total +
      calculateNetEarnings(
        payment.amountCharged,
        payment.helperPayout
      ),
    0
  );

  const netOnPaidInvoices = calculateNetOnPaidInvoices(filteredPayments);

  const unpaidPayments = filteredPayments
    .filter((payment) => !payment.paid)
    .sort((first, second) =>
      getPaymentReferenceDate(first).localeCompare(
        getPaymentReferenceDate(second)
      )
    );

  const unpaidBalance = unpaidPayments.reduce(
    (total, payment) => total + payment.amountCharged,
    0
  );

  const hoursWorked = filteredPayments.reduce(
    (total, payment) => total + payment.actualHours,
    0
  );

  const averageHourly =
    hoursWorked > 0 ? netEarnings / hoursWorked : 0;

  /*
   * Cash received is based on the date the client actually paid,
   * not the cleaning date.
   */
  const cashReceived = payments
    .filter(
      (payment) =>
        payment.paid &&
        payment.paidDate &&
        matchesPeriod(payment.paidDate) &&
        matchesClient(payment.clientId)
    )
    .reduce(
      (total, payment) => total + payment.amountCharged,
      0
    );


  const {
    remainingScheduledCleanings,
    remainingScheduledNet,
    hasIncompleteEstimates,
  } = calculateFinanceProjection({
    clients,
    cleanings,
    payments,
    helpers,
    today,
    matchesPeriod,
    matchesClient,
  });

  const expectedNet =
    netEarnings + remainingScheduledNet;

  if (hasIncompleteEstimates) {
    console.warn(
      "Some scheduled cleaning estimates are incomplete."
    );
  }
  /*
   * Actual financial performance grouped by client.
   */
  const clientSummaryMap = new Map<
    string,
    {
      clientId: string;
      clientName: string;
      gross: number;
      helperPayout: number;
      net: number;
      hours: number;
    }
  >();

  filteredPayments.forEach((payment) => {
    const current =
      clientSummaryMap.get(payment.clientId) ?? {
        clientId: payment.clientId,
        clientName:
          payment.clientName || "Unknown client",
        gross: 0,
        helperPayout: 0,
        net: 0,
        hours: 0,
      };

    current.gross += payment.amountCharged;
    current.helperPayout += payment.helperPayout;
    current.net += calculateNetEarnings(
      payment.amountCharged,
      payment.helperPayout
    );
    current.hours += payment.actualHours;

    clientSummaryMap.set(payment.clientId, current);
  });

  const clientSummaries = Array.from(
    clientSummaryMap.values()
  ).sort((first, second) => second.net - first.net);

  const sortedClients = [...clients]
    .filter((client) => client.firestoreId)
    .sort((first, second) =>
      first.name.localeCompare(second.name)
    );

  return (
    <div className="mx-auto w-full max-w-5xl space-y-8">
      {/* Header */}
      <div>
        <p className="text-sm font-semibold uppercase tracking-wide text-[var(--blue-dark)]">
          Business finances
        </p>

        <h1 className="mt-1 text-3xl font-bold text-[var(--charcoal)]">
          Finances
        </h1>

        <p className="mt-1 text-[var(--muted)]">
          Track your income, hours, and business performance.
        </p>
      </div>
      <BillingReviewAlerts />
      {/* Filters */}
      <section className="rounded-2xl border border-[var(--border-soft)] bg-white p-4 shadow-sm">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="finance-period"
              className="mb-2 block text-sm font-semibold text-[var(--charcoal)]"
            >
              Period
            </label>

            <select
              id="finance-period"
              value={period}
              onChange={(event) => setPeriod(event.target.value as Period)}
              className="w-full rounded-xl border border-[var(--border-soft)] bg-white px-4 py-3 text-[var(--charcoal)]"
            >
              <option value="this-month">This Month</option>

              <option value="last-month">Last Month</option>

              <option value="this-year">This Year</option>

              <option value="last-year">Last Year</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="finance-client"
              className="mb-2 block text-sm font-semibold text-[var(--charcoal)]"
            >
              Client
            </label>

            <select
              id="finance-client"
              value={clientFilter}
              onChange={(event) => setClientFilter(event.target.value)}
              className="w-full rounded-xl border border-[var(--border-soft)] bg-white px-4 py-3 text-[var(--charcoal)]"
            >
              <option value="all">All Clients</option>

              {sortedClients.map((client) => (
                <option key={client.firestoreId} value={client.firestoreId}>
                  {client.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Take-home comes first: paid invoices only, after helper costs. */}
      <section aria-labelledby="pocketed-heading">
        <div className="grid gap-3 lg:grid-cols-3">
          <div className="rounded-2xl bg-[var(--blue-dark)] p-6 text-white shadow-md sm:p-8 lg:col-span-2">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="pocketed-heading"
                  className="text-base font-bold uppercase tracking-wide"
                >
                  What I Pocketed
                </h2>
                <p className="mt-1 text-sm text-white/80">
                  Net on paid invoices
                </p>
              </div>
              <Wallet size={24} aria-hidden="true" />
            </div>

            <p className="mt-6 text-4xl font-extrabold tracking-tight tabular-nums sm:text-5xl">
              {formatCurrency(netOnPaidInvoices)}
            </p>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/80">
              Based on invoices marked paid, after recorded helper costs.
              Actual bank deposits and family transfers may differ.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
            <MetricCard
              label="Still Unpaid"
              value={formatCurrency(unpaidBalance)}
              note="Invoices not marked paid"
              icon={AlertCircle}
            />
            <MetricCard
              label="Paid by Clients"
              value={formatCurrency(cashReceived)}
              note="By paid date, before helper costs"
              icon={ReceiptText}
            />
          </div>
        </div>
      </section>

      {/* Supporting billing totals. Keep them visible but secondary. */}
      <section>
        <div className="mb-4">
          <h2 className="text-xl font-bold text-[var(--charcoal)]">
            Financial Details
          </h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Invoices for the selected period, including unpaid amounts.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <MetricCard
            label="Net Billed"
            value={formatCurrency(netEarnings)}
            note="Includes unpaid invoices; after helper costs"
            icon={Wallet}
          />
          <MetricCard
            label="Gross Billed"
            value={formatCurrency(grossRevenue)}
            note="Total charged to clients"
            icon={DollarSign}
          />
          <MetricCard
            label="Helper Costs"
            value={formatCurrency(helperPayouts)}
            note="Recorded helper payouts"
            icon={Banknote}
          />
        </div>
      </section>

      {/* Work metrics remain available without competing with take-home. */}
      <section>
        <div className="mb-4">
          <h2 className="text-xl font-bold text-[var(--charcoal)]">
            Performance
          </h2>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <MetricCard
            label="Hours Worked"
            value={formatHours(hoursWorked)}
            note="Actual hours"
            icon={Clock}
          />
          <MetricCard
            label="Average Billed / Hour"
            value={`${formatCurrency(averageHourly)}/hr`}
            note="Includes unpaid invoices"
            icon={TrendingUp}
          />
        </div>
      </section>

      {/* Outlook */}
      <section>
        <div className="mb-4">
          <h2 className="text-xl font-bold text-[var(--charcoal)]">
            Selected Period Outlook
          </h2>

          <p className="mt-1 text-sm text-[var(--muted)]">
            Net billed plus future scheduled estimates. Not money received.
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-5 shadow-sm">
          <div className="grid gap-5 sm:grid-cols-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
                Net Billed So Far
              </p>

              <p className="mt-2 text-2xl font-bold text-[var(--charcoal)]">
                {formatCurrency(netEarnings)}
              </p>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
                Remaining Scheduled
              </p>

              <p className="mt-2 text-2xl font-bold text-[var(--charcoal)]">
                {formatCurrency(remainingScheduledNet)}
              </p>

              <p className="mt-1 text-xs text-[var(--muted)]">Estimated net</p>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--blue-dark)]">
                Expected Net Billed
              </p>

              <p className="mt-2 text-2xl font-bold text-[var(--blue-dark)]">
                {formatCurrency(expectedNet)}
              </p>
            </div>
          </div>

          {remainingScheduledCleanings.length > 0 && (
            <p className="mt-4 border-t border-[var(--border-soft)] pt-4 text-xs text-[var(--muted)]">
              Future helper payouts use configured percentages, with 50% as the default.
            </p>
          )}
        </div>
      </section>

      <HelperPaySettings />

      {/* By Client */}
      <section>
        <div className="mb-4">
          <h2 className="text-xl font-bold text-[var(--charcoal)]">
            By Client
          </h2>

          <p className="mt-1 text-sm text-[var(--muted)]">
            See which clients are giving you the best return for your time.
          </p>
        </div>

        {clientSummaries.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border-soft)] bg-white p-8 text-center">
            <p className="font-semibold text-[var(--charcoal)]">
              No payment records for this period.
            </p>
          </div>
        ) : (
          <div className="grid gap-3 lg:grid-cols-2">
            {clientSummaries.map((summary) => {
              const hourlyRate =
                summary.hours > 0 ? summary.net / summary.hours : 0;

              return (
                <div
                  key={summary.clientId}
                  className="rounded-2xl border border-[var(--border-soft)] bg-white p-5 shadow-sm"
                >
                  <h3 className="font-bold text-[var(--charcoal)]">
                    {summary.clientName}
                  </h3>

                  <div className="mt-4 grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-[var(--muted)]">Gross</p>

                      <p className="mt-1 font-semibold text-[var(--charcoal)]">
                        {formatCurrency(summary.gross)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-[var(--muted)]">Net Billed</p>

                      <p className="mt-1 font-semibold text-[var(--charcoal)]">
                        {formatCurrency(summary.net)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-[var(--muted)]">Hours</p>

                      <p className="mt-1 font-semibold text-[var(--charcoal)]">
                        {formatHours(summary.hours)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-[var(--muted)]">Average</p>

                      <p className="mt-1 font-semibold text-[var(--charcoal)]">
                        {formatCurrency(hourlyRate)}/hr
                      </p>
                    </div>
                  </div>

                  {summary.helperPayout > 0 && (
                    <p className="mt-4 border-t border-[var(--border-soft)] pt-3 text-xs text-[var(--muted)]">
                      Helper payouts: {formatCurrency(summary.helperPayout)}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Outstanding payments */}
      <section>
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-[var(--charcoal)]">
              Outstanding Payments
            </h2>

            <p className="mt-1 text-sm text-[var(--muted)]">
              Clients who still owe you money.
            </p>
          </div>

          <Link
            to="/payments"
            className="shrink-0 text-sm font-semibold text-[var(--blue-dark)] hover:underline"
          >
            View Payments
          </Link>
        </div>

        {unpaidPayments.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border-soft)] bg-white p-8 text-center">
            <p className="font-semibold text-[var(--charcoal)]">
              No unpaid payments for this period.
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-[var(--border-soft)] bg-white shadow-sm">
            {unpaidPayments.map((payment, index) => (
              <div
                key={
                  payment.firestoreId ??
                  `${payment.clientId}-${getPaymentReferenceDate(payment)}-${index}`
                }
                className={`flex items-center justify-between gap-4 p-4 ${
                  index !== unpaidPayments.length - 1
                    ? "border-b border-[var(--border-soft)]"
                    : ""
                }`}
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-[var(--charcoal)]">
                    {payment.clientName}
                  </p>

                  <p className="mt-1 text-sm text-[var(--muted)]">
                    {getPaymentDateLabel(payment)}
                  </p>
                </div>

                <p className="shrink-0 font-bold text-[var(--charcoal)]">
                  {formatCurrency(payment.amountCharged)}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default Finances;
