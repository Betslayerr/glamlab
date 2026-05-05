import { useState } from "react";
import { useLocalStorage } from "./hooks/useLocalStorage";
import {
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock,
  DollarSign,
  Phone,
  Plus,
  ReceiptText,
  Scissors,
  UserRound,
  Users,
  WalletCards,
  X,
} from "lucide-react";

import AppointmentModal from "./components/AppointmentModal";
import MoneyPreview from "./components/MoneyPreview";
import ServiceTicketBuilder from "./components/ServiceTicketBuilder";
import {
  DecoButton,
  DecoField,
  DecoIconFrame,
  DecoSectionHeader,
  DecoStatusBadge,
} from "./components/ui/Deco";
import { appointments as initialAppointments } from "./data/appointments";
import { customers } from "./data/customers";
import { services } from "./data/services";
import { technicians } from "./data/technicians";

const timeSlots = [
  "10:00",
  "11:00",
  "12:00",
  "13:00",
  "14:00",
  "15:00",
  "16:00",
];

const workspaceTabs = [
  { id: "schedule", label: "Schedule", icon: CalendarDays },
  { id: "check-in", label: "Check-in", icon: Phone },
  { id: "service-ticket", label: "Service Ticket", icon: ReceiptText },
  { id: "money", label: "Money", icon: WalletCards },
];

function getCustomer(customerId) {
  return customers.find((customer) => customer.id === customerId);
}

function getService(serviceId) {
  return services.find((service) => service.id === serviceId);
}

function getTechnician(technicianId) {
  return technicians.find((tech) => tech.id === technicianId);
}

function normalizePhone(phone) {
  const digits = String(phone || "").replace(/\D/g, "");

  if (digits.length > 10) {
    return digits.slice(-10);
  }

  return digits;
}

function addMinutesToTime(time, minutesToAdd) {
  const [hours, minutes] = time.split(":").map(Number);
  const date = new Date();

  date.setHours(hours);
  date.setMinutes(minutes + minutesToAdd);

  return date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

function getStatusTone(status) {
  const tones = {
    booked: "muted",
    confirmed: "blue",
    checked_in: "success",
    waiting: "warning",
    in_service: "gold",
    completed: "muted",
    paid: "gold",
    cancelled: "danger",
    no_show: "warning",
  };

  return tones[status] || tones.booked;
}

function formatStatus(status) {
  return status
    .split("_")
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(" ");
}

function StatCard({ label, value, icon: Icon, accent }) {
  return (
    <div className="group relative overflow-hidden border border-[rgba(212,175,55,0.36)] bg-white/95 p-5 shadow-[0_16px_40px_rgba(36,31,20,0.08)] transition duration-300 hover:-translate-y-0.5 hover:border-[var(--deco-gold)] hover:shadow-[0_20px_46px_rgba(36,31,20,0.12)]">
      <span className="pointer-events-none absolute right-3 top-3 h-7 w-7 border-r border-t border-[rgba(212,175,55,0.55)]" />
      <span className="pointer-events-none absolute bottom-3 left-3 h-7 w-7 border-b border-l border-[rgba(212,175,55,0.3)]" />

      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#8a6e14]">
            {label}
          </p>
          <h2 className="font-display mt-2 text-3xl uppercase tracking-[0.08em] text-black">
            {value}
          </h2>
        </div>

        <DecoIconFrame
          icon={Icon}
          className={`h-11 w-11 border-[rgba(212,175,55,0.72)] shadow-none ${accent}`}
          iconClassName="h-4 w-4"
        />
      </div>
    </div>
  );
}

function WorkspaceTabs({ activeTab, onTabChange }) {
  return (
    <section className="border border-[rgba(212,175,55,0.34)] bg-white/90 p-2 shadow-[0_16px_40px_rgba(36,31,20,0.08)]">
      <div
        className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4"
        role="tablist"
        aria-label="Workspace tabs"
      >
        {workspaceTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <DecoButton
              key={tab.id}
              type="button"
              variant={isActive ? "black" : "light"}
              role="tab"
              aria-selected={isActive}
              onClick={() => onTabChange(tab.id)}
              className="w-full min-h-12 px-4 py-3 tracking-[0.16em]"
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </DecoButton>
          );
        })}
      </div>
    </section>
  );
}

