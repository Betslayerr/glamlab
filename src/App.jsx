import { useState } from "react";
import { useLocalStorage } from "./hooks/useLocalStorage";
import {
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock,
  CreditCard,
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
  ClayButton,
  ClayField,
  ClayIconOrb,
  ClaySectionHeader,
  ClayStatusBadge,
} from "./components/ui/Clay";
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
  { id: "checkout", label: "Checkout", icon: CreditCard },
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
    confirmed: "sky",
    checked_in: "emerald",
    waiting: "amber",
    in_service: "violet",
    completed: "muted",
    ready_for_checkout: "amber",
    paid: "pink",
    cancelled: "rose",
    no_show: "amber",
  };

  return tones[status] || tones.booked;
}

function formatStatus(status) {
  return status
    .split("_")
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(" ");
}

function parseMoney(value) {
  return Number(value) || 0;
}

function roundMoney(value) {
  return Math.round(value * 100) / 100;
}

function formatMoney(value) {
  return `$${roundMoney(value).toFixed(2)}`;
}

function calculateCheckoutTotals({
  serviceTotal,
  discount,
  cashServicePaid,
  cardServicePaid,
  cashTip,
  cardTip,
}) {
  const grossServiceTotal = parseMoney(serviceTotal);
  const discountAmount = parseMoney(discount);
  const servicePaidTotal = parseMoney(cashServicePaid) + parseMoney(cardServicePaid);
  const technicianCommission = roundMoney(grossServiceTotal * 0.6);
  const netOwnerShare = roundMoney(grossServiceTotal * 0.4 - discountAmount);
  const cashTipKept = parseMoney(cashTip);
  const cardTipPayable = parseMoney(cardTip);

  return {
    grossServiceTotal,
    discount: discountAmount,
    servicePaidTotal: roundMoney(servicePaidTotal),
    netOwnerShare,
    technicianCommission,
    cashTipKept,
    cardTipPayable,
    totalTechnicianCheckPayable: roundMoney(
      technicianCommission + cardTipPayable
    ),
  };
}

function getDefaultCheckoutForm(appointment) {
  const service = appointment ? getService(appointment.serviceId) : null;

  return {
    serviceTotal: String(service?.price || 0),
    discount: "0",
    cashServicePaid: "0",
    cardServicePaid: "0",
    cashTip: "0",
    cardTip: "0",
    tipTechnicianId: appointment?.technicianId || technicians[0]?.id || "",
  };
}

function StatCard({ label, value, icon: Icon, accent }) {
  return (
    <div className="clay-card group rounded-[32px] p-5 transition duration-200 hover:-translate-y-1">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-extrabold text-[var(--clay-muted)]">
            {label}
          </p>
          <h2 className="mt-2 text-3xl font-black tracking-tight text-[var(--clay-text)]">
            {value}
          </h2>
        </div>

        <ClayIconOrb
          icon={Icon}
          tone={accent}
          className="h-12 w-12"
          iconClassName="h-4 w-4"
        />
      </div>
    </div>
  );
}

