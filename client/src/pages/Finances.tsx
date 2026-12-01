import { useContext, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  Banknote,
  Clock,
  DollarSign,
  ReceiptText,
  TrendingUp,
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
import { calculateWorkedEarnings } from "../utils/workedEarnings";
import { getAnnualGrossEstimate } from "../utils/monthlyRevenueEstimate";
import { reconcilePaidWork } from "../utils/paidWorkReconciliation";
import {
  matchesFinancePeriod,
  type FinancePeriod,
} from "../utils/financePeriod";

import HelperPaySettings from "../components/HelperPaySettings";
import BillingReviewAlerts from "../components/BillingReviewAlerts";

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

  const [period, setPeriod] = useState<FinancePeriod>("this-month");
  const [clientFilter, setClientFilter] = useState("all");
  const [selectedMonth, setSelectedMonth] = useState(
    () => new Date().getMonth() + 1,
  );
  const [selectedYear, setSelectedYear] = useState(
    () => new Date().getFullYear(),
  );

  const now = new Date();
  const today = getLocalDateKey(now);

  const currentYear = now.getFullYear();

  // Include every year with a cleaning or payment, plus the current and
  // previous year. This allows older months without assuming fixed dates.
  const recordedDates = [
    ...cleanings.map((cleaning) => cleaning.date),
    ...payments.flatMap((payment) => [
      payment.cleaningDate,
      payment.paidDate,
      payment.periodEnd ?? "",
    ]),
  ];
  const availableYears = [
    ...new Set([
      currentYear,
      currentYear - 1,
      ...recordedDates
        .filter((date) => /^\d{4}-\d{2}-\d{2}$/.test(date))
        .map((date) => Number(date.slice(0, 4)))
        .filter((year) => year >= 2000 && year <= currentYear + 1),
    ]),
  ].sort((first, second) => second - first);

  const matchesPeriod = (date: string) =>
    matchesFinancePeriod(date, period, now, selectedYear, selectedMonth);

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
   * Paid income uses the actual paid date, not the billing-period end.
   * An unpaid invoice never contributes to the main income figure.
   */
  const paidPaymentsInPeriod = payments.filter(
    (payment) =>
      payment.paid &&
      Boolean(payment.paidDate) &&
      matchesPeriod(payment.paidDate) &&
      matchesClient(payment.clientId)
  );

  const netPaidIncome = calculateNetOnPaidInvoices(paidPaymentsInPeriod);

  const cashReceived = paidPaymentsInPeriod.reduce(
    (total, payment) => total + payment.amountCharged,
    0
  );

  const workedReport = calculateWorkedEarnings({
    clients,
    cleanings,
    payments,
    helpers,
    matchesPeriod,
    matchesClient,
    today,
  });

  const reconciliation = reconcilePaidWork({
    payments,
    cleanings,
    clients,
    workedEntries: workedReport.entries,
    period,
    today: now,
    selectedYear,
    selectedMonth,
    matchesClient,
  });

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

  // A forward-looking annualized estimate, not historical paid income.
  // Uses current client rates and the same 26-cycle biweekly average already
  // used on the Clients page. Never substitutes for recorded payments.
  const annualClientEstimates = clients
    .filter((client) =>
      client.active &&
      Boolean(client.firestoreId) &&
      matchesClient(client.firestoreId ?? "")
    )
    .map((client) => ({
      client,
      estimate: getAnnualGrossEstimate(client),
    }));
  const recurringAnnualClients = annualClientEstimates
    .filter(({ estimate }) => estimate > 0)
    .sort((a, b) => b.estimate - a.estimate);
  const annualEstimate = recurringAnnualClients.reduce(
    (sumCents, { estimate }) => sumCents + Math.round(estimate * 100),
    0,
  ) / 100;
  const unestimatedActiveClients = annualClientEstimates.length -
    recurringAnnualClients.length;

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
              onChange={(event) =>
                setPeriod(event.target.value as FinancePeriod)
              }
              className="w-full rounded-xl border border-[var(--border-soft)] bg-white px-4 py-3 text-[var(--charcoal)]"
            >
              <option value="this-month">This Month</option>

              <option value="last-month">Last Month</option>

              <option value="this-year">This Year</option>

              <option value="last-year">Last Year</option>
              <option value="custom-month">Choose Month & Year</option>
            </select>

            {period === "custom-month" && (
              <div className="mt-3 grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="finance-month"
                    className="mb-1 block text-sm font-medium text-[var(--charcoal)]"
                  >
                    Month
                  </label>
                  <select
                    id="finance-month"
                    value={selectedMonth}
                    onChange={(event) => setSelectedMonth(Number(event.target.value))}
                    className="w-full rounded-xl border border-[var(--border-soft)] bg-white px-3 py-3 text-[var(--charcoal)]"
                  >
                    {Array.from({ length: 12 }, (_, index) => (
                      <option key={index + 1} value={index + 1}>
                        {new Intl.DateTimeFormat("en-US", { month: "long" })
                          .format(new Date(2020, index, 1))}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="finance-year"
                    className="mb-1 block text-sm font-medium text-[var(--charcoal)]"
                  >
                    Year
                  </label>
                  <select
                    id="finance-year"
                    value={selectedYear}
                    onChange={(event) => setSelectedYear(Number(event.target.value))}
                    className="w-full rounded-xl border border-[var(--border-soft)] bg-white px-3 py-3 text-[var(--charcoal)]"
                  >
                    {availableYears.map((year) => (
                      <option key={year} value={year}>{year}</option>
                    ))}
                  </select>
                </div>
              </div>
            )}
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

      {/* Primary metric: recorded payments received in the selected month. */}
      <section aria-labelledby="net-earned-heading" className="space-y-2">
        <div className="rounded-2xl bg-[var(--blue-dark)] px-5 py-4 text-white shadow-sm sm:px-6 sm:py-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 id="net-earned-heading" className="text-base font-semibold">
                Money Received (Recorded)
              </h2>
              <p className="mt-1 text-xs text-white/80">
                Payments you marked paid, minus helper costs
              </p>
            </div>
            <p className="text-3xl font-extrabold tracking-tight tabular-nums sm:text-4xl">
              {formatCurrency(netPaidIncome)}
            </p>
          </div>
        </div>
        <p className="px-1 text-xs text-[var(--muted)]">
          Uses the dates you saved as paid. Not checked against your bank deposits.
        </p>
      </section>

      {/* Work-date reporting is separate from billing and money received. */}
      <section aria-labelledby="worked-earnings-heading">
        <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-4 shadow-sm sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="worked-earnings-heading" className="text-lg font-bold text-[var(--charcoal)]">
                Work Done (Estimated Value)
              </h2>
              <p className="mt-1 text-sm text-[var(--muted)]">
                {workedReport.completedCount} completed cleanings in this period
              </p>
            </div>
            <p className="text-2xl font-bold tabular-nums text-[var(--blue-dark)]">
              {formatCurrency(workedReport.totalNet)}
            </p>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-[var(--muted)]">
            An estimate based on the cleanings you completed, minus helper costs.
            For clients who pay every two weeks, it uses the saved price per visit.
            This is not money received or a confirmed amount owed. Past rate changes may affect it.
          </p>
          {workedReport.unconfirmedCount > 0 && (
            <p role="status" className="mt-3 text-sm font-medium text-amber-800">
              {workedReport.unconfirmedCount} past cleaning(s) are still
              marked Scheduled and are not included. Mark them Completed
              after verifying the work.
            </p>
          )}
          {workedReport.incompleteCount > 0 && (
            <p role="status" className="mt-3 text-sm font-medium text-amber-800">
              {workedReport.incompleteCount} cleaning(s) need review because
              some prices or helper rates are missing. The total is incomplete.
            </p>
          )}
          {workedReport.completedCount > 0 && (
            <details className="mt-4 border-t border-[var(--border-soft)] pt-3">
              <summary className="cursor-pointer text-sm font-semibold text-[var(--blue-dark)]">
                View cleanings and amounts
              </summary>
              <p className="mt-3 text-xs leading-relaxed text-[var(--muted)]">
                Estimated = calculated using the configured cleaning price and
                helper rates. Recorded invoice = calculated using an existing
                invoice, whether paid or unpaid.
              </p>
              <div className="mt-3 divide-y divide-[var(--border-soft)]">
                {workedReport.entries.map((entry) => (
                  <div key={entry.id} className="flex items-start justify-between gap-4 py-3">
                    <div className="min-w-0">
                      <p className="font-medium text-[var(--charcoal)]">
                        {entry.clientName}
                      </p>
                      <p className="mt-0.5 text-xs text-[var(--muted)]">
                        {formatDate(entry.date)}
                        {entry.source === "invoice" ? " · Recorded invoice" : " · Estimated"}
                      </p>
                      {entry.issue && (
                        <p className="mt-1 text-xs text-amber-800">
                          {entry.issue}
                        </p>
                      )}
                    </div>
                    <p className="shrink-0 font-semibold tabular-nums text-[var(--charcoal)]">
                      {entry.net === null ? "Needs review" : formatCurrency(entry.net)}
                    </p>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 border-t border-[var(--border-soft)] pt-3 text-xs text-[var(--muted)]">
                <span>Work value: {formatCurrency(workedReport.totalGross)}</span>
                <span>Helper costs: {formatCurrency(workedReport.totalHelperCost)}</span>
              </div>
            </details>
          )}
        </div>
      </section>

      {/* Explain differences in timing without changing financial records. */}
      <section aria-labelledby="paid-work-reconciliation-heading">
        <details className="rounded-2xl border border-[var(--border-soft)] bg-white p-4 shadow-sm sm:p-5">
          <summary id="paid-work-reconciliation-heading" className="cursor-pointer text-sm font-semibold text-[var(--blue-dark)]">
            Why the two amounts differ (optional details)
          </summary>
          <p className="mt-4 font-bold tabular-nums text-[var(--blue-dark)]">
              {formatCurrency(reconciliation.difference)}
              <span className="ml-1 text-xs font-normal text-[var(--muted)]">difference</span>
            </p>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Money Received uses payment dates. Work Done uses cleaning dates.
            A client may pay you in a different month than the one you worked.
            These amounts do not need to match.
          </p>
          <div className="mt-4 space-y-4 rounded-xl bg-[var(--cream)] p-4 text-sm">
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-3">
                <span className="font-medium">Paid in this period for earlier work</span>
                <span className="shrink-0 font-semibold tabular-nums">
                  +{formatCurrency(reconciliation.earlierPaid)}
                </span>
              </div>
              {reconciliation.earlierPaidByClient.length > 0 && (
                <div className="ml-2 space-y-1 border-l border-[var(--border-soft)] pl-3">
                  {reconciliation.earlierPaidByClient.map((client) => (
                    <div
                      key={client.clientId}
                      className="flex items-start justify-between gap-3 text-[var(--charcoal)]"
                    >
                      <span className="min-w-0">{client.clientName}</span>
                      <span className="shrink-0 tabular-nums">
                        +{formatCurrency(client.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-3">
                <span className="font-medium">Work in this period not paid in this period</span>
                <span className="shrink-0 font-semibold tabular-nums">
                  -{formatCurrency(reconciliation.notPaidWork)}
                </span>
              </div>
              {reconciliation.notPaidWorkByClient.length > 0 && (
                <div className="ml-2 space-y-1 border-l border-[var(--border-soft)] pl-3">
                  {reconciliation.notPaidWorkByClient.map((client) => (
                    <div
                      key={client.clientId}
                      className="flex items-start justify-between gap-3 text-[var(--charcoal)]"
                    >
                      <span className="min-w-0">{client.clientName}</span>
                      <span className="shrink-0 tabular-nums">
                        -{formatCurrency(client.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            {(reconciliation.remaining !== 0 ||
              reconciliation.unknownPaid !== 0 ||
              reconciliation.mixedPaid !== 0 ||
              reconciliation.laterPaid !== 0 ||
              reconciliation.withoutInvoiceCount > 0 ||
              reconciliation.ambiguousWorkCount > 0) && (
              <div className="flex items-start justify-between gap-3 border-t border-[var(--border-soft)] pt-3">
                <span>Other differences / records needing review</span>
                <span className="shrink-0 font-semibold tabular-nums">
                  {formatCurrency(reconciliation.remaining)}
                </span>
              </div>
            )}
          </div>
          <p className="mt-3 text-xs leading-relaxed text-[var(--muted)]">
            The amounts above explain timing using linked cleaning records where possible.
            Work values can be estimates, and changes to pricing or missing invoice
            links can leave differences. This is not a bank reconciliation.
          </p>
          {(reconciliation.unknownPaid > 0 ||
            reconciliation.mixedPaid > 0 ||
            reconciliation.laterPaid > 0 ||
            reconciliation.withoutInvoiceCount > 0 ||
            reconciliation.ambiguousWorkCount > 0) && (
            <p className="mt-2 text-sm text-amber-800" role="status">
              Some amounts cannot be fully matched to cleaning dates.
              Open the payment breakdown below to see which records need review.
            </p>
          )}
          <details className="mt-4 border-t border-[var(--border-soft)] pt-3">
            <summary className="cursor-pointer text-sm font-semibold text-[var(--blue-dark)]">
              See payments and the work they cover
            </summary>
            {reconciliation.rows.length === 0 ? (
              <p className="mt-3 text-sm text-[var(--muted)]">
                No payments marked paid in this period.
              </p>
            ) : (
              <div className="mt-3 divide-y divide-[var(--border-soft)]">
                {reconciliation.rows.map((row) => (
                  <div key={row.id} className="flex items-start justify-between gap-4 py-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-[var(--charcoal)]">
                        {row.clientName}
                      </p>
                      <p className="mt-0.5 text-xs text-[var(--muted)]">
                        Paid {formatDate(row.paidDate)} · {
                          row.timing === "earlier"
                            ? "Earlier work"
                            : row.timing === "current"
                              ? "Work in selected period"
                              : row.timing === "mixed"
                                ? "Work spans periods"
                                : row.timing === "later"
                                  ? "Later work"
                                  : "Work dates need review"
                        }
                      </p>
                      <p className="mt-1 text-xs text-[var(--muted)]">
                        {row.workDates.length > 0
                          ? "Cleanings: " + row.workDates.map(formatDate).join(", ")
                          : row.periodStart && row.periodEnd
                            ? "Billing period: " + formatDate(row.periodStart) +
                              " – " + formatDate(row.periodEnd)
                            : "No verified cleaning dates"}
                      </p>
                      {row.mixedAllocation && (
                        <p className="mt-1 text-xs text-[var(--muted)]">
                          Allocated by cleaning rate: {formatCurrency(row.mixedAllocation.earlier)}
                          {" earlier + "}{formatCurrency(row.mixedAllocation.current)}
                          {" in period"}
                          {row.mixedAllocation.later > 0 &&
                            ` + ${formatCurrency(row.mixedAllocation.later)} later`}
                          {". Estimates based on configured reference prices."}
                        </p>
                      )}
                      {row.source === "billing-period" && (
                        <p className="mt-1 text-xs text-amber-800">
                          Based on invoice period only; cleaning dates not linked
                        </p>
                      )}
                    </div>
                    <p className="shrink-0 font-semibold tabular-nums text-[var(--charcoal)]">
                      {formatCurrency(row.net)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </details>
        </details>
      </section>

      {/* Essential numbers, without competing duplicate income totals. */}
      <section aria-labelledby="finance-glance-heading">
        <h2 id="finance-glance-heading" className="mb-4 text-xl font-bold text-[var(--charcoal)]">
          At a Glance
        </h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <MetricCard
            label="Gross Billed"
            value={formatCurrency(grossRevenue)}
            note="Before helper costs"
            icon={DollarSign}
          />
          <MetricCard
            label="Helper Costs"
            value={formatCurrency(helperPayouts)}
            note="Recorded payouts"
            icon={Banknote}
          />
          <MetricCard
            label="Still Unpaid"
            value={formatCurrency(unpaidBalance)}
            note="Invoices not marked paid"
            icon={AlertCircle}
          />
          <MetricCard
            label="Hours Worked"
            value={formatHours(hoursWorked)}
            note="Recorded work hours"
            icon={Clock}
          />
        </div>
      </section>

      {/* Less-used performance metrics are still accessible on demand. */}
      <details className="rounded-2xl border border-[var(--border-soft)] bg-white p-4 shadow-sm">
        <summary className="cursor-pointer text-sm font-semibold text-[var(--blue-dark)]">
          More financial details
        </summary>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <MetricCard
            label="Net Billed"
            value={formatCurrency(netEarnings)}
            note="Includes unpaid invoices in the billing period"
            icon={DollarSign}
          />
          <MetricCard
            label="Payments Marked Paid"
            value={formatCurrency(cashReceived)}
            note="By paid date; before helper costs"
            icon={ReceiptText}
          />
          <MetricCard
            label="Average Earned / Hour"
            value={`${formatCurrency(averageHourly)}/hr`}
            note="Net billed divided by recorded work hours"
            icon={TrendingUp}
          />
        </div>
      </details>

      {/* Annualized income is a projection, never historical paid income. */}
      <details className="rounded-2xl border border-[var(--border-soft)] bg-white p-4 shadow-sm">
        <summary className="cursor-pointer text-sm font-semibold text-[var(--blue-dark)]">
          Annual Revenue Estimate (26 Biweekly Payments)
        </summary>
        <div className="mt-4 space-y-3">
          <p className="text-2xl font-bold tabular-nums text-[var(--charcoal)]">
            {formatCurrency(annualEstimate)}
            <span className="ml-2 text-sm font-normal text-[var(--muted)]">
              estimated per year
            </span>
          </p>
          <p className="text-sm leading-relaxed text-[var(--muted)]">
            Based on today's rates for active clients, not payments received.
            Every-14-day clients use 26 payments in a typical year, not
            two payments every month (24). This section does not change
            when you select a different month or year above.
          </p>
          <p className="text-xs leading-relaxed text-[var(--muted)]">
            Before helper costs and taxes. If a client's saved rate already
            represents your share, it is used as saved and not reduced again.
          </p>
          {recurringAnnualClients.length > 0 && (
            <div className="divide-y divide-[var(--border-soft)]">
              {recurringAnnualClients.map(({ client, estimate }) => (
                <div
                  key={client.firestoreId}
                  className="flex items-start justify-between gap-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-[var(--charcoal)]">
                      {client.name}
                    </p>
                    <p className="mt-1 text-xs text-[var(--muted)]">
                      {client.billingType === "Biweekly"
                        ? `${formatCurrency(client.biweeklyRate)} × 26 payments`
                        : client.billingType === "Fixed Monthly"
                          ? `${formatCurrency(client.monthlyRate)} × 12 months`
                          : `Per cleaning · ${client.frequency}`}
                    </p>
                  </div>
                  <span className="shrink-0 font-semibold tabular-nums text-[var(--charcoal)]">
                    {formatCurrency(estimate)}
                  </span>
                </div>
              ))}
            </div>
          )}
          {unestimatedActiveClients > 0 && (
            <p className="text-xs text-amber-800">
              {unestimatedActiveClients} active client(s) excluded because
              their schedule is As Needed or a recurring rate is missing.
            </p>
          )}
          <p className="text-xs text-[var(--muted)]">
            This is a recurring-rate estimate for a typical 12-month span.
            Actual calendar-year payment counts, cancellations, extra work
            and costs can change the result.
          </p>
        </div>
      </details>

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