function AppointmentCard({ appointment, onClick }) {
  const customer = appointment.customerId
    ? getCustomer(appointment.customerId)
    : null;

  const service = getService(appointment.serviceId);
  const statusTone = getStatusTone(appointment.status);

  const displayName =
    customer?.name || appointment.walkInName || "Walk-in Customer";

  const displayPhone = customer?.phone || appointment.walkInPhone;

  const statusColorMap = {
    booked: "border-l-slate-300",
    confirmed: "border-l-blue-400",
    checked_in: "border-l-emerald-400",
    waiting: "border-l-amber-400",
    in_service: "border-l-violet-400",
    completed: "border-l-neutral-400",
    paid: "border-l-slate-900",
    cancelled: "border-l-red-400",
    no_show: "border-l-orange-400",
  };

  function handleCardClick(event) {
    event.preventDefault();
    event.stopPropagation();
    onClick?.();
  }

  return (
    <button
      type="button"
      onClick={handleCardClick}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          handleCardClick(event);
        }
      }}
      className={`group relative w-full overflow-hidden border border-l-4 border-[rgba(36,31,20,0.1)] bg-white p-3 text-left shadow-[0_8px_22px_rgba(36,31,20,0.07)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[rgba(212,175,55,0.48)] hover:shadow-[0_14px_30px_rgba(36,31,20,0.11)] active:scale-[0.98] ${
        statusColorMap[appointment.status] || "border-l-slate-200"
      }`}
    >
      <span className="pointer-events-none absolute right-2 top-2 h-4 w-4 border-r border-t border-[rgba(212,175,55,0.36)] opacity-0 transition group-hover:opacity-100" />

      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-bold leading-tight text-black">
            {displayName}
          </h3>

          <p className="mt-1 line-clamp-2 text-xs font-semibold text-[#6e6658]">
            {service?.name}
          </p>

          <div className="mt-2 flex items-center gap-1 text-xs font-semibold text-[#7c7468]">
            <Clock className="h-3 w-3 text-[#b2922e]" />
            <span>
              {appointment.startTime} - {appointment.endTime}
            </span>
          </div>
        </div>

        <DecoStatusBadge
          tone={statusTone}
          className="shrink-0 bg-white/90 px-2 py-0.5 text-[10px] tracking-[0.12em]"
        >
          {formatStatus(appointment.status)}
        </DecoStatusBadge>
      </div>

      <div className="mt-3 flex items-center justify-between text-xs">
        <span className="font-display text-base text-black">
          ${service?.price}
        </span>

        <span className="border border-[rgba(212,175,55,0.32)] bg-[#fffaf0] px-2 py-1 font-bold uppercase tracking-[0.14em] text-[#8a6e14]">
          View details
        </span>
      </div>

      {displayPhone && (
        <p className="mt-2 flex items-center gap-1 truncate text-xs font-medium text-[#8c8578]">
          <Phone className="h-3 w-3 text-[#b2922e]" />
          {displayPhone}
        </p>
      )}

      {appointment.checkedInAt && (
        <p className="mt-2 border border-emerald-200 bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700">
          Checked in at {appointment.checkedInAt}
        </p>
      )}
    </button>
  );
}

