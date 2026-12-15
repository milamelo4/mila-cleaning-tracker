import { useContext, useState } from "react";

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
import { getPaymentReferenceDate } from "../utils/financeDisplay";
import AnnualRevenueEstimateSection from "../components/finances/AnnualRevenueEstimateSection";
import ClientFinanceSummarySection from "../components/finances/ClientFinanceSummarySection";
import OutstandingPaymentsSection from "../components/finances/OutstandingPaymentsSection";
import FinanceFilters from "../components/finances/FinanceFilters";
import MoneyReceivedSection from "../components/finances/MoneyReceivedSection";
import FinanceAtGlanceSection from "../components/finances/FinanceAtGlanceSection";
import FinanceOutlookSection from "../components/finances/FinanceOutlookSection";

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
      <FinanceFilters
        period={period}
        selectedMonth={selectedMonth}
        selectedYear={selectedYear}
        clientFilter={clientFilter}
        availableYears={availableYears}
        sortedClients={sortedClients}
        onPeriodChange={setPeriod}
        onMonthChange={setSelectedMonth}
        onYearChange={setSelectedYear}
        onClientChange={setClientFilter}
      />

      <MoneyReceivedSection netPaidIncome={netPaidIncome} />

      {/* Estimated work value, by cleaning date. */}
      <WorkedValueSection workedReport={workedReport} />

      {/* Reconciliation details are optional and collapsed by default. */}
      <PaidWorkReconciliationSection reconciliation={reconciliation} />

      <FinanceAtGlanceSection
        grossRevenue={grossRevenue}
        helperPayouts={helperPayouts}
        unpaidBalance={unpaidBalance}
        hoursWorked={hoursWorked}
        netEarnings={netEarnings}
        cashReceived={cashReceived}
        averageHourly={averageHourly}
      />

      {/* Annualized income estimate. */}
      <AnnualRevenueEstimateSection
        annualEstimate={annualEstimate}
        recurringAnnualClients={recurringAnnualClients}
        unestimatedActiveClients={unestimatedActiveClients}
      />

      <FinanceOutlookSection
        netEarnings={netEarnings}
        remainingScheduledNet={remainingScheduledNet}
        expectedNet={expectedNet}
        hasRemainingScheduledCleanings={remainingScheduledCleanings.length > 0}
      />

      <HelperPaySettings />

      {/* Billing-based client summaries. */}
      <ClientFinanceSummarySection clientSummaries={clientSummaries} />

      {/* Unpaid invoices for the selected billing period. */}
      <OutstandingPaymentsSection unpaidPayments={unpaidPayments} />
    </div>
  );
}

export default Finances;
