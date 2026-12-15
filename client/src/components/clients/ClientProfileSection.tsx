import { MapPin, Phone, UserRound } from "lucide-react";
import type { Client } from "../../types/client";

function formatPhoneNumber(phone: string) {
  const cleaned = phone.replace(/\D/g, "");

  if (cleaned.length === 10) {
    return `(${cleaned.slice(0, 3)}) ${cleaned.slice(
      3,
      6
    )}-${cleaned.slice(6)}`;
  }

  return phone;
}

/** Client identity and direct contact links. */
export default function ClientProfileSection({ client }: { client: Client }) {
  return (
      <section className="rounded-3xl border border-[var(--border-soft)] bg-[var(--card)] p-5 shadow-sm">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[var(--blue-dark)] text-white">
              <UserRound size={26} />
            </div>

            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-[var(--blue-dark)]">
                Client Profile
              </p>

              <h1 className="mt-1 text-2xl font-bold text-[var(--charcoal)]">
                {client.name}
              </h1>

              <p className="mt-1 text-[var(--muted)]">
                {client.frequency} cleaning
                client
              </p>
            </div>
          </div>

          <span
            className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
              client.active
                ? "bg-[var(--olive-soft)] text-[var(--olive-deep)]"
                : "bg-[var(--soft)] text-[var(--muted-dark)]"
            }`}
          >
            {client.active
              ? "Active"
              : "Inactive"}
          </span>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3">
          <a
            href={`tel:${client.phone.replace(
              /\D/g,
              ""
            )}`}
            className="rounded-2xl bg-[var(--cream)] p-4 transition hover:bg-[var(--olive-soft)]"
          >
            <Phone
              size={20}
              className="text-[var(--blue)]"
            />

            <p className="mt-3 text-xs font-medium uppercase tracking-wide text-[var(--charcoal)]">
              Call
            </p>

            <p className="mt-1 break-words font-semibold text-[var(--charcoal)]">
              {formatPhoneNumber(
                client.phone
              ) || "No phone"}
            </p>
          </a>

          <a
            href={`https://maps.apple.com/?q=${encodeURIComponent(
              client.address
            )}`}
            target="_blank"
            rel="noreferrer"
            className="rounded-2xl bg-[var(--cream)] p-4 transition hover:bg-[var(--olive-soft)]"
          >
            <MapPin
              size={20}
              className="text-[var(--blue)]"
            />

            <p className="mt-3 text-xs font-medium uppercase tracking-wide text-[var(--charcoal)]">
              Open Map
            </p>

            <p className="mt-1 font-semibold text-[var(--charcoal)]">
              Address
            </p>
          </a>
        </div>
      </section>
  );
}
