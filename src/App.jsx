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

function getStatusStyle(status) {
  const styles = {
    booked: "bg-slate-100 text-slate-700 border-slate-200",
    confirmed: "bg-blue-100 text-blue-700 border-blue-200",
    checked_in: "bg-emerald-100 text-emerald-700 border-emerald-200",
    waiting: "bg-amber-100 text-amber-700 border-amber-200",
    in_service: "bg-violet-100 text-violet-700 border-violet-200",
    completed: "bg-neutral-100 text-neutral-700 border-neutral-200",
    paid: "bg-slate-900 text-white border-slate-900",
    cancelled: "bg-red-100 text-red-700 border-red-200",
    no_show: "bg-orange-100 text-orange-700 border-orange-200",
  };

  return styles[status] || styles.booked;
}

function formatStatus(status) {
  return status
    .split("_")
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(" ");
}

function StatCard({ label, value, icon: Icon, accent }) {
  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">
            {value}
          </h2>
        </div>

        <div className={`rounded-2xl p-3 ${accent}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}

function WorkspaceTabs({ activeTab, onTabChange }) {
  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-2 shadow-sm">
      <div
        className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4"
        role="tablist"
        aria-label="Workspace tabs"
      >
        {workspaceTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onTabChange(tab.id)}
              className={`inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-bold transition ${
                isActive
                  ? "border border-slate-950 bg-slate-950 text-white shadow-sm"
                  : "border border-slate-200 bg-white text-slate-600 hover:-translate-y-0.5 hover:bg-slate-50 hover:text-slate-950 hover:shadow-sm"
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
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
  const statusStyle = getStatusStyle(appointment.status);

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
      className={`w-full rounded-2xl border border-l-4 border-slate-200 bg-white p-3 text-left shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md active:scale-[0.98] ${
        statusColorMap[appointment.status] || "border-l-slate-200"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-bold leading-tight text-slate-950">
            {displayName}
          </h3>

          <p className="mt-1 line-clamp-2 text-xs font-medium text-slate-600">
            {service?.name}
          </p>

          <div className="mt-2 flex items-center gap-1 text-xs text-slate-500">
            <Clock className="h-3 w-3" />
            <span>
              {appointment.startTime} - {appointment.endTime}
            </span>
          </div>
        </div>

        <span
          className={`shrink-0 rounded-full border px-2 py-0.5 text-xs font-semibold ${statusStyle}`}
        >
          {formatStatus(appointment.status)}
        </span>
      </div>

      <div className="mt-3 flex items-center justify-between text-xs">
        <span className="font-bold text-slate-950">${service?.price}</span>

        <span className="rounded-full bg-slate-100 px-2 py-1 font-semibold text-slate-600">
          View details
        </span>
      </div>

      {displayPhone && (
        <p className="mt-2 flex items-center gap-1 truncate text-xs text-slate-400">
          <Phone className="h-3 w-3" />
          {displayPhone}
        </p>
      )}

      {appointment.checkedInAt && (
        <p className="mt-2 rounded-lg bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700">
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
    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-5 flex items-start gap-3">
        <div className="rounded-2xl bg-emerald-50 p-3 text-emerald-700">
          <Phone className="h-5 w-5" />
        </div>

        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-emerald-600">
            Customer Kiosk
          </p>

          <h2 className="mt-1 text-xl font-bold text-slate-950">
            Customer Check-in
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Customers enter their phone number to check in or join the walk-in queue.
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3 md:flex-row">
        <input
          value={phoneInput}
          onChange={(event) => setPhoneInput(event.target.value)}
          placeholder="Enter phone number, e.g. 325-555-1234"
          className="flex-1 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-slate-900 focus:bg-white"
        />

        <button
          onClick={onFindAppointment}
          className="rounded-2xl bg-slate-950 px-5 py-3 text-sm font-bold text-white transition hover:bg-slate-700"
        >
          Find Appointment
        </button>
      </div>

      {searchMessage && (
        <p className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-600">
          {searchMessage}
        </p>
      )}

      {matchedAppointments.length > 0 && (
        <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
          <p className="text-sm font-bold text-emerald-700">
            Appointments Found
          </p>

          <div className="mt-3 space-y-3">
            {matchedAppointments.map(
              ({ appointment, customer, service, technician }) => {
                const isCheckedIn = appointment.status === "checked_in";

                return (
                  <div
                    key={appointment.id}
                    className="rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <h3 className="text-lg font-bold text-slate-950">
                          {customer?.name}
                        </h3>

                        <p className="mt-1 text-sm text-slate-600">
                          {service?.name} with {technician?.name}
                        </p>

                        <p className="mt-1 flex items-center gap-1 text-sm text-slate-600">
                          <Clock className="h-4 w-4 text-slate-400" />
                          {appointment.startTime} - {appointment.endTime}
                        </p>
                      </div>

                      <span
                        className={`w-fit rounded-full border px-3 py-1 text-xs font-bold ${getStatusStyle(
                          appointment.status
                        )}`}
                      >
                        {formatStatus(appointment.status)}
                      </span>
                    </div>

                    {appointment.checkedInAt && (
                      <p className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700">
                        Checked in at {appointment.checkedInAt}
                      </p>
                    )}

                    <button
                      type="button"
                      disabled={isCheckedIn}
                      onClick={() => onCustomerCheckIn(appointment.id)}
                      className={`mt-4 rounded-xl px-4 py-2 text-sm font-bold transition ${
                        isCheckedIn
                          ? "cursor-not-allowed bg-slate-100 text-slate-400"
                          : "bg-emerald-600 text-white hover:bg-emerald-700"
                      }`}
                    >
                      {isCheckedIn ? "Already Checked In" : "Check In Customer"}
                    </button>
                  </div>
                );
              }
            )}
          </div>
        </div>
      )}

      {searchMessage === "No appointment found for this phone number today." && (
        <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <p className="text-sm font-bold text-amber-700">Walk-in Option</p>

          <p className="mt-1 text-sm text-slate-600">
            Add this customer to the walk-in queue. A technician can claim them
            when available.
          </p>

          <button
            onClick={onJoinWalkInQueue}
            className="mt-4 rounded-xl bg-amber-500 px-4 py-2 text-sm font-bold text-white transition hover:bg-amber-600"
          >
            Join Walk-in Queue
          </button>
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
    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-5 flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="rounded-2xl bg-amber-50 p-3 text-amber-700">
            <Users className="h-5 w-5" />
          </div>

          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-amber-600">
              Front Desk
            </p>

            <h2 className="mt-1 text-xl font-bold text-slate-950">
              Walk-in Queue
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Walk-ins wait here until an available tech claims the customer.
            </p>
          </div>
        </div>

        <span className="rounded-full bg-amber-100 px-3 py-1 text-sm font-bold text-amber-700">
          {walkIns.length} waiting
        </span>
      </div>

      {walkIns.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-sm font-medium text-slate-400">
          No walk-ins waiting.
        </div>
      ) : (
        <div className="space-y-3">
          {walkIns.map((walkIn, index) => (
            <div
              key={walkIn.id}
              className="rounded-2xl border border-slate-200 bg-slate-50 p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-bold text-slate-950">
                    {index + 1}. {walkIn.name}
                  </p>

                  <p className="text-sm text-slate-500">Phone: {walkIn.phone}</p>

                  <p className="text-xs text-slate-400">
                    Checked in at {walkIn.checkedInAt}
                  </p>
                </div>

                <button
                  onClick={() => onOpenClaimForm(walkIn)}
                  className="rounded-xl bg-slate-950 px-3 py-2 text-xs font-bold text-white transition hover:bg-slate-700"
                >
                  Claim
                </button>
              </div>

              {claimForm.walkInId === walkIn.id && (
                <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-4">
                  <p className="mb-3 text-sm font-bold text-slate-950">
                    Claim walk-in and add to calendar
                  </p>

                  <div className="grid gap-3 md:grid-cols-3">
                    <select
                      value={claimForm.technicianId}
                      onChange={(event) =>
                        setClaimForm((current) => ({
                          ...current,
                          technicianId: Number(event.target.value),
                        }))
                      }
                      className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    >
                      <option value="">Select tech</option>
                      {technicians.map((tech) => (
                        <option key={tech.id} value={tech.id}>
                          {tech.name}
                        </option>
                      ))}
                    </select>

                    <select
                      value={claimForm.serviceId}
                      onChange={(event) =>
                        setClaimForm((current) => ({
                          ...current,
                          serviceId: event.target.value,
                        }))
                      }
                      className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    >
                      <option value="">Select service</option>
                      {services.slice(0, 12).map((service) => (
                        <option key={service.id} value={service.id}>
                          {service.name} — ${service.price}
                        </option>
                      ))}
                    </select>

                    <select
                      value={claimForm.startTime}
                      onChange={(event) =>
                        setClaimForm((current) => ({
                          ...current,
                          startTime: event.target.value,
                        }))
                      }
                      className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    >
                      <option value="">Start time</option>
                      {timeSlots.map((time) => (
                        <option key={time} value={time}>
                          {time}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="mt-4 flex gap-2">
                    <button
                      onClick={onSubmitClaim}
                      className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-emerald-700"
                    >
                      Add to Calendar
                    </button>

                    <button
                      onClick={onCancelClaim}
                      className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-bold text-slate-600 transition hover:bg-slate-50"
                    >
                      Cancel
                    </button>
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
  const statusStyle = getStatusStyle(appointment.status);

  const displayName =
    customer?.name || appointment.walkInName || "Walk-in Customer";

  const displayPhone = customer?.phone || appointment.walkInPhone;

  return (
    <>
      <div
        className="fixed inset-0 z-30 bg-slate-900/20"
        onClick={onClose}
      />

      <aside className="fixed right-0 top-0 z-40 h-screen w-full max-w-md overflow-y-auto border-l border-slate-200 bg-white shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white p-6">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-pink-600">
              Appointment
            </p>
            <h2 className="text-lg font-bold text-slate-950">Details</h2>
          </div>

          <button
            onClick={onClose}
            className="rounded-full bg-slate-100 p-2 text-slate-600 transition hover:bg-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-5 p-6">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-500">
              <UserRound className="h-4 w-4" />
              Customer
            </div>

            <h3 className="mt-2 text-2xl font-bold text-slate-950">
              {displayName}
            </h3>

            {displayPhone && (
              <p className="mt-1 flex items-center gap-2 text-sm text-slate-600">
                <Phone className="h-4 w-4" />
                {displayPhone}
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                  Service
                </p>
                <p className="mt-1 font-bold text-slate-950">{service?.name}</p>
                <p className="mt-1 text-sm text-slate-600">
                  ${service?.price} • {service?.duration} min
                </p>
              </div>

              <Scissors className="h-5 w-5 text-slate-400" />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Appointment
            </p>

            <div className="mt-3 space-y-2 text-sm text-slate-700">
              <p>
                <span className="font-bold text-slate-950">Time:</span>{" "}
                {appointment.startTime} - {appointment.endTime}
              </p>

              <p>
                <span className="font-bold text-slate-950">Technician:</span>{" "}
                {technician?.name}
              </p>

              <span
                className={`inline-flex rounded-full border px-3 py-1 text-xs font-bold ${statusStyle}`}
              >
                {formatStatus(appointment.status)}
              </span>
            </div>
          </div>

          {appointment.checkedInAt && (
            <div className="rounded-2xl bg-emerald-50 p-4 text-sm font-semibold text-emerald-700">
              Checked in at {appointment.checkedInAt}
            </div>
          )}

          {customer && (
            <div>
              <p className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-500">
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
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">
                Notes
              </p>

              <p className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-700">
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
    <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3">
      <span className="text-sm text-slate-600">{label}</span>
      <span className="text-sm font-bold text-slate-950">{value}</span>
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
    <div className="min-h-screen bg-slate-50 text-slate-950">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-4">
          <div>
            <div className="flex items-center gap-2">
              <div className="rounded-2xl bg-pink-50 p-2 text-pink-600">
                <Scissors className="h-5 w-5" />
              </div>

              <div>
                <h1 className="text-2xl font-bold tracking-tight">GlamLab</h1>

                <p className="text-sm font-medium text-slate-500">
                  Today’s Salon Flow
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleResetDemoData}
              className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-600 shadow-sm transition hover:-translate-y-0.5 hover:bg-slate-50 hover:shadow-md"
            >
              Reset Demo
            </button>

            <button
              onClick={() => setIsAppointmentModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-2xl bg-slate-950 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-slate-700 hover:shadow-md"
            >
              <Plus className="h-4 w-4" />
              New Appointment
            </button>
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
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-5 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div className="flex items-start gap-3">
                <div className="rounded-2xl bg-blue-50 p-3 text-blue-700">
                  <ClipboardList className="h-5 w-5" />
                </div>

                <div>
                  <h2 className="text-xl font-bold text-slate-950">
                    Appointment Board
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    Track appointments, walk-ins, technicians, and live service
                    status in one place.
                  </p>
                </div>
              </div>

              <span className="inline-flex w-fit rounded-full bg-emerald-100 px-3 py-1 text-sm font-bold text-emerald-700">
                Live Day View
              </span>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-slate-50 p-3">
              <div className="grid min-w-[980px] grid-cols-[82px_repeat(4,1fr)] gap-2">
                <div className="rounded-xl bg-white p-3 text-center text-xs font-bold uppercase tracking-wider text-slate-500 shadow-sm">
                  Time
                </div>

                {technicians.map((tech) => (
                  <div
                    key={tech.id}
                    className="rounded-xl bg-slate-950 p-3 text-white shadow-sm"
                  >
                    <p className="text-sm font-bold leading-tight">{tech.name}</p>

                    <p className="mt-1 text-xs font-medium text-slate-300">
                      {tech.skills.slice(0, 2).join(" • ")}
                    </p>
                  </div>
                ))}

                {timeSlots.map((time) => (
                  <div key={time} className="contents">
                    <div className="flex items-center justify-center rounded-xl bg-white p-3 text-xs font-bold text-slate-500 shadow-sm">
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
                          className="min-h-[145px] rounded-xl border border-slate-200 bg-white/70 p-2"
                        >
                          {appointment ? (
                            <AppointmentCard
                              appointment={appointment}
                              onClick={() =>
                                setSelectedAppointmentId(appointment.id)
                              }
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 text-xs font-semibold text-slate-300">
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
