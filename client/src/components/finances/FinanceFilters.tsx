import type { Client } from "../../types/client";
import type { FinancePeriod } from "../../utils/financePeriod";

type FinanceFiltersProps = {
  period: FinancePeriod;
  selectedMonth: number;
  selectedYear: number;
  clientFilter: string;
  availableYears: readonly number[];
  sortedClients: readonly Client[];
  onPeriodChange: (period: FinancePeriod) => void;
  onMonthChange: (month: number) => void;
  onYearChange: (year: number) => void;
  onClientChange: (clientId: string) => void;
};

/** Period and client controls; all filtering calculations stay in Finances. */
export default function FinanceFilters({
  period,
  selectedMonth,
  selectedYear,
  clientFilter,
  availableYears,
  sortedClients,
  onPeriodChange,
  onMonthChange,
  onYearChange,
  onClientChange,
}: FinanceFiltersProps) {
  return (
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
                onPeriodChange(event.target.value as FinancePeriod)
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
                    onChange={(event) => onMonthChange(Number(event.target.value))}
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
                    onChange={(event) => onYearChange(Number(event.target.value))}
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
              onChange={(event) => onClientChange(event.target.value)}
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
  );
}
