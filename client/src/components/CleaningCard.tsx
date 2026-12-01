import { useNavigate } from "react-router-dom";
import {
  CalendarDays,
  CheckCircle2,
  KeyRound,
  MapPin,
  MessageSquareText,
  Pencil,
  Phone,
  Timer,
  Trash2,
  UserRound,
} from "lucide-react";

import type { Cleaning } from "../types/cleaning";
import type { Client } from "../types/client";
import type { Member } from "../context/MemberContext";
import { addCleaningToCalendar } from "../utils/calendar";

type CleaningCardProps = {
  cleaning: Cleaning;
  client?: Client;
  helpers: readonly Member[];
  isAdmin: boolean;
  showHistoryBadge: boolean;
  formatDateHeading: (date: string) => string;
  onDelete: (firestoreId: string) => Promise<void>;
};

/** One appointment card; permissions and filtering stay in Cleanings. */
function CleaningCard({
  cleaning,
  client,
  helpers,
  isAdmin,
  showHistoryBadge,
  formatDateHeading,
  onDelete,
}: CleaningCardProps) {
  const navigate = useNavigate();

  const clientName = isAdmin
    ? client?.name || cleaning.clientName
    : cleaning.clientName;
  const clientAddress = isAdmin
    ? client?.address || cleaning.clientAddress
    : cleaning.clientAddress;
  const clientPhone = isAdmin
    ? client?.phone || cleaning.clientPhone
    : cleaning.clientPhone;
  const clientGateCode = isAdmin
    ? client?.gateCode || cleaning.clientGateCode
    : cleaning.clientGateCode;
  const clientNotes = isAdmin
    ? client?.cleaningInstructions || cleaning.clientNotes
    : cleaning.clientNotes;

  const assignedHelperEmails = cleaning.assignedHelpers
    .map((helperId) => helpers.find((helper) => helper.uid === helperId)?.email)
    .filter((email): email is string => Boolean(email));

  return (
                    <div
                      className={`rounded-2xl border p-5 shadow-sm ${
                        cleaning.status === "Completed"
                          ? "border-emerald-200 bg-emerald-50"
                          : "border-[var(--border-soft)] bg-white"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <p
                          className={`flex items-center gap-2 text-lg font-semibold ${
                            cleaning.status === "Completed"
                              ? "text-emerald-800"
                              : "text-[var(--charcoal)]"
                          }`}
                        >
                          {cleaning.status === "Completed" && (
                            <CheckCircle2 size={18} className="shrink-0" />
                          )}

                          {clientName || "Client unavailable"}
                        </p>

                        {showHistoryBadge && (
                          <span className="shrink-0 rounded-full bg-[var(--olive-soft)] px-3 py-1 text-xs font-semibold text-[var(--olive-deep)]">
                            Completed
                          </span>
                        )}
                      </div>

                      {clientAddress ? (
                        <a
                          href={`https://maps.apple.com/search?query=${encodeURIComponent(
                            clientAddress,
                          )}`}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-2 flex items-center gap-2 text-[var(--blue-dark)]"
                        >
                          <MapPin size={16} />
                          <span>{clientAddress}</span>
                        </a>
                      ) : (
                        <p className="mt-2 flex items-center gap-2 text-[var(--muted)]">
                          <MapPin size={16} />
                          <span>No address</span>
                        </p>
                      )}

                      <p className="mt-1 flex items-center gap-2 text-[var(--blue-dark)]">
                        <Phone size={16} />

                        {clientPhone ? (
                          <a href={`tel:${clientPhone}`}>{clientPhone}</a>
                        ) : (
                          <span>No phone number</span>
                        )}
                      </p>

                      {clientGateCode && (
                        <p className="mt-1 flex items-center gap-2 text-[var(--blue-dark)]">
                          <KeyRound size={18} />
                          <span>Gate/Garage: {clientGateCode}</span>
                        </p>
                      )}

                      {(clientNotes || cleaning.notes) && (
                        <div className="mt-2 flex items-start gap-2 text-[var(--blue-dark)]">
                          <MessageSquareText
                            size={18}
                            className="mt-0.5 shrink-0"
                          />

                          <div>
                            {clientNotes && (
                              <p>
                                <span className="font-medium">
                                  Cleaning Instructions:
                                </span>{" "}
                                {clientNotes}
                              </p>
                            )}

                            {cleaning.notes && (
                              <p>
                                <span className="font-medium">
                                  Appointment notes:
                                </span>{" "}
                                {cleaning.notes}
                              </p>
                            )}
                          </div>
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          addCleaningToCalendar({
                            clientName: clientName || "Cleaning",
                            date: cleaning.date,
                            startTime: cleaning.startTime,
                            estimatedHours: cleaning.estimatedHours,
                            address: clientAddress || "",
                            notes: [
                              clientNotes
                                ? `Cleaning Instructions: ${clientNotes}`
                                : "",
                              cleaning.notes
                                ? `Appointment notes: ${cleaning.notes}`
                                : "",
                            ]
                              .filter(Boolean)
                              .join("\n"),
                            eventId:
                              cleaning.firestoreId ??
                              `${cleaning.clientId}-${cleaning.date}-${cleaning.startTime}`,
                          })
                        }
                        className="mt-1 flex items-center gap-2 text-left font-medium text-[var(--blue-dark)] hover:underline"
                        aria-label={`Add ${
                          clientName || "cleaning"
                        } on ${formatDateHeading(cleaning.date)} at ${
                          cleaning.startTime
                        } to calendar`}
                      >
                        <CalendarDays size={16} />

                        <span>
                          {formatDateHeading(cleaning.date)} at{" "}
                          {cleaning.startTime}
                        </span>
                      </button>

                      <p className="mt-1 flex items-center gap-2 text-[var(--blue-dark)]">
                        <Timer size={18} />
                        <span>
                          {cleaning.estimatedHours}{" "}
                          {cleaning.estimatedHours === 1 ? "hour" : "hours"}
                        </span>
                      </p>

                      {isAdmin && (
                        <p className="mt-1 flex items-start gap-2 text-[var(--blue-dark)]">
                          <UserRound size={18} className="mt-0.5 shrink-0" />

                          <span>
                            {assignedHelperEmails.length > 0
                              ? assignedHelperEmails.join(", ")
                              : "No helper assigned"}
                          </span>
                        </p>
                      )}

                      {isAdmin && cleaning.firestoreId && (
                        <div className="mt-4 flex flex-wrap gap-4">
                          <button
                            type="button"
                            onClick={() =>
                              navigate(
                                `/cleanings/${cleaning.firestoreId}/edit`,
                              )
                            }
                            className="flex items-center gap-2 text-sm font-medium text-[var(--blue-dark)] hover:underline"
                          >
                            <Pencil size={16} />
                            Edit Cleaning
                          </button>

                          <button
                            type="button"
                            onClick={async () => {
                              const firestoreId = cleaning.firestoreId;

                              if (!firestoreId) {
                                return;
                              }

                              const confirmed = window.confirm(
                                "Delete this cleaning? This cannot be undone.",
                              );

                              if (!confirmed) {
                                return;
                              }

                              await onDelete(firestoreId);
                            }}
                            className="flex items-center gap-2 text-sm font-medium text-red-700 hover:underline"
                          >
                            <Trash2 size={16} />
                            Delete Cleaning
                          </button>
                        </div>
                      )}
                    </div>
  );
}

export default CleaningCard;
