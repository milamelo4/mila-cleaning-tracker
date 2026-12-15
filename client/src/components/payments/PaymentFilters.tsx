type PaymentFiltersProps = {
  selectedYear: string;
  selectedMonth: string;
  clientSearch: string;
  availableYears: readonly string[];
  onYearChange: (year: string) => void;
  onMonthChange: (month: string) => void;
  onClientSearchChange: (search: string) => void;
};

const months = [
    {
      value: "01",
      label: "January",
    },
    {
      value: "02",
      label: "February",
    },
    {
      value: "03",
      label: "March",
    },
    {
      value: "04",
      label: "April",
    },
    {
      value: "05",
      label: "May",
    },
    {
      value: "06",
      label: "June",
    },
    {
      value: "07",
      label: "July",
    },
    {
      value: "08",
      label: "August",
    },
    {
      value: "09",
      label: "September",
    },
    {
      value: "10",
      label: "October",
    },
    {
      value: "11",
      label: "November",
    },
    {
      value: "12",
      label: "December",
    },
  ];

export default function PaymentFilters({
  selectedYear,
  selectedMonth,
  clientSearch,
  availableYears,
  onYearChange,
  onMonthChange,
  onClientSearchChange,
}: PaymentFiltersProps) {
  return (
      <section>
        <div className="mb-4">
          <h2 className="text-xl font-bold text-[var(--charcoal)]">
            Payment History
          </h2>

          <p className="mt-1 text-sm text-[var(--muted)]">
            Choose a month to review its payments and summary.
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="paymentYear"
                className="mb-2 block text-sm font-medium text-[var(--charcoal)]"
              >
                Year
              </label>

              <select
                id="paymentYear"
                value={selectedYear}
                onChange={(event) => onYearChange(event.target.value)}
                className="w-full rounded-xl border border-[var(--border-soft)] bg-white px-4 py-3"
              >
                {availableYears.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="paymentMonth"
                className="mb-2 block text-sm font-medium text-[var(--charcoal)]"
              >
                Month
              </label>

              <select
                id="paymentMonth"
                value={selectedMonth}
                onChange={(event) => onMonthChange(event.target.value)}
                className="w-full rounded-xl border border-[var(--border-soft)] bg-white px-4 py-3"
              >
                {months.map((month) => (
                  <option key={month.value} value={month.value}>
                    {month.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="paymentClientSearch"
                className="mb-2 block text-sm font-medium text-[var(--charcoal)]"
              >
                Search client
              </label>

              <input
                id="paymentClientSearch"
                type="search"
                value={clientSearch}
                placeholder="Enter client name"
                onChange={(event) => onClientSearchChange(event.target.value)}
                className="w-full rounded-xl border border-[var(--border-soft)] bg-white px-4 py-3"
              />
            </div>
          </div>
        </div>
      </section>
  );
}