function CheckInKiosk({
  phoneInput,
  setPhoneInput,
  matchedAppointments,
  searchMessage,
  onFindAppointment,
  onCustomerCheckIn,
  onJoinWalkInQueue,
}) {
  return (
    <section className="border border-[rgba(212,175,55,0.34)] bg-white/95 p-6 shadow-[0_18px_46px_rgba(36,31,20,0.09)]">
      <DecoSectionHeader
        tone="light"
        eyebrow="Customer Kiosk"
        title="Customer Check-in"
        description="Customers enter their phone number to check in or join the walk-in queue."
        icon={Phone}
      />

      <div className="grid gap-3 md:grid-cols-[1fr_auto] md:items-end">
        <DecoField label="Phone Number">
          <input
            value={phoneInput}
            onChange={(event) => setPhoneInput(event.target.value)}
            placeholder="Enter phone number, e.g. 325-555-1234"
            className="deco-focus min-h-12 w-full border border-[rgba(212,175,55,0.28)] bg-[#fffaf0] px-4 py-3 text-sm font-semibold text-black outline-none transition focus:border-[var(--deco-gold)] focus:bg-white"
          />
        </DecoField>

        <DecoButton
          type="button"
          variant="black"
          onClick={onFindAppointment}
          className="min-h-12 px-5 tracking-[0.16em]"
        >
          Find Appointment
        </DecoButton>
      </div>

      {searchMessage && (
        <p className="mt-4 border border-[rgba(212,175,55,0.28)] bg-[#fffaf0] px-4 py-3 text-sm font-semibold text-[#6e6658]">
          {searchMessage}
        </p>
      )}

      {matchedAppointments.length > 0 && (
        <div className="mt-5 border border-emerald-200 bg-emerald-50/80 p-4">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-700">
            Appointments Found
          </p>

          <div className="mt-3 space-y-3">
            {matchedAppointments.map(
              ({ appointment, customer, service, technician }) => {
                const isCheckedIn = appointment.status === "checked_in";

                return (
                  <div
                    key={appointment.id}
                    className="border border-emerald-100 bg-white p-4 shadow-sm"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <h3 className="text-lg font-bold text-black">
                          {customer?.name}
                        </h3>

                        <p className="mt-1 text-sm font-medium text-[#6e6658]">
                          {service?.name} with {technician?.name}
                        </p>

                        <p className="mt-1 flex items-center gap-1 text-sm font-semibold text-[#6e6658]">
                          <Clock className="h-4 w-4 text-[#b2922e]" />
                          {appointment.startTime} - {appointment.endTime}
                        </p>
                      </div>

                      <DecoStatusBadge
                        tone={getStatusTone(appointment.status)}
                        className="bg-white"
                      >
                        {formatStatus(appointment.status)}
                      </DecoStatusBadge>
                    </div>

                    {appointment.checkedInAt && (
                      <p className="mt-3 border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700">
                        Checked in at {appointment.checkedInAt}
                      </p>
                    )}

                    <DecoButton
                      type="button"
                      disabled={isCheckedIn}
                      onClick={() => onCustomerCheckIn(appointment.id)}
                      variant={isCheckedIn ? "light" : "black"}
                      className="mt-4 min-h-10 px-4 py-2 tracking-[0.14em]"
                    >
                      {isCheckedIn ? "Already Checked In" : "Check In Customer"}
                    </DecoButton>
                  </div>
                );
              }
            )}
          </div>
        </div>
      )}

      {searchMessage === "No appointment found for this phone number today." && (
        <div className="mt-5 border border-amber-200 bg-amber-50/90 p-4">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-700">
            Walk-in Option
          </p>

          <p className="mt-1 text-sm font-medium text-[#6e6658]">
            Add this customer to the walk-in queue. A technician can claim them
            when available.
          </p>

          <DecoButton
            type="button"
            variant="solid"
            onClick={onJoinWalkInQueue}
            className="mt-4 min-h-10 px-4 py-2 tracking-[0.14em]"
          >
            Join Walk-in Queue
          </DecoButton>
        </div>
      )}
    </section>
  );
}

