import { Banknote, ClipboardList, KeyRound, StickyNote } from "lucide-react";
import type { Client } from "../../types/client";

/** Display the existing access and notes sections without changing access rules. */
export default function ClientAccessNotesSections({ client }: { client: Client }) {
  const adminNotes = client.notes ?? "";
  const pricingNotes = client.pricingNotes ?? "";
  const cleaningInstructions = client.cleaningInstructions ?? "";

  return (
    <>
      <section className="rounded-3xl border border-[var(--border-soft)] bg-[var(--card)] p-5 shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-wide text-[var(--blue-dark)]">
          Access
        </p>

        <div className="mt-4 rounded-2xl bg-[var(--cream)] p-4">
          <div className="flex items-start gap-3">
            <KeyRound
              size={20}
              className="mt-0.5 text-[var(--blue)]"
            />

            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-[var(--charcoal)]">
                Gate / Garage Code
              </p>

              <p className="mt-1 font-semibold text-[var(--charcoal)]">
                {client.gateCode ||
                  "No code added"}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-3xl border border-[var(--border-soft)] bg-[var(--card)] p-5 shadow-sm">
        <div className="flex items-center gap-2">
          <StickyNote
            size={20}
            className="text-[var(--blue)]"
          />

          <p className="text-sm font-semibold uppercase tracking-wide text-[var(--blue-dark)]">
            Admin Notes
          </p>
        </div>

        <p className="mt-2 text-sm text-[var(--muted)]">
          Private — helpers cannot see these
          notes.
        </p>

        <div className="mt-4 rounded-2xl bg-[var(--cream)] p-4">
          <p className="whitespace-pre-line font-semibold text-[var(--charcoal)]">
            {adminNotes ||
              "No admin notes added"}
          </p>
        </div>
      </section>

      <section className="rounded-3xl border border-[var(--border-soft)] bg-[var(--card)] p-5 shadow-sm">
        <div className="flex items-center gap-2">
          <Banknote
            size={20}
            className="text-[var(--blue)]"
          />

          <p className="text-sm font-semibold uppercase tracking-wide text-[var(--blue-dark)]">
            Pricing Notes
          </p>
        </div>

        <p className="mt-2 text-sm text-[var(--muted)]">
          Private — use this for raises and
          pricing history.
        </p>

        <div className="mt-4 rounded-2xl bg-[var(--cream)] p-4">
          <p className="whitespace-pre-line font-semibold text-[var(--charcoal)]">
            {pricingNotes ||
              "No pricing notes added"}
          </p>
        </div>
      </section>

      <section className="rounded-3xl border border-[var(--border-soft)] bg-[var(--card)] p-5 shadow-sm">
        <div className="flex items-center gap-2">
          <ClipboardList
            size={20}
            className="text-[var(--blue)]"
          />

          <p className="text-sm font-semibold uppercase tracking-wide text-[var(--blue-dark)]">
            Cleaning Instructions
          </p>
        </div>

        <p className="mt-2 text-sm text-[var(--muted)]">
          Visible to helpers assigned to this
          client's cleanings.
        </p>

        <div className="mt-4 rounded-2xl bg-[var(--cream)] p-4">
          <p className="whitespace-pre-line font-semibold text-[var(--charcoal)]">
            {cleaningInstructions ||
              "No cleaning instructions added"}
          </p>
        </div>
      </section>
    </>
  );
}
