import { useContext, useState } from "react";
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
import WorkedValueSection from "../components/finances/WorkedValueSection";
import PaidWorkReconciliationSection from "../components/finances/PaidWorkReconciliationSection";
import {
  formatCurrency,
  formatHours,
  formatDate,
  getPaymentReferenceDate,
} from "../utils/financeDisplay";
import AnnualRevenueEstimateSection from "../components/finances/AnnualRevenueEstimateSection";
import ClientFinanceSummarySection from "../components/finances/ClientFinanceSummarySection";
import OutstandingPaymentsSection from "../components/finances/OutstandingPaymentsSection";

type MetricCardProps = {
  label: string;
  value: string;
  note?: string;
  icon: LucideIcon;
  className?: string;
};

const getLocalDateKey = (date: Date) =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");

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

      {/* Estimated work value, by cleaning date. */}
      <WorkedValueSection workedReport={workedReport} />

      {/* Reconciliation details are optional and collapsed by default. */}
      <PaidWorkReconciliationSection reconciliation={reconciliation} />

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

      {/* Annualized income estimate. */}
      <AnnualRevenueEstimateSection
        annualEstimate={annualEstimate}
        recurringAnnualClients={recurringAnnualClients}
        unestimatedActiveClients={unestimatedActiveClients}
      />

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

      {/* Billing-based client summaries. */}
      <ClientFinanceSummarySection clientSummaries={clientSummaries} />

      {/* Unpaid invoices for the selected billing period. */}
      <OutstandingPaymentsSection unpaidPayments={unpaidPayments} />
    </div>
  );
}

export default Finances;