function WalkInQueue({
  walkIns,
  claimForm,
  setClaimForm,
  onOpenClaimForm,
  onCancelClaim,
  onSubmitClaim,
}) {
  return (
    <section className="border border-[rgba(212,175,55,0.34)] bg-white/95 p-6 shadow-[0_18px_46px_rgba(36,31,20,0.09)]">
      <DecoSectionHeader
        tone="light"
        eyebrow="Front Desk"
        title="Walk-in Queue"
        description="Walk-ins wait here until an available tech claims the customer."
        icon={Users}
        action={
          <DecoStatusBadge tone="warning" className="bg-amber-50 text-amber-700">
            {walkIns.length} waiting
          </DecoStatusBadge>
        }
      />

      {walkIns.length === 0 ? (
        <div className="border border-dashed border-[rgba(212,175,55,0.36)] bg-[#fffaf0] p-6 text-center text-sm font-semibold text-[#9b927f]">
          No walk-ins waiting.
        </div>
      ) : (
        <div className="space-y-3">
          {walkIns.map((walkIn, index) => (
            <div
              key={walkIn.id}
              className="border border-[rgba(212,175,55,0.24)] bg-[#fffaf0] p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-bold text-black">
                    {index + 1}. {walkIn.name}
                  </p>

                  <p className="text-sm font-medium text-[#6e6658]">
                    Phone: {walkIn.phone}
                  </p>

                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#9b927f]">
                    Checked in at {walkIn.checkedInAt}
                  </p>
                </div>

                <DecoButton
                  type="button"
                  variant="black"
                  onClick={() => onOpenClaimForm(walkIn)}
                  className="min-h-10 px-3 py-2 tracking-[0.14em]"
                >
                  Claim
                </DecoButton>
              </div>

              {claimForm.walkInId === walkIn.id && (
                <div className="mt-4 border border-[rgba(212,175,55,0.3)] bg-white p-4">
                  <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-[#8a6e14]">
                    Claim walk-in and add to calendar
                  </p>

                  <div className="grid gap-3 md:grid-cols-3">
                    <DecoField label="Tech">
                      <select
                        value={claimForm.technicianId}
                        onChange={(event) =>
                          setClaimForm((current) => ({
                            ...current,
                            technicianId: Number(event.target.value),
                          }))
                        }
                        className="deco-focus min-h-11 w-full border border-[rgba(212,175,55,0.28)] bg-[#fffaf0] px-3 py-2 text-sm font-semibold text-black"
                      >
                        <option value="">Select tech</option>
                        {technicians.map((tech) => (
                          <option key={tech.id} value={tech.id}>
                            {tech.name}
                          </option>
                        ))}
                      </select>
                    </DecoField>

                    <DecoField label="Service">
                      <select
                        value={claimForm.serviceId}
                        onChange={(event) =>
                          setClaimForm((current) => ({
                            ...current,
                            serviceId: event.target.value,
                          }))
                        }
                        className="deco-focus min-h-11 w-full border border-[rgba(212,175,55,0.28)] bg-[#fffaf0] px-3 py-2 text-sm font-semibold text-black"
                      >
                        <option value="">Select service</option>
                        {services.slice(0, 12).map((service) => (
                          <option key={service.id} value={service.id}>
                            {service.name} — ${service.price}
                          </option>
                        ))}
                      </select>
                    </DecoField>

                    <DecoField label="Start">
                      <select
                        value={claimForm.startTime}
                        onChange={(event) =>
                          setClaimForm((current) => ({
                            ...current,
                            startTime: event.target.value,
                          }))
                        }
                        className="deco-focus min-h-11 w-full border border-[rgba(212,175,55,0.28)] bg-[#fffaf0] px-3 py-2 text-sm font-semibold text-black"
                      >
                        <option value="">Start time</option>
                        {timeSlots.map((time) => (
                          <option key={time} value={time}>
                            {time}
                          </option>
                        ))}
                      </select>
                    </DecoField>
                  </div>

                  <div className="mt-4 flex gap-2">
                    <DecoButton
                      type="button"
                      variant="black"
                      onClick={onSubmitClaim}
                      className="min-h-10 px-4 py-2 tracking-[0.14em]"
                    >
                      Add to Calendar
                    </DecoButton>

                    <DecoButton
                      type="button"
                      variant="light"
                      onClick={onCancelClaim}
                      className="min-h-10 px-4 py-2 tracking-[0.14em]"
                    >
                      Cancel
                    </DecoButton>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function AppointmentDetailsDrawer({ appointment, onClose }) {
  if (!appointment) {
    return null;
  }

  const customer = appointment.customerId ? getCustomer(appointment.customerId) : null;
  const service = getService(appointment.serviceId);
  const technician = getTechnician(appointment.technicianId);
  const statusTone = getStatusTone(appointment.status);

  const displayName =
    customer?.name || appointment.walkInName || "Walk-in Customer";

  const displayPhone = customer?.phone || appointment.walkInPhone;

  return (
    <>
      <div
        className="fixed inset-0 z-30 bg-black/30"
        onClick={onClose}
      />

      <aside className="fixed right-0 top-0 z-40 h-screen w-full max-w-md overflow-y-auto border-l border-[rgba(212,175,55,0.45)] bg-[#fffaf0] shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[rgba(212,175,55,0.55)] bg-black p-6 text-[var(--deco-gold-bright)]">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-[var(--deco-gold)]">
              Appointment
            </p>
            <h2 className="font-display mt-1 text-xl uppercase tracking-[0.18em]">
              Details
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close appointment details"
            className="deco-focus border border-[rgba(212,175,55,0.55)] bg-[rgba(212,175,55,0.08)] p-2 text-[var(--deco-gold-bright)] transition hover:border-[var(--deco-gold)] hover:bg-[rgba(212,175,55,0.18)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-5 p-6">
          <div>
            <div className="flex items-center gap-3 text-xs font-bold uppercase tracking-[0.2em] text-[#8a6e14]">
              <DecoIconFrame
                icon={UserRound}
                className="h-8 w-8 shadow-none"
                iconClassName="h-3.5 w-3.5"
              />
              <span>Customer</span>
            </div>

            <h3 className="mt-4 text-2xl font-bold text-black">
              {displayName}
            </h3>

            {displayPhone && (
              <p className="mt-1 flex items-center gap-2 text-sm font-medium text-[#6e6658]">
                <Phone className="h-4 w-4 text-[#b2922e]" />
                {displayPhone}
              </p>
            )}
          </div>

          <div className="border border-[rgba(212,175,55,0.28)] bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#8a6e14]">
                  Service
                </p>
                <p className="mt-2 font-bold text-black">{service?.name}</p>
                <p className="mt-1 text-sm font-medium text-[#6e6658]">
                  ${service?.price} • {service?.duration} min
                </p>
              </div>

              <Scissors className="h-5 w-5 text-[#b2922e]" />
            </div>
          </div>

          <div className="border border-[rgba(212,175,55,0.28)] bg-white p-4 shadow-sm">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#8a6e14]">
              Appointment
            </p>

            <div className="mt-3 space-y-2 text-sm font-medium text-[#6e6658]">
              <p>
                <span className="font-bold text-black">Time:</span>{" "}
                {appointment.startTime} - {appointment.endTime}
              </p>

              <p>
                <span className="font-bold text-black">Technician:</span>{" "}
                {technician?.name}
              </p>

              <DecoStatusBadge tone={statusTone} className="bg-white">
                {formatStatus(appointment.status)}
              </DecoStatusBadge>
            </div>
          </div>

          {appointment.checkedInAt && (
            <div className="border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-700">
              Checked in at {appointment.checkedInAt}
            </div>
          )}

          {customer && (
            <div>
              <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-[#8a6e14]">
                Customer Preferences
              </p>

              <div className="space-y-2">
                <PreferenceRow label="Favorite Shape" value={customer.favoriteShape} />
                <PreferenceRow label="Favorite Color" value={customer.favoriteColor} />
                <PreferenceRow
                  label="Preferred Tech"
                  value={getTechnician(customer.preferredTechId)?.name}
                />
                <PreferenceRow
                  label="Last Service"
                  value={getService(customer.lastServiceId)?.name}
                />
              </div>
            </div>
          )}

          {appointment.notes && (
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-[#8a6e14]">
                Notes
              </p>

              <p className="border border-[rgba(212,175,55,0.22)] bg-white p-4 text-sm font-medium text-[#6e6658]">
                {appointment.notes}
              </p>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}

function PreferenceRow({ label, value }) {
  if (!value) {
    return null;
  }

  return (
    <div className="flex items-center justify-between border border-[rgba(212,175,55,0.18)] bg-white p-3">
      <span className="text-sm font-medium text-[#6e6658]">{label}</span>
      <span className="text-sm font-bold text-black">{value}</span>
    </div>
  );
}

function App() {
  const [appointmentList, setAppointmentList] = useLocalStorage(
    "glamlab-appointments",
    initialAppointments
  );
  const [phoneInput, setPhoneInput] = useState("");
  const [matchedAppointments, setMatchedAppointments] = useState([]);
  const [searchMessage, setSearchMessage] = useState("");
  const [walkIns, setWalkIns] = useLocalStorage("glamlab-walk-ins", []);
  const [ticketLineItems, setTicketLineItems] = useLocalStorage(
    "glamlab-ticket-line-items",
    []
  );
  const [ticketStatus, setTicketStatus] = useLocalStorage(
    "glamlab-ticket-status",
    "draft"
  );
  const [activeTab, setActiveTab] = useState("schedule");
  const [isAppointmentModalOpen, setIsAppointmentModalOpen] = useState(false);
  const [selectedAppointmentId, setSelectedAppointmentId] = useState(null);

  const [claimForm, setClaimForm] = useState({
    walkInId: null,
    technicianId: "",
    serviceId: "",
    startTime: "",
  });

  const selectedAppointment = appointmentList.find(
    (appointment) => appointment.id === selectedAppointmentId
  );

  function getCurrentTime() {
    return new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  function handleCreateAppointment(newAppointment) {
    setAppointmentList((currentAppointments) => [
      ...currentAppointments,
      newAppointment,
    ]);
  }
  
  function handleResetDemoData() {
    const confirmed = window.confirm(
      "Reset all demo data? This will clear new appointments, walk-ins, and ticket items."
    );

    if (!confirmed) {
      return;
    }

    setAppointmentList(initialAppointments);
    setWalkIns([]);
    setTicketLineItems([]);
    setTicketStatus("draft");
    setMatchedAppointments([]);
    setSelectedAppointmentId(null);
  }

  function handleSubmitTicket() {
    if (ticketLineItems.length === 0) {
      alert("Please add at least one service before submitting the ticket.");
      return;
    }

    setTicketStatus("ready_for_checkout");
  }

  function handleFindAppointment() {
    const cleanInput = phoneInput.trim();
    const normalizedInput = normalizePhone(cleanInput);

    if (!normalizedInput) {
      setMatchedAppointments([]);
      setSearchMessage("Please enter a phone number.");
      return;
    }

    const customer = customers.find(
      (item) => normalizePhone(item.phone) === normalizedInput
    );

    if (!customer) {
      setMatchedAppointments([]);
      setSearchMessage(
        `No customer found for ${cleanInput}. Try entering the 10-digit phone number.`
      );
      return;
    }

    const matchingAppointments = appointmentList.filter(
      (item) =>
        item.customerId === customer.id &&
        item.status !== "cancelled" &&
        item.status !== "paid" &&
        item.status !== "completed"
    );

    if (matchingAppointments.length === 0) {
      setMatchedAppointments([]);
      setSearchMessage("No appointment found for this phone number today.");
      return;
    }

    const enrichedAppointments = matchingAppointments.map((appointment) => ({
      appointment,
      customer,
      service: getService(appointment.serviceId),
      technician: getTechnician(appointment.technicianId),
    }));

    setMatchedAppointments(enrichedAppointments);
    setSearchMessage("");
  }

  function handleCustomerCheckIn(appointmentId) {
    const now = getCurrentTime();

    setAppointmentList((currentAppointments) =>
      currentAppointments.map((appointment) =>
        appointment.id === appointmentId
          ? {
              ...appointment,
              status: "checked_in",
              checkedInAt: now,
            }
          : appointment
      )
    );

    setMatchedAppointments((current) =>
      current.map((item) =>
        item.appointment.id === appointmentId
          ? {
              ...item,
              appointment: {
                ...item.appointment,
                status: "checked_in",
                checkedInAt: now,
              },
            }
          : item
      )
    );
    setSearchMessage(
      "Customer checked in successfully. The calendar has been updated."
    );
    setPhoneInput("");
  }

  function handleJoinWalkInQueue() {
    const cleanInput = phoneInput.trim();
    const normalizedInput = normalizePhone(cleanInput);

    if (!normalizedInput) {
      setSearchMessage(
        "Please enter a phone number before joining the walk-in queue."
      );
      return;
    }

    const existingCustomer = customers.find(
      (customer) => normalizePhone(customer.phone) === normalizedInput
    );

    const walkIn = {
      id: Date.now(),
      name: existingCustomer?.name || "Walk-in Customer",
      phone: cleanInput,
      status: "waiting",
      checkedInAt: getCurrentTime(),
    };

    setWalkIns((currentWalkIns) => [...currentWalkIns, walkIn]);
    setMatchedAppointments([]);
    setSearchMessage(
      "Walk-in customer added to queue. A technician can claim them when available."
    );
    setPhoneInput("");
  }

  function handleOpenClaimForm(walkIn) {
    setClaimForm({
      walkInId: walkIn.id,
      technicianId: "",
      serviceId: "",
      startTime: "",
    });
  }

  function handleCancelClaim() {
    setClaimForm({
      walkInId: null,
      technicianId: "",
      serviceId: "",
      startTime: "",
    });
  }

  function handleSubmitClaim() {
    const { walkInId, technicianId, serviceId, startTime } = claimForm;

    if (!walkInId || !technicianId || !serviceId || !startTime) {
      alert("Please select technician, service, and start time.");
      return;
    }

    const walkIn = walkIns.find((item) => item.id === walkInId);
    const service = getService(serviceId);

    if (!walkIn || !service) {
      alert("Missing walk-in or service information.");
      return;
    }

    const hasConflict = appointmentList.some(
      (appointment) =>
        appointment.technicianId === technicianId &&
        appointment.startTime === startTime
    );

    if (hasConflict) {
      alert(
        "Conflict detected: this technician already has an appointment at that time."
      );
      return;
    }

    const newAppointment = {
      id: Date.now(),
      customerId: null,
      walkInName: walkIn.name,
      walkInPhone: walkIn.phone,
      technicianId,
      serviceId,
      startTime,
      endTime: addMinutesToTime(startTime, service.duration),
      status: "in_service",
      checkedInAt: walkIn.checkedInAt,
      notes: "Walk-in customer claimed from queue.",
    };

    setAppointmentList((currentAppointments) => [
      ...currentAppointments,
      newAppointment,
    ]);

    setWalkIns((currentWalkIns) =>
      currentWalkIns.filter((item) => item.id !== walkInId)
    );

    handleCancelClaim();
  }

  const checkedInCount = appointmentList.filter(
    (appointment) => appointment.status === "checked_in"
  ).length;

  const inServiceCount = appointmentList.filter(
    (appointment) => appointment.status === "in_service"
  ).length;

  const expectedRevenue = appointmentList.reduce((total, appointment) => {
    const service = getService(appointment.serviceId);
    return total + (service?.price || 0);
  }, 0);

  return (
    <div className="deco-dashboard-bg min-h-screen text-[#241f14]">
      <header className="sticky top-0 z-20 border-b border-[rgba(212,175,55,0.32)] bg-[#fffaf0]/92 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <DecoIconFrame
              icon={Scissors}
              className="h-12 w-12 border-[var(--deco-gold)] bg-black text-[var(--deco-gold-bright)]"
            />

            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-[0.24em] text-[var(--deco-gold)]">
                Today&apos;s Salon Flow
              </p>

              <h1 className="font-display mt-1 text-2xl uppercase tracking-[0.16em] text-black sm:text-3xl">
                GlamLab
              </h1>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <DecoButton
              type="button"
              variant="light"
              onClick={handleResetDemoData}
              className="min-h-11 px-4 tracking-[0.16em]"
            >
              Reset Demo
            </DecoButton>

            <DecoButton
              type="button"
              variant="black"
              onClick={() => setIsAppointmentModalOpen(true)}
              className="min-h-11 px-4 tracking-[0.16em]"
            >
              <Plus className="h-4 w-4" />
              New Appointment
            </DecoButton>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-6 py-6">
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <StatCard
            label="Today’s Appointments"
            value={appointmentList.length}
            icon={CalendarDays}
            accent="bg-blue-50 text-blue-700"
          />

          <StatCard
            label="Expected Revenue"
            value={`$${expectedRevenue}`}
            icon={DollarSign}
            accent="bg-emerald-50 text-emerald-700"
          />

          <StatCard
            label="Checked In"
            value={checkedInCount}
            icon={CheckCircle2}
            accent="bg-emerald-50 text-emerald-700"
          />

          <StatCard
            label="In Service"
            value={inServiceCount}
            icon={Scissors}
            accent="bg-violet-50 text-violet-700"
          />

          <StatCard
            label="Walk-ins Waiting"
            value={walkIns.length}
            icon={Users}
            accent="bg-amber-50 text-amber-700"
          />
        </section>

        <WorkspaceTabs activeTab={activeTab} onTabChange={setActiveTab} />

        {activeTab === "schedule" && (
          <section className="border border-[rgba(212,175,55,0.34)] bg-white/95 p-6 shadow-[0_18px_46px_rgba(36,31,20,0.09)]">
            <DecoSectionHeader
              tone="light"
              eyebrow="Schedule"
              title="Appointment Board"
              description="Track appointments, walk-ins, technicians, and live service status in one readable day view."
              icon={ClipboardList}
              action={
                <DecoStatusBadge
                  tone="success"
                  className="bg-emerald-50 text-emerald-700"
                >
                  Live Day View
                </DecoStatusBadge>
              }
            />

            <div className="overflow-x-auto border border-[rgba(212,175,55,0.28)] bg-[#fbf7ec]/80 p-3">
              <div className="grid min-w-[980px] grid-cols-[82px_repeat(4,1fr)] gap-2">
                <div className="border border-[rgba(212,175,55,0.24)] bg-white p-3 text-center text-xs font-bold uppercase tracking-[0.2em] text-[#8a6e14] shadow-sm">
                  Time
                </div>

                {technicians.map((tech) => (
                  <div
                    key={tech.id}
                    className="border border-[rgba(212,175,55,0.54)] bg-black p-3 text-[var(--deco-gold-bright)] shadow-sm"
                  >
                    <p className="font-display text-sm uppercase tracking-[0.12em] leading-tight">
                      {tech.name}
                    </p>

                    <p className="mt-1 text-xs font-semibold text-[#d8cfae]">
                      {tech.skills.slice(0, 2).join(" • ")}
                    </p>
                  </div>
                ))}

                {timeSlots.map((time) => (
                  <div key={time} className="contents">
                    <div className="flex items-center justify-center border border-[rgba(212,175,55,0.22)] bg-white p-3 text-xs font-bold text-[#7c7468] shadow-sm">
                      {time}
                    </div>

                    {technicians.map((tech) => {
                      const appointment = appointmentList.find(
                        (item) =>
                          item.technicianId === tech.id &&
                          item.startTime === time
                      );

                      return (
                        <div
                          key={`${tech.id}-${time}`}
                          className="min-h-[145px] border border-[rgba(212,175,55,0.18)] bg-white/85 p-2"
                        >
                          {appointment ? (
                            <AppointmentCard
                              appointment={appointment}
                              onClick={() =>
                                setSelectedAppointmentId(appointment.id)
                              }
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center border border-dashed border-[rgba(212,175,55,0.34)] bg-[#fffaf0] text-xs font-bold uppercase tracking-[0.18em] text-[#b0a48e]">
                              Open
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {activeTab === "check-in" && (
          <section className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
            <CheckInKiosk
              phoneInput={phoneInput}
              setPhoneInput={setPhoneInput}
              matchedAppointments={matchedAppointments}
              searchMessage={searchMessage}
              onFindAppointment={handleFindAppointment}
              onCustomerCheckIn={handleCustomerCheckIn}
              onJoinWalkInQueue={handleJoinWalkInQueue}
            />

            <WalkInQueue
              walkIns={walkIns}
              claimForm={claimForm}
              setClaimForm={setClaimForm}
              onOpenClaimForm={handleOpenClaimForm}
              onCancelClaim={handleCancelClaim}
              onSubmitClaim={handleSubmitClaim}
            />
          </section>
        )}

        {activeTab === "service-ticket" && (
          <ServiceTicketBuilder
            lineItems={ticketLineItems}
            setLineItems={setTicketLineItems}
            ticketStatus={ticketStatus}
            onSubmitTicket={handleSubmitTicket}
          />
        )}

        {activeTab === "money" && <MoneyPreview lineItems={ticketLineItems} />}
      </main>

      <AppointmentModal
        isOpen={isAppointmentModalOpen}
        onClose={() => setIsAppointmentModalOpen(false)}
        onCreateAppointment={handleCreateAppointment}
        timeSlots={timeSlots}
        existingAppointments={appointmentList}
      />

      <AppointmentDetailsDrawer
        appointment={selectedAppointment}
        onClose={() => setSelectedAppointmentId(null)}
      />
    </div>
  );
}

export default App;