function WorkspaceTabs({ activeTab, onTabChange }) {
  return (
    <section className="clay-card rounded-[32px] p-2">
      <div
        className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5"
        role="tablist"
        aria-label="Workspace tabs"
      >
        {workspaceTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <ClayButton
              key={tab.id}
              type="button"
              variant={isActive ? "primary" : "soft"}
              role="tab"
              aria-selected={isActive}
              onClick={() => onTabChange(tab.id)}
              className={`min-h-12 w-full rounded-[28px] px-4 py-3 ${
                isActive ? "shadow-[10px_10px_22px_rgba(124,58,237,0.28)]" : ""
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </ClayButton>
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
    confirmed: "border-l-sky-400",
    checked_in: "border-l-emerald-400",
    waiting: "border-l-amber-400",
    in_service: "border-l-violet-500",
    completed: "border-l-slate-300",
    ready_for_checkout: "border-l-amber-500",
    paid: "border-l-pink-500",
    cancelled: "border-l-rose-400",
    no_show: "border-l-amber-500",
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
      className={`clay-card group relative w-full overflow-hidden rounded-[24px] border border-l-8 bg-white/78 p-3 text-left transition-all duration-200 hover:-translate-y-1 active:scale-95 ${
        statusColorMap[appointment.status] || "border-l-slate-200"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-black leading-tight text-[var(--clay-text)]">
            {displayName}
          </h3>

          <p className="mt-1 line-clamp-2 text-xs font-bold text-[var(--clay-muted)]">
            {service?.name}
          </p>

          <div className="mt-2 flex items-center gap-1 text-xs font-bold text-[var(--clay-muted)]">
            <Clock className="h-3 w-3 text-[var(--clay-accent)]" />
            <span>
              {appointment.startTime} - {appointment.endTime}
            </span>
          </div>
        </div>

        <ClayStatusBadge
          tone={statusTone}
          className="shrink-0 px-2 py-0.5 text-[10px]"
        >
          {formatStatus(appointment.status)}
        </ClayStatusBadge>
      </div>

      <div className="mt-3 flex items-center justify-between text-xs">
        <span className="text-base font-black text-[var(--clay-text)]">
          ${service?.price}
        </span>

        <span className="rounded-full bg-violet-100/80 px-2.5 py-1 font-extrabold text-violet-700 shadow-[inset_3px_3px_8px_rgba(185,177,203,0.18),inset_-3px_-3px_8px_rgba(255,255,255,0.75)]">
          View details
        </span>
      </div>

      {displayPhone && (
        <p className="mt-2 flex items-center gap-1 truncate text-xs font-bold text-[var(--clay-muted)]">
          <Phone className="h-3 w-3 text-[var(--clay-sky)]" />
          {displayPhone}
        </p>
      )}

      {appointment.checkedInAt && (
        <p className="mt-2 rounded-[18px] bg-emerald-100/80 px-2 py-1 text-xs font-extrabold text-emerald-700">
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
    <section className="clay-card rounded-[40px] p-6">
      <ClaySectionHeader
        eyebrow="Customer Kiosk"
        title="Customer Check-in"
        description="Customers enter their phone number to check in or join the walk-in queue."
        icon={Phone}
        iconTone="sky"
      />

      <div className="grid gap-3 md:grid-cols-[1fr_auto] md:items-end">
        <ClayField label="Phone Number">
          <input
            value={phoneInput}
            onChange={(event) => setPhoneInput(event.target.value)}
            placeholder="Enter phone number, e.g. 325-555-1234"
            className="clay-input clay-focus text-sm font-bold"
          />
        </ClayField>

        <ClayButton
          type="button"
          variant="primary"
          onClick={onFindAppointment}
          className="min-h-12 px-5"
        >
          Find Appointment
        </ClayButton>
      </div>

      {searchMessage && (
        <p className="clay-pressed mt-4 rounded-[24px] px-4 py-3 text-sm font-bold text-[var(--clay-muted)]">
          {searchMessage}
        </p>
      )}

      {matchedAppointments.length > 0 && (
        <div className="mt-5 rounded-[32px] bg-emerald-100/50 p-4 shadow-[inset_8px_8px_18px_rgba(16,185,129,0.08),inset_-8px_-8px_18px_rgba(255,255,255,0.8)]">
          <p className="text-sm font-black text-emerald-700">
            Appointments Found
          </p>

          <div className="mt-3 space-y-3">
            {matchedAppointments.map(
              ({ appointment, customer, service, technician }) => {
                const isCheckedIn = appointment.status === "checked_in";

                return (
                  <div
                    key={appointment.id}
                    className="clay-card rounded-[28px] bg-white/78 p-4"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <h3 className="text-lg font-black text-[var(--clay-text)]">
                          {customer?.name}
                        </h3>

                        <p className="mt-1 text-sm font-bold text-[var(--clay-muted)]">
                          {service?.name} with {technician?.name}
                        </p>

                        <p className="mt-1 flex items-center gap-1 text-sm font-bold text-[var(--clay-muted)]">
                          <Clock className="h-4 w-4 text-[var(--clay-sky)]" />
                          {appointment.startTime} - {appointment.endTime}
                        </p>
                      </div>

                      <ClayStatusBadge
                        tone={getStatusTone(appointment.status)}
                        className="bg-white/80"
                      >
                        {formatStatus(appointment.status)}
                      </ClayStatusBadge>
                    </div>

                    {appointment.checkedInAt && (
                      <p className="mt-3 rounded-[22px] bg-emerald-100/80 px-3 py-2 text-sm font-extrabold text-emerald-700">
                        Checked in at {appointment.checkedInAt}
                      </p>
                    )}

                    <ClayButton
                      type="button"
                      disabled={isCheckedIn}
                      onClick={() => onCustomerCheckIn(appointment.id)}
                      variant={isCheckedIn ? "soft" : "primary"}
                      className="mt-4 min-h-10 px-4 py-2"
                    >
                      {isCheckedIn ? "Already Checked In" : "Check In Customer"}
                    </ClayButton>
                  </div>
                );
              }
            )}
          </div>
        </div>
      )}

      {searchMessage === "No appointment found for this phone number today." && (
        <div className="mt-5 rounded-[32px] bg-amber-100/60 p-4 shadow-[inset_8px_8px_18px_rgba(245,158,11,0.08),inset_-8px_-8px_18px_rgba(255,255,255,0.82)]">
          <p className="text-sm font-black text-amber-700">
            Walk-in Option
          </p>

          <p className="mt-1 text-sm font-bold text-[var(--clay-muted)]">
            Add this customer to the walk-in queue. A technician can claim them
            when available.
          </p>

          <ClayButton
            type="button"
            variant="amber"
            onClick={onJoinWalkInQueue}
            className="mt-4 min-h-10 px-4 py-2"
          >
            Join Walk-in Queue
          </ClayButton>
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
    <section className="clay-card rounded-[40px] p-6">
      <ClaySectionHeader
        eyebrow="Front Desk"
        title="Walk-in Queue"
        description="Walk-ins wait here until an available tech claims the customer."
        icon={Users}
        iconTone="amber"
        action={
          <ClayStatusBadge tone="amber">
            {walkIns.length} waiting
          </ClayStatusBadge>
        }
      />

      {walkIns.length === 0 ? (
        <div className="clay-pressed rounded-[32px] p-6 text-center text-sm font-extrabold text-[var(--clay-muted)]">
          No walk-ins waiting.
        </div>
      ) : (
        <div className="space-y-3">
          {walkIns.map((walkIn, index) => (
            <div
              key={walkIn.id}
              className="clay-card rounded-[32px] bg-white/70 p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-black text-[var(--clay-text)]">
                    {index + 1}. {walkIn.name}
                  </p>

                  <p className="text-sm font-bold text-[var(--clay-muted)]">
                    Phone: {walkIn.phone}
                  </p>

                  <p className="text-xs font-extrabold text-[var(--clay-muted)]">
                    Checked in at {walkIn.checkedInAt}
                  </p>
                </div>

                <ClayButton
                  type="button"
                  variant="amber"
                  onClick={() => onOpenClaimForm(walkIn)}
                  className="min-h-10 px-3 py-2"
                >
                  Claim
                </ClayButton>
              </div>

              {claimForm.walkInId === walkIn.id && (
                <div className="clay-pressed mt-4 rounded-[32px] p-4">
                  <p className="mb-3 text-sm font-black text-[var(--clay-text)]">
                    Claim walk-in and add to calendar
                  </p>

                  <div className="grid gap-3 md:grid-cols-3">
                    <ClayField label="Tech">
                      <select
                        value={claimForm.technicianId}
                        onChange={(event) =>
                          setClaimForm((current) => ({
                            ...current,
                            technicianId: Number(event.target.value),
                          }))
                        }
                        className="clay-input clay-focus min-h-11 text-sm font-bold"
                      >
                        <option value="">Select tech</option>
                        {technicians.map((tech) => (
                          <option key={tech.id} value={tech.id}>
                            {tech.name}
                          </option>
                        ))}
                      </select>
                    </ClayField>

                    <ClayField label="Service">
                      <select
                        value={claimForm.serviceId}
                        onChange={(event) =>
                          setClaimForm((current) => ({
                            ...current,
                            serviceId: event.target.value,
                          }))
                        }
                        className="clay-input clay-focus min-h-11 text-sm font-bold"
                      >
                        <option value="">Select service</option>
                        {services.slice(0, 12).map((service) => (
                          <option key={service.id} value={service.id}>
                            {service.name} — ${service.price}
                          </option>
                        ))}
                      </select>
                    </ClayField>

                    <ClayField label="Start">
                      <select
                        value={claimForm.startTime}
                        onChange={(event) =>
                          setClaimForm((current) => ({
                            ...current,
                            startTime: event.target.value,
                          }))
                        }
                        className="clay-input clay-focus min-h-11 text-sm font-bold"
                      >
                        <option value="">Start time</option>
                        {timeSlots.map((time) => (
                          <option key={time} value={time}>
                            {time}
                          </option>
                        ))}
                      </select>
                    </ClayField>
                  </div>

                  <div className="mt-4 flex gap-2">
                    <ClayButton
                      type="button"
                      variant="primary"
                      onClick={onSubmitClaim}
                      className="min-h-10 px-4 py-2"
                    >
                      Add to Calendar
                    </ClayButton>

                    <ClayButton
                      type="button"
                      variant="soft"
                      onClick={onCancelClaim}
                      className="min-h-10 px-4 py-2"
                    >
                      Cancel
                    </ClayButton>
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

function CheckoutSummaryItem({ label, value, tone = "violet" }) {
  const tones = {
    violet: "bg-violet-100/70 text-violet-700",
    pink: "bg-pink-100/70 text-pink-700",
    sky: "bg-sky-100/70 text-sky-700",
    emerald: "bg-emerald-100/70 text-emerald-700",
    amber: "bg-amber-100/70 text-amber-700",
    slate: "bg-slate-100/70 text-slate-700",
  };

  return (
    <div className={`rounded-[24px] p-4 ${tones[tone] || tones.violet}`}>
      <p className="text-xs font-extrabold text-[var(--clay-muted)]">
        {label}
      </p>
      <p className="mt-1 text-2xl font-black">{value}</p>
    </div>
  );
}

function CheckoutPanel({
  readyAppointments,
  selectedCheckoutAppointmentId,
  checkoutForm,
  setCheckoutForm,
  checkoutRecords,
  onOpenCheckout,
  onClearCheckout,
  onMarkPaid,
}) {
  const selectedAppointment = readyAppointments.find(
    (appointment) => appointment.id === selectedCheckoutAppointmentId
  );

  const selectedCustomer = selectedAppointment?.customerId
    ? getCustomer(selectedAppointment.customerId)
    : null;

  const selectedService = selectedAppointment
    ? getService(selectedAppointment.serviceId)
    : null;

  const selectedTechnician = selectedAppointment
    ? getTechnician(selectedAppointment.technicianId)
    : null;

  const checkoutTotals = calculateCheckoutTotals(checkoutForm);

  function updateCheckoutField(field, value) {
    setCheckoutForm((currentForm) => ({
      ...currentForm,
      [field]: value,
    }));
  }

  return (
    <section className="clay-card rounded-[40px] p-6">
      <ClaySectionHeader
        eyebrow="Front Desk"
        title="Checkout"
        description="Review ready appointments, collect service payments and tips, then mark the customer paid."
        icon={CreditCard}
        iconTone="emerald"
        action={
          <ClayStatusBadge tone="emerald">
            {checkoutRecords.length} paid records saved
          </ClayStatusBadge>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <div>
          <p className="mb-3 text-sm font-black text-[var(--clay-text)]">
            Ready for Checkout
          </p>

          {readyAppointments.length === 0 ? (
            <div className="clay-pressed rounded-[32px] p-6 text-center text-sm font-extrabold text-[var(--clay-muted)]">
              No appointments are ready for checkout.
            </div>
          ) : (
            <div className="space-y-3">
              {readyAppointments.map((appointment) => {
                const customer = appointment.customerId
                  ? getCustomer(appointment.customerId)
                  : null;
                const service = getService(appointment.serviceId);
                const technician = getTechnician(appointment.technicianId);
                const displayName =
                  customer?.name ||
                  appointment.walkInName ||
                  "Walk-in Customer";
                const displayPhone = customer?.phone || appointment.walkInPhone;
                const isSelected =
                  appointment.id === selectedCheckoutAppointmentId;

                return (
                  <article
                    key={appointment.id}
                    className={`clay-card rounded-[32px] bg-white/72 p-4 transition ${
                      isSelected ? "ring-4 ring-emerald-200/70" : ""
                    }`}
                  >
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <h3 className="text-lg font-black text-[var(--clay-text)]">
                          {displayName}
                        </h3>

                        {displayPhone && (
                          <p className="mt-1 flex items-center gap-2 text-sm font-bold text-[var(--clay-muted)]">
                            <Phone className="h-4 w-4 text-[var(--clay-sky)]" />
                            {displayPhone}
                          </p>
                        )}

                        <p className="mt-2 text-sm font-bold text-[var(--clay-muted)]">
                          {service?.name} with {technician?.name}
                        </p>

                        <p className="mt-1 flex items-center gap-2 text-sm font-bold text-[var(--clay-muted)]">
                          <Clock className="h-4 w-4 text-[var(--clay-accent)]" />
                          {appointment.startTime} - {appointment.endTime}
                        </p>

                        <ClayStatusBadge
                          tone={getStatusTone(appointment.status)}
                          className="mt-3"
                        >
                          {formatStatus(appointment.status)}
                        </ClayStatusBadge>
                      </div>

                      <ClayButton
                        type="button"
                        variant={isSelected ? "emerald" : "sky"}
                        onClick={() => onOpenCheckout(appointment)}
                        className="min-h-11 px-4"
                      >
                        Open Checkout
                      </ClayButton>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        <div>
          {!selectedAppointment ? (
            <div className="clay-pressed flex min-h-[24rem] items-center justify-center rounded-[40px] p-8 text-center">
              <div>
                <ClayIconOrb
                  icon={CreditCard}
                  tone="emerald"
                  className="mx-auto h-16 w-16 rounded-[32px]"
                />
                <p className="mt-4 text-lg font-black text-[var(--clay-text)]">
                  Select a ready appointment
                </p>
                <p className="mt-2 max-w-md text-sm font-bold text-[var(--clay-muted)]">
                  The checkout form will open here with the appointment service
                  price filled in as the default service total.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="clay-card rounded-[32px] bg-white/72 p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="text-sm font-extrabold text-[var(--clay-pink)]">
                      Checking Out
                    </p>
                    <h3 className="mt-1 text-2xl font-black text-[var(--clay-text)]">
                      {selectedCustomer?.name ||
                        selectedAppointment.walkInName ||
                        "Walk-in Customer"}
                    </h3>
                    <p className="mt-1 text-sm font-bold text-[var(--clay-muted)]">
                      {selectedService?.name} with {selectedTechnician?.name}
                    </p>
                  </div>

                  <ClayButton
                    type="button"
                    variant="soft"
                    onClick={onClearCheckout}
                    className="min-h-10 px-4"
                  >
                    Close
                  </ClayButton>
                </div>
              </div>

              <div className="clay-card rounded-[32px] bg-white/72 p-5">
                <p className="mb-4 text-sm font-black text-[var(--clay-text)]">
                  Service Payment
                </p>

                <div className="grid gap-4 md:grid-cols-2">
                  <ClayField label="Service Total">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={checkoutForm.serviceTotal}
                      onChange={(event) =>
                        updateCheckoutField("serviceTotal", event.target.value)
                      }
                      className="clay-input clay-focus text-sm font-bold"
                    />
                  </ClayField>

                  <ClayField label="Discount">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={checkoutForm.discount}
                      onChange={(event) =>
                        updateCheckoutField("discount", event.target.value)
                      }
                      className="clay-input clay-focus text-sm font-bold"
                    />
                  </ClayField>

                  <ClayField label="Cash Service Paid">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={checkoutForm.cashServicePaid}
                      onChange={(event) =>
                        updateCheckoutField(
                          "cashServicePaid",
                          event.target.value
                        )
                      }
                      className="clay-input clay-focus text-sm font-bold"
                    />
                  </ClayField>

                  <ClayField label="Card Service Paid">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={checkoutForm.cardServicePaid}
                      onChange={(event) =>
                        updateCheckoutField(
                          "cardServicePaid",
                          event.target.value
                        )
                      }
                      className="clay-input clay-focus text-sm font-bold"
                    />
                  </ClayField>
                </div>

                <p className="mt-3 rounded-[22px] bg-sky-100/70 px-4 py-3 text-sm font-extrabold text-sky-700">
                  Service payment collected:{" "}
                  {formatMoney(checkoutTotals.servicePaidTotal)}
                </p>
              </div>

              <div className="clay-card rounded-[32px] bg-white/72 p-5">
                <p className="mb-4 text-sm font-black text-[var(--clay-text)]">
                  Tips
                </p>

                <div className="grid gap-4 md:grid-cols-2">
                  <ClayField label="Cash Tip">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={checkoutForm.cashTip}
                      onChange={(event) =>
                        updateCheckoutField("cashTip", event.target.value)
                      }
                      className="clay-input clay-focus text-sm font-bold"
                    />
                  </ClayField>

                  <ClayField label="Card Tip">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={checkoutForm.cardTip}
                      onChange={(event) =>
                        updateCheckoutField("cardTip", event.target.value)
                      }
                      className="clay-input clay-focus text-sm font-bold"
                    />
                  </ClayField>

                  <ClayField label="Tip Assigned Technician" className="md:col-span-2">
                    <select
                      value={checkoutForm.tipTechnicianId}
                      onChange={(event) =>
                        updateCheckoutField(
                          "tipTechnicianId",
                          event.target.value
                        )
                      }
                      className="clay-input clay-focus text-sm font-bold"
                    >
                      {technicians.map((technician) => (
                        <option key={technician.id} value={technician.id}>
                          {technician.name}
                        </option>
                      ))}
                    </select>
                  </ClayField>
                </div>
              </div>

              <div className="clay-card rounded-[32px] bg-white/72 p-5">
                <p className="mb-4 text-sm font-black text-[var(--clay-text)]">
                  Split Summary
                </p>

                <div className="grid gap-3 sm:grid-cols-2">
                  <CheckoutSummaryItem
                    label="Gross Service Total"
                    value={formatMoney(checkoutTotals.grossServiceTotal)}
                    tone="sky"
                  />
                  <CheckoutSummaryItem
                    label="Discount"
                    value={formatMoney(checkoutTotals.discount)}
                    tone="pink"
                  />
                  <CheckoutSummaryItem
                    label="Net Owner Share"
                    value={formatMoney(checkoutTotals.netOwnerShare)}
                    tone="violet"
                  />
                  <CheckoutSummaryItem
                    label="Technician Commission"
                    value={formatMoney(checkoutTotals.technicianCommission)}
                    tone="emerald"
                  />
                  <CheckoutSummaryItem
                    label="Cash Tip Kept"
                    value={formatMoney(checkoutTotals.cashTipKept)}
                    tone="amber"
                  />
                  <CheckoutSummaryItem
                    label="Card Tip Payable"
                    value={formatMoney(checkoutTotals.cardTipPayable)}
                    tone="sky"
                  />
                  <CheckoutSummaryItem
                    label="Total Technician Check Payable"
                    value={formatMoney(
                      checkoutTotals.totalTechnicianCheckPayable
                    )}
                    tone="emerald"
                  />
                </div>

                <ClayButton
                  type="button"
                  variant="paid"
                  onClick={() =>
                    onMarkPaid(
                      selectedAppointment,
                      checkoutForm,
                      checkoutTotals
                    )
                  }
                  className="mt-5 min-h-12 w-full px-5"
                >
                  Mark Paid
                </ClayButton>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function getStatusActions(status) {
  const actions = {
    booked: [
      { label: "Mark Confirmed", nextStatus: "confirmed", variant: "sky" },
      { label: "Check In", nextStatus: "checked_in", variant: "emerald" },
      { label: "Cancel", nextStatus: "cancelled", variant: "danger" },
    ],
    confirmed: [
      { label: "Check In", nextStatus: "checked_in", variant: "emerald" },
      { label: "Cancel", nextStatus: "cancelled", variant: "danger" },
    ],
    checked_in: [
      { label: "Start Service", nextStatus: "in_service", variant: "primary" },
      { label: "Cancel", nextStatus: "cancelled", variant: "danger" },
    ],
    waiting: [
      { label: "Start Service", nextStatus: "in_service", variant: "primary" },
      { label: "Cancel", nextStatus: "cancelled", variant: "danger" },
    ],
    in_service: [
      { label: "Complete Service", nextStatus: "completed", variant: "sky" },
    ],
    completed: [
      {
        label: "Ready for Checkout",
        nextStatus: "ready_for_checkout",
        variant: "amber",
      },
    ],
    ready_for_checkout: [
      { label: "Mark Paid", nextStatus: "paid", variant: "paid" },
    ],
    paid: [{ label: "Paid", disabled: true, variant: "paid" }],
    cancelled: [{ label: "Cancelled", disabled: true, variant: "danger" }],
  };

  return actions[status] || [];
}

function AppointmentDetailsDrawer({ appointment, onClose, onUpdateStatus }) {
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
        className="fixed inset-0 z-30 bg-[#332F3A]/20 backdrop-blur-[2px]"
        onClick={onClose}
      />

      <aside className="clay-glass fixed right-0 top-0 z-40 h-screen w-full max-w-md overflow-y-auto rounded-l-[40px] bg-white/78 shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between rounded-tl-[40px] border-b border-white/70 bg-white/74 p-6 backdrop-blur-xl">
          <div>
            <p className="text-sm font-extrabold text-[var(--clay-pink)]">
              Appointment
            </p>
            <h2 className="mt-1 text-2xl font-black tracking-tight text-[var(--clay-text)]">
              Details
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close appointment details"
            className="clay-focus clay-pressed rounded-full p-3 text-[var(--clay-muted)] transition hover:-translate-y-0.5 hover:text-[var(--clay-text)] active:scale-95"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-5 p-6">
          <div>
            <div className="flex items-center gap-3 text-sm font-extrabold text-[var(--clay-accent)]">
              <ClayIconOrb
                icon={UserRound}
                tone="pink"
                className="h-8 w-8 shadow-none"
                iconClassName="h-3.5 w-3.5"
              />
              <span>Customer</span>
            </div>

            <h3 className="mt-4 text-2xl font-black text-[var(--clay-text)]">
              {displayName}
            </h3>

            {displayPhone && (
              <p className="mt-1 flex items-center gap-2 text-sm font-bold text-[var(--clay-muted)]">
                <Phone className="h-4 w-4 text-[var(--clay-sky)]" />
                {displayPhone}
              </p>
            )}
          </div>

          <div className="clay-card rounded-[28px] bg-white/72 p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-extrabold text-[var(--clay-pink)]">
                  Service
                </p>
                <p className="mt-2 font-black text-[var(--clay-text)]">
                  {service?.name}
                </p>
                <p className="mt-1 text-sm font-bold text-[var(--clay-muted)]">
                  ${service?.price} • {service?.duration} min
                </p>
              </div>

              <ClayIconOrb icon={Scissors} tone="violet" className="h-10 w-10" />
            </div>
          </div>

          <div className="clay-card rounded-[28px] bg-white/72 p-4">
            <p className="text-sm font-extrabold text-[var(--clay-pink)]">
              Appointment
            </p>

            <div className="mt-3 space-y-2 text-sm font-bold text-[var(--clay-muted)]">
              <p>
                <span className="font-black text-[var(--clay-text)]">Time:</span>{" "}
                {appointment.startTime} - {appointment.endTime}
              </p>

              <p>
                <span className="font-black text-[var(--clay-text)]">
                  Technician:
                </span>{" "}
                {technician?.name}
              </p>

              <ClayStatusBadge tone={statusTone}>
                {formatStatus(appointment.status)}
              </ClayStatusBadge>
            </div>
          </div>

          <div>
            <p className="mb-3 text-sm font-black text-[var(--clay-text)]">
              Quick Actions
            </p>

            <div className="clay-pressed grid gap-3 rounded-[28px] p-4 sm:grid-cols-2">
              {getStatusActions(appointment.status).map((action) => (
                <ClayButton
                  key={action.label}
                  type="button"
                  variant={action.variant}
                  disabled={action.disabled}
                  onClick={() =>
                    action.nextStatus &&
                    onUpdateStatus?.(appointment.id, action.nextStatus)
                  }
                  className="min-h-12 w-full px-4 py-3"
                >
                  {action.label}
                </ClayButton>
              ))}
            </div>
          </div>

          {appointment.checkedInAt && (
            <div className="rounded-[24px] bg-emerald-100/80 p-4 text-sm font-extrabold text-emerald-700">
              Checked in at {appointment.checkedInAt}
            </div>
          )}

          {customer && (
            <div>
              <p className="mb-3 text-sm font-black text-[var(--clay-text)]">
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
              <p className="mb-2 text-sm font-black text-[var(--clay-text)]">
                Notes
              </p>

              <p className="clay-pressed rounded-[24px] p-4 text-sm font-bold text-[var(--clay-muted)]">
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
    <div className="clay-pressed flex items-center justify-between rounded-[22px] p-3">
      <span className="text-sm font-bold text-[var(--clay-muted)]">{label}</span>
      <span className="text-sm font-black text-[var(--clay-text)]">{value}</span>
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
  const [checkoutRecords, setCheckoutRecords] = useLocalStorage(
    "glamlab-checkout-records",
    []
  );
  const [activeTab, setActiveTab] = useState("schedule");
  const [isAppointmentModalOpen, setIsAppointmentModalOpen] = useState(false);
  const [selectedAppointmentId, setSelectedAppointmentId] = useState(null);
  const [selectedCheckoutAppointmentId, setSelectedCheckoutAppointmentId] =
    useState(null);
  const [checkoutForm, setCheckoutForm] = useState(getDefaultCheckoutForm(null));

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

  function handleUpdateAppointmentStatus(appointmentId, nextStatus) {
    if (nextStatus === "cancelled") {
      const confirmed = window.confirm(
        "Cancel this appointment? This will update the salon board immediately."
      );

      if (!confirmed) {
        return;
      }
    }

    const now = getCurrentTime();

    function getUpdatedAppointment(appointment) {
      const updatedAppointment = {
        ...appointment,
        status: nextStatus,
      };

      if (nextStatus === "checked_in" && !appointment.checkedInAt) {
        updatedAppointment.checkedInAt = now;
      }

      if (nextStatus === "in_service" && !appointment.startedAt) {
        updatedAppointment.startedAt = now;
      }

      if (nextStatus === "completed" && !appointment.completedAt) {
        updatedAppointment.completedAt = now;
      }

      if (
        nextStatus === "ready_for_checkout" &&
        !appointment.readyForCheckoutAt
      ) {
        updatedAppointment.readyForCheckoutAt = now;
      }

      if (nextStatus === "paid" && !appointment.paidAt) {
        updatedAppointment.paidAt = now;
      }

      return updatedAppointment;
    }

    setAppointmentList((currentAppointments) =>
      currentAppointments.map((appointment) =>
        appointment.id === appointmentId
          ? getUpdatedAppointment(appointment)
          : appointment
      )
    );

    setMatchedAppointments((currentAppointments) =>
      currentAppointments.map((item) =>
        item.appointment.id === appointmentId
          ? {
              ...item,
              appointment: getUpdatedAppointment(item.appointment),
            }
          : item
      )
    );
  }
  
  function handleResetDemoData() {
    const confirmed = window.confirm(
      "Reset all demo data? This will clear new appointments, walk-ins, ticket items, and checkout records."
    );

    if (!confirmed) {
      return;
    }

    setAppointmentList(initialAppointments);
    setWalkIns([]);
    setTicketLineItems([]);
    setTicketStatus("draft");
    setCheckoutRecords([]);
    setMatchedAppointments([]);
    setSelectedAppointmentId(null);
    setSelectedCheckoutAppointmentId(null);
    setCheckoutForm(getDefaultCheckoutForm(null));
  }

  function handleSubmitTicket() {
    if (ticketLineItems.length === 0) {
      alert("Please add at least one service before submitting the ticket.");
      return;
    }

    setTicketStatus("ready_for_checkout");
  }

  function handleOpenCheckout(appointment) {
    setSelectedCheckoutAppointmentId(appointment.id);
    setCheckoutForm(getDefaultCheckoutForm(appointment));
  }

  function handleClearCheckout() {
    setSelectedCheckoutAppointmentId(null);
    setCheckoutForm(getDefaultCheckoutForm(null));
  }

  function handleMarkAppointmentPaid(appointment, form, totals) {
    const customer = appointment.customerId
      ? getCustomer(appointment.customerId)
      : null;
    const service = getService(appointment.serviceId);
    const technician = getTechnician(appointment.technicianId);
    const tipTechnician = getTechnician(Number(form.tipTechnicianId));
    const paidAt = getCurrentTime();

    const checkoutRecord = {
      id: Date.now(),
      appointmentId: appointment.id,
      customerName:
        customer?.name || appointment.walkInName || "Walk-in Customer",
      customerPhone: customer?.phone || appointment.walkInPhone || "",
      serviceId: appointment.serviceId,
      serviceName: service?.name || "",
      technicianId: appointment.technicianId,
      technicianName: technician?.name || "",
      tipTechnicianId: Number(form.tipTechnicianId),
      tipTechnicianName: tipTechnician?.name || "",
      serviceTotal: parseMoney(form.serviceTotal),
      discount: parseMoney(form.discount),
      cashServicePaid: parseMoney(form.cashServicePaid),
      cardServicePaid: parseMoney(form.cardServicePaid),
      cashTip: parseMoney(form.cashTip),
      cardTip: parseMoney(form.cardTip),
      totals,
      paidAt,
    };

    setCheckoutRecords((currentRecords) => [
      ...currentRecords,
      checkoutRecord,
    ]);
    handleUpdateAppointmentStatus(appointment.id, "paid");
    handleClearCheckout();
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

  const readyCheckoutAppointments = appointmentList.filter(
    (appointment) => appointment.status === "ready_for_checkout"
  );

  return (
    <div className="clay-app relative min-h-screen overflow-hidden text-[var(--clay-text)]">
      <span className="clay-blob left-[-6rem] top-20 h-72 w-72 bg-pink-300/35" />
      <span className="clay-blob right-[-5rem] top-10 h-80 w-80 bg-sky-300/35" />
      <span className="clay-blob bottom-[-7rem] left-1/3 h-96 w-96 bg-violet-300/30" />

      <header className="sticky top-0 z-20 px-4 pt-4">
        <div className="clay-glass mx-auto flex max-w-7xl flex-col gap-4 rounded-[40px] px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <ClayIconOrb icon={Scissors} tone="pink" className="h-14 w-14" />

            <div className="min-w-0">
              <p className="text-sm font-extrabold text-[var(--clay-muted)]">
                Today&apos;s Salon Flow
              </p>

              <h1 className="mt-0.5 text-3xl font-black tracking-tight text-[var(--clay-text)] sm:text-4xl">
                GlamLab
              </h1>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <ClayButton
              type="button"
              variant="soft"
              onClick={handleResetDemoData}
              className="min-h-11 px-4"
            >
              Reset Demo
            </ClayButton>

            <ClayButton
              type="button"
              variant="primary"
              onClick={() => setIsAppointmentModalOpen(true)}
              className="min-h-11 px-4"
            >
              <Plus className="h-4 w-4" />
              New Appointment
            </ClayButton>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-7xl space-y-6 px-6 py-6">
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <StatCard
            label="Today’s Appointments"
            value={appointmentList.length}
            icon={CalendarDays}
            accent="sky"
          />

          <StatCard
            label="Expected Revenue"
            value={`$${expectedRevenue}`}
            icon={DollarSign}
            accent="emerald"
          />

          <StatCard
            label="Checked In"
            value={checkedInCount}
            icon={CheckCircle2}
            accent="emerald"
          />

          <StatCard
            label="In Service"
            value={inServiceCount}
            icon={Scissors}
            accent="violet"
          />

          <StatCard
            label="Walk-ins Waiting"
            value={walkIns.length}
            icon={Users}
            accent="amber"
          />
        </section>

        <WorkspaceTabs activeTab={activeTab} onTabChange={setActiveTab} />

        {activeTab === "schedule" && (
          <section className="clay-card rounded-[40px] p-6">
            <ClaySectionHeader
              eyebrow="Schedule"
              title="Appointment Board"
              description="Track appointments, walk-ins, technicians, and live service status in one readable day view."
              icon={ClipboardList}
              iconTone="violet"
              action={
                <ClayStatusBadge
                  tone="emerald"
                >
                  Live Day View
                </ClayStatusBadge>
              }
            />

            <div className="clay-pressed overflow-x-auto rounded-[32px] p-3">
              <div className="grid min-w-[980px] grid-cols-[82px_repeat(4,1fr)] gap-2">
                <div className="clay-card rounded-[24px] bg-white/78 p-3 text-center text-xs font-black text-[var(--clay-muted)]">
                  Time
                </div>

                {technicians.map((tech) => (
                  <div
                    key={tech.id}
                    className="rounded-[24px] bg-gradient-to-br from-white/90 to-violet-50/85 p-3 shadow-[10px_10px_24px_rgba(160,150,180,0.18),-8px_-8px_18px_rgba(255,255,255,0.8)]"
                  >
                    <p className="text-sm font-black leading-tight text-[var(--clay-text)]">
                      {tech.name}
                    </p>

                    <p className="mt-1 text-xs font-bold text-[var(--clay-muted)]">
                      {tech.skills.slice(0, 2).join(" • ")}
                    </p>
                  </div>
                ))}

                {timeSlots.map((time) => (
                  <div key={time} className="contents">
                    <div className="clay-card flex items-center justify-center rounded-[24px] bg-white/78 p-3 text-xs font-black text-[var(--clay-muted)]">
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
                          className="min-h-[145px] rounded-[28px] bg-white/48 p-2 shadow-[inset_7px_7px_16px_rgba(185,177,203,0.26),inset_-7px_-7px_16px_rgba(255,255,255,0.8)]"
                        >
                          {appointment ? (
                            <AppointmentCard
                              appointment={appointment}
                              onClick={() =>
                                setSelectedAppointmentId(appointment.id)
                              }
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center rounded-[24px] text-xs font-extrabold text-[#635F69]/60">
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

        {activeTab === "checkout" && (
          <CheckoutPanel
            readyAppointments={readyCheckoutAppointments}
            selectedCheckoutAppointmentId={selectedCheckoutAppointmentId}
            checkoutForm={checkoutForm}
            setCheckoutForm={setCheckoutForm}
            checkoutRecords={checkoutRecords}
            onOpenCheckout={handleOpenCheckout}
            onClearCheckout={handleClearCheckout}
            onMarkPaid={handleMarkAppointmentPaid}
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
        onUpdateStatus={handleUpdateAppointmentStatus}
      />
    </div>
  );
}

export default App;
