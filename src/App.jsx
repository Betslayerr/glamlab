import { useState } from "react";
import { useLocalStorage } from "./hooks/useLocalStorage";
import {
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock,
  CreditCard,
  DollarSign,
  Gift,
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
  { id: "customers", label: "Customers", icon: Users },
  { id: "service-ticket", label: "Service Ticket", icon: ReceiptText },
  { id: "checkout", label: "Checkout", icon: CreditCard },
  { id: "gift-cards", label: "Gift Cards", icon: Gift },
  { id: "staff", label: "Staff Management", icon: UserRound },
  { id: "money", label: "Money", icon: WalletCards },
  { id: "reports", label: "Reports", icon: ClipboardList },
  { id: "my-schedule", label: "My Schedule", icon: CalendarDays },
  { id: "current-customer", label: "Current Customer", icon: UserRound },
  { id: "my-tickets", label: "My Tickets", icon: ReceiptText },
  { id: "my-payout", label: "My Payout", icon: WalletCards },
];

const roleOptions = [
  { id: "owner", label: "Owner" },
  { id: "front_desk", label: "Front Desk" },
  { id: "technician", label: "Technician" },
  { id: "kiosk", label: "Kiosk" },
];

const workspaceTabsByRole = {
  owner: [
    "schedule",
    "check-in",
    "customers",
    "service-ticket",
    "checkout",
    "gift-cards",
    "staff",
    "money",
    "reports",
  ],
  front_desk: [
    "schedule",
    "check-in",
    "customers",
    "service-ticket",
    "checkout",
    "gift-cards",
  ],
  technician: ["my-schedule", "current-customer", "my-tickets", "my-payout"],
  kiosk: [],
};

const workspaceTabLabelOverridesByRole = {
  front_desk: {
    "service-ticket": "Tickets",
  },
};

const staffRoleOptions = [
  { id: "owner", label: "Owner" },
  { id: "manager", label: "Manager" },
  { id: "front_desk", label: "Front Desk" },
  { id: "technician", label: "Technician" },
];

const rolePermissionSummary = [
  {
    role: "Owner",
    access: "All dashboards, reports, staff controls",
    tone: "violet",
  },
  {
    role: "Manager",
    access: "Operations and limited reports",
    tone: "sky",
  },
  {
    role: "Front Desk",
    access: "Schedule, check-in, tickets, checkout, gift cards, customers",
    tone: "emerald",
  },
  {
    role: "Technician",
    access: "Own schedule, own tickets, own payout",
    tone: "pink",
  },
  {
    role: "Kiosk",
    access: "Customer self check-in only",
    tone: "amber",
  },
];

function getInitialStaffProfiles() {
  return technicians.map((technician) => ({
    id: technician.id,
    name: technician.name,
    role: "technician",
    active: true,
    skills: technician.skills,
    commissionRate: 0.6,
    pinCode: "",
    notes: "",
  }));
}

function getTabsForRole(role) {
  const tabIds = workspaceTabsByRole[role] || workspaceTabsByRole.owner;
  const labelOverrides = workspaceTabLabelOverridesByRole[role] || {};

  return tabIds
    .map((tabId) => workspaceTabs.find((tab) => tab.id === tabId))
    .map((tab) =>
      tab ? { ...tab, label: labelOverrides[tab.id] || tab.label } : tab
    )
    .filter(Boolean);
}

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
    active: "emerald",
    depleted: "muted",
    voided: "rose",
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

function getDisplayTimestamp() {
  return new Date().toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function generateGiftCardCode(existingCards = []) {
  const existingCodes = new Set(
    existingCards.map((card) => String(card.code).toUpperCase())
  );
  let code;

  do {
    code = `GLAM-${Math.floor(100000 + Math.random() * 900000)}`;
  } while (existingCodes.has(code));

  return code;
}

function getDemoId(prefix) {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
}

function createGiftCardTransaction(giftCardId, type, amount, note) {
  return {
    id: getDemoId("gift-card-transaction"),
    giftCardId,
    type,
    amount: roundMoney(amount),
    note,
    createdAt: getDisplayTimestamp(),
  };
}

function getCustomerAppointments(customerId, appointmentList) {
  return appointmentList
    .filter((appointment) => appointment.customerId === Number(customerId))
    .slice()
    .sort((first, second) => {
      const firstId = Number(first.id) || 0;
      const secondId = Number(second.id) || 0;

      if (firstId !== secondId) {
        return secondId - firstId;
      }

      return getAppointmentSortValue(second) - getAppointmentSortValue(first);
    });
}

function getAppointmentVisitLabel(appointment) {
  if (!appointment) {
    return "No visits yet";
  }

  return `${appointment.date || "Today"} • ${appointment.startTime}`;
}

function getMostFrequentTechnicianId(appointments) {
  const technicianCounts = appointments.reduce((counts, appointment) => {
    const technicianId = appointment.technicianId;

    if (!technicianId) {
      return counts;
    }

    return {
      ...counts,
      [technicianId]: (counts[technicianId] || 0) + 1,
    };
  }, {});

  return Object.entries(technicianCounts).sort((first, second) => {
    if (second[1] !== first[1]) {
      return second[1] - first[1];
    }

    return Number(first[0]) - Number(second[0]);
  })[0]?.[0];
}

function getAppointmentServiceValue(appointment) {
  return parseMoney(getService(appointment.serviceId)?.price);
}

function getCheckoutTechnicianCommission(record) {
  if (record.totals && "technicianCommission" in record.totals) {
    return parseMoney(record.totals.technicianCommission);
  }

  return roundMoney(parseMoney(record.serviceTotal) * 0.6);
}

function getCheckoutOwnerNetShare(record) {
  if (record.totals && "netOwnerShare" in record.totals) {
    return parseMoney(record.totals.netOwnerShare);
  }

  return roundMoney(
    parseMoney(record.serviceTotal) * 0.4 - parseMoney(record.discount)
  );
}

function calculateDailyCloseout({
  appointmentList,
  checkoutRecords,
  giftCardTransactions,
}) {
  const paidAppointments = appointmentList.filter(
    (appointment) => appointment.status === "paid"
  );
  const unpaidAppointments = appointmentList.filter(
    (appointment) =>
      appointment.status !== "paid" && appointment.status !== "cancelled"
  );
  const completedNotPaidAppointments = appointmentList.filter(
    (appointment) => appointment.status === "completed"
  );
  const readyForCheckoutAppointments = appointmentList.filter(
    (appointment) => appointment.status === "ready_for_checkout"
  );
  const attentionAppointments = appointmentList.filter((appointment) =>
    ["completed", "ready_for_checkout"].includes(appointment.status)
  );
  const hasCheckoutRecords = checkoutRecords.length > 0;
  const fallbackPaidServiceValue = paidAppointments.reduce(
    (total, appointment) => total + getAppointmentServiceValue(appointment),
    0
  );
  const checkoutServiceTotal = checkoutRecords.reduce(
    (total, record) => total + parseMoney(record.serviceTotal),
    0
  );
  const grossServiceRevenue = hasCheckoutRecords
    ? checkoutServiceTotal
    : fallbackPaidServiceValue;
  const cashServiceCollected = checkoutRecords.reduce(
    (total, record) => total + parseMoney(record.cashServicePaid),
    0
  );
  const cardServiceCollected = checkoutRecords.reduce(
    (total, record) => total + parseMoney(record.cardServicePaid),
    0
  );
  const cashTipsRecorded = checkoutRecords.reduce(
    (total, record) => total + parseMoney(record.cashTip),
    0
  );
  const cardTipsPayable = checkoutRecords.reduce(
    (total, record) => total + parseMoney(record.cardTip),
    0
  );
  const technicianCommissionPayable = hasCheckoutRecords
    ? checkoutRecords.reduce(
        (total, record) => total + getCheckoutTechnicianCommission(record),
        0
      )
    : roundMoney(fallbackPaidServiceValue * 0.6);
  const estimatedOwnerNetShare = hasCheckoutRecords
    ? checkoutRecords.reduce(
        (total, record) => total + getCheckoutOwnerNetShare(record),
        0
      )
    : roundMoney(fallbackPaidServiceValue * 0.4);
  const giftCardCreatedAmount = giftCardTransactions
    .filter((transaction) => transaction.type === "create")
    .reduce((total, transaction) => total + parseMoney(transaction.amount), 0);
  const giftCardRedeemedAmount = giftCardTransactions
    .filter((transaction) => transaction.type === "redeem")
    .reduce((total, transaction) => total + parseMoney(transaction.amount), 0);

  return {
    totalAppointments: appointmentList.length,
    paidAppointments: paidAppointments.length,
    unpaidAppointments: unpaidAppointments.length,
    completedNotPaidAppointments: completedNotPaidAppointments.length,
    readyForCheckoutAppointments: readyForCheckoutAppointments.length,
    grossServiceRevenue: roundMoney(grossServiceRevenue),
    cashServiceCollected: roundMoney(cashServiceCollected),
    cardServiceCollected: roundMoney(cardServiceCollected),
    cashTipsRecorded: roundMoney(cashTipsRecorded),
    cardTipsPayable: roundMoney(cardTipsPayable),
    technicianCommissionPayable: roundMoney(technicianCommissionPayable),
    estimatedOwnerNetShare: roundMoney(estimatedOwnerNetShare),
    giftCardCreatedAmount: roundMoney(giftCardCreatedAmount),
    giftCardRedeemedAmount: roundMoney(giftCardRedeemedAmount),
    attentionAppointments,
    sourceLabel: hasCheckoutRecords
      ? "Using checkout records"
      : "Using appointment price fallback",
  };
}

function buildCloseoutSummaryText(closeout) {
  const attentionLines =
    closeout.attentionAppointments.length === 0
      ? "None"
      : closeout.attentionAppointments
          .map((appointment) => {
            const customer = appointment.customerId
              ? getCustomer(appointment.customerId)
              : null;
            const service = getService(appointment.serviceId);

            return `- ${
              customer?.name || appointment.walkInName || "Walk-in Customer"
            }: ${service?.name || "Service"} at ${appointment.startTime} (${formatStatus(
              appointment.status
            )})`;
          })
          .join("\n");

  return [
    "GlamLab Daily Closeout",
    closeout.sourceLabel,
    `Total appointments: ${closeout.totalAppointments}`,
    `Paid appointments: ${closeout.paidAppointments}`,
    `Unpaid appointments: ${closeout.unpaidAppointments}`,
    `Completed not paid: ${closeout.completedNotPaidAppointments}`,
    `Ready for checkout: ${closeout.readyForCheckoutAppointments}`,
    `Gross service revenue: ${formatMoney(closeout.grossServiceRevenue)}`,
    `Cash service collected: ${formatMoney(closeout.cashServiceCollected)}`,
    `Card service collected: ${formatMoney(closeout.cardServiceCollected)}`,
    `Cash tips recorded: ${formatMoney(closeout.cashTipsRecorded)}`,
    `Card tips payable: ${formatMoney(closeout.cardTipsPayable)}`,
    `Technician commission payable: ${formatMoney(
      closeout.technicianCommissionPayable
    )}`,
    `Estimated owner net share: ${formatMoney(closeout.estimatedOwnerNetShare)}`,
    `Gift cards created: ${formatMoney(closeout.giftCardCreatedAmount)}`,
    `Gift cards redeemed: ${formatMoney(closeout.giftCardRedeemedAmount)}`,
    "Needs attention:",
    attentionLines,
  ].join("\n");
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

function getAppointmentSortValue(appointment) {
  return Number(appointment.startTime?.replace(":", "")) || 0;
}

function getCurrentTechnicianAppointment(appointments) {
  const statusPriority = [
    "in_service",
    "checked_in",
    "completed",
    "confirmed",
    "booked",
  ];

  for (const status of statusPriority) {
    const match = appointments
      .filter((appointment) => appointment.status === status)
      .sort((first, second) => {
        if (status === "confirmed" || status === "booked") {
          return (
            getAppointmentSortValue(first) - getAppointmentSortValue(second)
          );
        }

        return (
          getAppointmentSortValue(second) - getAppointmentSortValue(first)
        );
      })[0];

    if (match) {
      return match;
    }
  }

  return null;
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

function RoleSwitcher({ currentRole, onRoleChange }) {
  return (
    <div className="clay-pressed grid gap-1 rounded-[28px] p-1 sm:grid-cols-4">
      {roleOptions.map((role) => {
        const isActive = currentRole === role.id;

        return (
          <button
            key={role.id}
            type="button"
            onClick={() => onRoleChange(role.id)}
            className={`clay-focus rounded-[22px] px-3 py-2 text-sm font-extrabold transition active:scale-95 ${
              isActive
                ? "bg-gradient-to-br from-[#8B5CF6] to-[#7C3AED] text-white shadow-[8px_8px_18px_rgba(124,58,237,0.22)]"
                : "text-[var(--clay-muted)] hover:bg-white/60 hover:text-[var(--clay-text)]"
            }`}
          >
            {role.label}
          </button>
        );
      })}
    </div>
  );
}

function WorkspaceTabs({ tabs, activeTab, onTabChange }) {
  return (
    <section className="clay-card rounded-[32px] p-2">
      <div
        className="grid gap-2 [grid-template-columns:repeat(auto-fit,minmax(10rem,1fr))]"
        role="tablist"
        aria-label="Workspace tabs"
      >
        {tabs.map((tab) => {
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

function FrontDeskWorkflowBanner({ walkInCount, readyCheckoutCount }) {
  return (
    <section className="clay-card overflow-hidden rounded-[36px] bg-white/72 p-5">
      <div className="grid gap-4 lg:grid-cols-[1fr_auto] lg:items-center">
        <div className="flex items-start gap-4">
          <ClayIconOrb icon={ClipboardList} tone="sky" className="h-12 w-12" />

          <div>
            <p className="text-sm font-extrabold text-[var(--clay-accent)]">
              Front Desk POS
            </p>
            <h2 className="mt-1 text-2xl font-black text-[var(--clay-text)]">
              Front Desk Flow: Schedule → Check In → Ticket → Checkout
            </h2>
            <p className="mt-1 text-sm font-bold text-[var(--clay-muted)]">
              Daily operations only: appointments, arrivals, tickets, and
              customer payment.
            </p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="clay-pressed rounded-[28px] px-5 py-4">
            <p className="text-xs font-extrabold text-[var(--clay-muted)]">
              Walk-in Queue
            </p>
            <p className="mt-1 text-2xl font-black text-[var(--clay-text)]">
              {walkInCount}
            </p>
          </div>

          <div className="clay-pressed rounded-[28px] px-5 py-4">
            <p className="text-xs font-extrabold text-[var(--clay-muted)]">
              Ready Checkout
            </p>
            <p className="mt-1 text-2xl font-black text-[var(--clay-text)]">
              {readyCheckoutCount}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function FrontDeskQueueBanner({ count }) {
  return (
    <section className="clay-card rounded-[32px] bg-amber-50/70 p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <ClayIconOrb icon={Users} tone="amber" className="h-10 w-10" />
          <div>
            <p className="text-sm font-black text-[var(--clay-text)]">
              Walk-in queue count
            </p>
            <p className="text-sm font-bold text-[var(--clay-muted)]">
              Keep this visible while checking in guests.
            </p>
          </div>
        </div>

        <ClayStatusBadge tone="amber" className="text-sm">
          {count} waiting
        </ClayStatusBadge>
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

function KioskCheckInApp({
  phoneInput,
  setPhoneInput,
  matchedAppointments,
  searchMessage,
  successMessage,
  onFindAppointment,
  onCustomerCheckIn,
  onJoinWalkInQueue,
  onStartOver,
}) {
  const canJoinWalkIn =
    searchMessage === "No appointment found for this phone number today." ||
    searchMessage.startsWith("No customer found");
  const showStartOver =
    Boolean(phoneInput) ||
    matchedAppointments.length > 0 ||
    Boolean(searchMessage) ||
    Boolean(successMessage);

  return (
    <section className="flex flex-1 items-center justify-center py-8">
      <div className="w-full max-w-4xl">
        <div className="mb-7 text-center">
          <ClayIconOrb
            icon={Scissors}
            tone="pink"
            className="mx-auto h-20 w-20 rounded-[36px]"
            iconClassName="h-8 w-8"
          />
          <h1 className="mt-5 text-5xl font-black tracking-tight text-[var(--clay-text)] md:text-6xl">
            GlamLab
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-xl font-extrabold text-[var(--clay-muted)]">
            Welcome in. Check in with your phone number, or join the walk-in
            list.
          </p>
        </div>

        <div className="clay-card rounded-[48px] bg-white/74 p-6 shadow-[22px_22px_44px_rgba(160,150,180,0.18),-14px_-14px_28px_rgba(255,255,255,0.88)] sm:p-8 md:p-10">
          {successMessage ? (
            <div className="text-center">
              <ClayIconOrb
                icon={CheckCircle2}
                tone="emerald"
                className="mx-auto h-20 w-20 rounded-[36px]"
                iconClassName="h-9 w-9"
              />
              <h2 className="mt-6 text-4xl font-black text-[var(--clay-text)]">
                All set
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-2xl font-black leading-snug text-emerald-700">
                {successMessage}
              </p>
              <ClayButton
                type="button"
                variant="primary"
                onClick={onStartOver}
                className="mt-8 min-h-16 rounded-[32px] px-8 text-lg"
              >
                Start Over
              </ClayButton>
            </div>
          ) : (
            <>
              <div className="grid gap-4 lg:grid-cols-[1fr_auto] lg:items-end">
                <ClayField label="Phone Number">
                  <input
                    type="tel"
                    inputMode="tel"
                    value={phoneInput}
                    onChange={(event) => setPhoneInput(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        onFindAppointment();
                      }
                    }}
                    placeholder="Enter your phone number"
                    className="clay-input clay-focus min-h-16 rounded-[32px] px-6 text-2xl font-black tracking-wide"
                  />
                </ClayField>

                <ClayButton
                  type="button"
                  variant="primary"
                  onClick={onFindAppointment}
                  className="min-h-16 rounded-[32px] px-8 text-lg"
                >
                  Find Appointment
                </ClayButton>
              </div>

              {searchMessage && !canJoinWalkIn && (
                <div className="clay-pressed mt-5 rounded-[30px] px-5 py-4 text-center text-base font-extrabold text-[var(--clay-muted)]">
                  {searchMessage}
                </div>
              )}

              {matchedAppointments.length > 0 && (
                <div className="mt-7 rounded-[40px] bg-emerald-100/50 p-5 shadow-[inset_10px_10px_22px_rgba(16,185,129,0.08),inset_-10px_-10px_22px_rgba(255,255,255,0.82)]">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-lg font-black text-emerald-700">
                        We found your appointment
                      </p>
                      <p className="text-sm font-bold text-[var(--clay-muted)]">
                        If you have more than one, choose the right service.
                      </p>
                    </div>

                    <ClayStatusBadge tone="emerald" className="text-sm">
                      {matchedAppointments.length} found
                    </ClayStatusBadge>
                  </div>

                  <div className="mt-5 grid gap-4 md:grid-cols-2">
                    {matchedAppointments.map(
                      ({ appointment, service, technician }, index) => {
                        const isCheckedIn =
                          appointment.status === "checked_in";

                        return (
                          <article
                            key={appointment.id}
                            className="clay-card rounded-[36px] bg-white/80 p-5"
                          >
                            <div className="flex items-start justify-between gap-4">
                              <div>
                                <p className="text-sm font-extrabold text-[var(--clay-accent)]">
                                  Appointment {index + 1}
                                </p>
                                <h3 className="mt-1 text-2xl font-black text-[var(--clay-text)]">
                                  {service?.name}
                                </h3>
                              </div>

                              <ClayStatusBadge
                                tone={getStatusTone(appointment.status)}
                              >
                                {formatStatus(appointment.status)}
                              </ClayStatusBadge>
                            </div>

                            <div className="mt-5 space-y-2 text-base font-extrabold text-[var(--clay-muted)]">
                              <p>
                                With{" "}
                                <span className="text-[var(--clay-text)]">
                                  {technician?.name}
                                </span>
                              </p>
                              <p className="flex items-center gap-2">
                                <Clock className="h-5 w-5 text-[var(--clay-sky)]" />
                                {appointment.startTime} - {appointment.endTime}
                              </p>
                            </div>

                            <ClayButton
                              type="button"
                              disabled={isCheckedIn}
                              variant={isCheckedIn ? "soft" : "emerald"}
                              onClick={() =>
                                onCustomerCheckIn(appointment.id)
                              }
                              className="mt-6 min-h-14 w-full rounded-[30px] text-base"
                            >
                              {isCheckedIn
                                ? "Already Checked In"
                                : "Check In"}
                            </ClayButton>
                          </article>
                        );
                      }
                    )}
                  </div>
                </div>
              )}

              {canJoinWalkIn && (
                <div className="mt-7 rounded-[40px] bg-amber-100/60 p-6 text-center shadow-[inset_10px_10px_22px_rgba(245,158,11,0.08),inset_-10px_-10px_22px_rgba(255,255,255,0.82)]">
                  <p className="text-2xl font-black text-amber-700">
                    We didn&apos;t find an active appointment for that phone
                    number.
                  </p>
                  <p className="mx-auto mt-2 max-w-xl text-base font-bold text-[var(--clay-muted)]">
                    You can join the walk-in list and the front desk will call
                    you when a technician is ready.
                  </p>

                  <ClayButton
                    type="button"
                    variant="amber"
                    onClick={onJoinWalkInQueue}
                    className="mt-6 min-h-16 rounded-[32px] px-8 text-lg"
                  >
                    Join Walk-in Queue
                  </ClayButton>
                </div>
              )}

              {showStartOver && (
                <div className="mt-6 text-center">
                  <ClayButton
                    type="button"
                    variant="soft"
                    onClick={onStartOver}
                    className="min-h-12 rounded-[28px] px-6"
                  >
                    Start Over
                  </ClayButton>
                </div>
              )}
            </>
          )}
        </div>
      </div>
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

function FrontDeskTicketsPanel({
  appointments,
  lineItems,
  setLineItems,
  ticketStatus,
  onSubmitTicket,
  onSelectAppointment,
}) {
  return (
    <div className="space-y-6">
      <section className="clay-card rounded-[40px] p-6">
        <ClaySectionHeader
          eyebrow="Front Desk"
          title="Tickets"
          description="Build or review service tickets for customers who are in service, completed, or ready for checkout."
          icon={ReceiptText}
          iconTone="pink"
          action={
            <ClayStatusBadge tone="pink">
              {appointments.length} ticket-ready
            </ClayStatusBadge>
          }
        />

        {appointments.length === 0 ? (
          <div className="clay-pressed rounded-[32px] p-6 text-center text-sm font-extrabold text-[var(--clay-muted)]">
            In-service and completed appointments will appear here.
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-3">
            {appointments.map((appointment) => {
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

              return (
                <article
                  key={appointment.id}
                  className="clay-card rounded-[32px] bg-white/72 p-5"
                >
                  <div className="flex items-start justify-between gap-3">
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
                    </div>

                    <ClayStatusBadge tone={getStatusTone(appointment.status)}>
                      {formatStatus(appointment.status)}
                    </ClayStatusBadge>
                  </div>

                  <p className="mt-4 text-sm font-black text-[var(--clay-text)]">
                    {service?.name}
                  </p>
                  <p className="mt-1 text-sm font-bold text-[var(--clay-muted)]">
                    {technician?.name} • {appointment.startTime} -{" "}
                    {appointment.endTime}
                  </p>

                  <ClayButton
                    type="button"
                    variant="soft"
                    onClick={() => onSelectAppointment(appointment.id)}
                    className="mt-4 min-h-10 px-4"
                  >
                    Open Details
                  </ClayButton>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <ServiceTicketBuilder
        lineItems={lineItems}
        setLineItems={setLineItems}
        ticketStatus={ticketStatus}
        onSubmitTicket={onSubmitTicket}
      />
    </div>
  );
}

function StaffManagementPanel({ staffProfiles, setStaffProfiles }) {
  const firstStaff = staffProfiles[0];
  const emptyStaffForm = {
    name: "",
    role: "technician",
    active: true,
    skills: "",
    commissionRate: "0.6",
    pinCode: "",
    notes: "",
  };
  const [selectedStaffId, setSelectedStaffId] = useState(firstStaff?.id || null);
  const [editForm, setEditForm] = useState(() =>
    firstStaff
      ? {
          name: firstStaff.name,
          role: firstStaff.role,
          active: firstStaff.active,
          skills: firstStaff.skills.join(", "),
          commissionRate: String(firstStaff.commissionRate),
          pinCode: firstStaff.pinCode,
          notes: firstStaff.notes,
        }
      : emptyStaffForm
  );
  const [addForm, setAddForm] = useState({
    name: "",
    role: "technician",
    skills: "",
    commissionRate: "0.6",
    pinCode: "",
  });
  const [staffMessage, setStaffMessage] = useState("");

  const selectedStaff =
    staffProfiles.find(
      (profile) => String(profile.id) === String(selectedStaffId)
    ) || firstStaff;
  const activeStaffCount = staffProfiles.filter((profile) => profile.active).length;

  function getEditFormForStaff(staff) {
    if (!staff) {
      return emptyStaffForm;
    }

    return {
      name: staff.name,
      role: staff.role,
      active: staff.active,
      skills: staff.skills.join(", "),
      commissionRate: String(staff.commissionRate),
      pinCode: staff.pinCode,
      notes: staff.notes,
    };
  }

  function parseSkills(value) {
    return value
      .split(",")
      .map((skill) => skill.trim())
      .filter(Boolean);
  }

  function updateEditForm(field, value) {
    setEditForm((currentForm) => ({
      ...currentForm,
      [field]: value,
    }));
  }

  function updateAddForm(field, value) {
    setAddForm((currentForm) => ({
      ...currentForm,
      [field]: value,
    }));
  }

  function handleSelectStaff(staffId) {
    const nextStaff = staffProfiles.find(
      (profile) => String(profile.id) === String(staffId)
    );

    setSelectedStaffId(staffId);
    setEditForm(getEditFormForStaff(nextStaff));
    setStaffMessage("");
  }

  function handleSaveStaffProfile(event) {
    event.preventDefault();

    if (!selectedStaff) {
      return;
    }

    const name = editForm.name.trim();
    const commissionRate = parseMoney(editForm.commissionRate);

    if (!name) {
      alert("Please enter a staff name.");
      return;
    }

    if (commissionRate < 0 || commissionRate > 1) {
      alert("Commission rate must be between 0 and 1.");
      return;
    }

    setStaffProfiles((currentProfiles) =>
      currentProfiles.map((profile) =>
        String(profile.id) === String(selectedStaff.id)
          ? {
              ...profile,
              name,
              role: editForm.role,
              active: editForm.active,
              skills: parseSkills(editForm.skills),
              commissionRate,
              pinCode: editForm.pinCode.trim(),
              notes: editForm.notes,
            }
          : profile
      )
    );
    setStaffMessage(`${name} updated.`);
  }

  function handleAddStaff(event) {
    event.preventDefault();

    const name = addForm.name.trim();
    const commissionRate = parseMoney(addForm.commissionRate || 0);

    if (!name) {
      alert("Please enter a staff name.");
      return;
    }

    if (commissionRate < 0 || commissionRate > 1) {
      alert("Commission rate must be between 0 and 1.");
      return;
    }

    const newStaff = {
      id: getDemoId("staff"),
      name,
      role: addForm.role,
      active: true,
      skills: parseSkills(addForm.skills),
      commissionRate,
      pinCode: addForm.pinCode.trim(),
      notes: "",
    };

    setStaffProfiles((currentProfiles) => [...currentProfiles, newStaff]);
    setSelectedStaffId(newStaff.id);
    setEditForm(getEditFormForStaff(newStaff));
    setAddForm({
      name: "",
      role: "technician",
      skills: "",
      commissionRate: "0.6",
      pinCode: "",
    });
    setStaffMessage(`${newStaff.name} added.`);
  }

  return (
    <section className="clay-card rounded-[40px] p-6">
      <ClaySectionHeader
        eyebrow="Owner Admin"
        title="Staff Management"
        description="Manage mock staff access, roles, active status, skills, PINs, and commission settings."
        icon={UserRound}
        iconTone="violet"
        action={
          <ClayStatusBadge tone="violet">
            {activeStaffCount} active / {staffProfiles.length} staff
          </ClayStatusBadge>
        }
      />

      {staffMessage && (
        <div className="mb-5 rounded-[28px] bg-emerald-100/70 px-5 py-4 text-sm font-extrabold text-emerald-700">
          {staffMessage}
        </div>
      )}

      <div className="mb-6 grid gap-4 lg:grid-cols-5">
        {rolePermissionSummary.map((item) => (
          <div
            key={item.role}
            className="clay-card rounded-[28px] bg-white/72 p-4"
          >
            <ClayStatusBadge tone={item.tone}>{item.role}</ClayStatusBadge>
            <p className="mt-3 text-sm font-bold leading-relaxed text-[var(--clay-muted)]">
              {item.access}
            </p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[0.85fr_1.15fr]">
        <div className="space-y-6">
          <div className="clay-card rounded-[32px] bg-white/72 p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <p className="text-sm font-black text-[var(--clay-text)]">
                Staff List
              </p>
              <ClayStatusBadge tone="emerald">
                {activeStaffCount} active
              </ClayStatusBadge>
            </div>

            {staffProfiles.length === 0 ? (
              <div className="clay-pressed rounded-[28px] p-6 text-center text-sm font-extrabold text-[var(--clay-muted)]">
                No staff profiles yet.
              </div>
            ) : (
              <div className="space-y-3">
                {staffProfiles.map((profile) => {
                  const isSelected =
                    String(profile.id) === String(selectedStaff?.id);

                  return (
                    <article
                      key={profile.id}
                      className={`clay-card rounded-[28px] bg-white/72 p-4 transition ${
                        isSelected ? "ring-4 ring-violet-200/75" : ""
                      }`}
                    >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <p className="font-black text-[var(--clay-text)]">
                            {profile.name}
                          </p>
                          <p className="mt-1 text-sm font-bold text-[var(--clay-muted)]">
                            {formatStatus(profile.role)}
                          </p>
                          <p className="mt-1 text-xs font-extrabold text-[var(--clay-muted)]">
                            {profile.skills.length > 0
                              ? profile.skills.join(" • ")
                              : "No skills listed"}
                          </p>
                        </div>

                        <ClayStatusBadge
                          tone={profile.active ? "emerald" : "rose"}
                        >
                          {profile.active ? "Active" : "Inactive"}
                        </ClayStatusBadge>
                      </div>

                      <ClayButton
                        type="button"
                        variant={isSelected ? "primary" : "soft"}
                        onClick={() => handleSelectStaff(profile.id)}
                        className="mt-4 min-h-10 px-4"
                      >
                        {isSelected ? "Selected" : "Select"}
                      </ClayButton>
                    </article>
                  );
                })}
              </div>
            )}
          </div>

          <form
            onSubmit={handleAddStaff}
            className="clay-card rounded-[32px] bg-white/72 p-5"
          >
            <p className="mb-4 text-sm font-black text-[var(--clay-text)]">
              Add Staff
            </p>

            <div className="grid gap-4 md:grid-cols-2">
              <ClayField label="Name">
                <input
                  value={addForm.name}
                  onChange={(event) => updateAddForm("name", event.target.value)}
                  placeholder="New staff member"
                  className="clay-input clay-focus text-sm font-bold"
                />
              </ClayField>

              <ClayField label="Role">
                <select
                  value={addForm.role}
                  onChange={(event) => updateAddForm("role", event.target.value)}
                  className="clay-input clay-focus text-sm font-bold"
                >
                  {staffRoleOptions.map((role) => (
                    <option key={role.id} value={role.id}>
                      {role.label}
                    </option>
                  ))}
                </select>
              </ClayField>

              <ClayField label="Skills">
                <input
                  value={addForm.skills}
                  onChange={(event) =>
                    updateAddForm("skills", event.target.value)
                  }
                  placeholder="Gel, Acrylic, Pedicure"
                  className="clay-input clay-focus text-sm font-bold"
                />
              </ClayField>

              <ClayField label="Commission Rate">
                <input
                  type="number"
                  min="0"
                  max="1"
                  step="0.01"
                  value={addForm.commissionRate}
                  onChange={(event) =>
                    updateAddForm("commissionRate", event.target.value)
                  }
                  className="clay-input clay-focus text-sm font-bold"
                />
              </ClayField>

              <ClayField label="PIN Code" className="md:col-span-2">
                <input
                  value={addForm.pinCode}
                  onChange={(event) =>
                    updateAddForm("pinCode", event.target.value)
                  }
                  placeholder="Mock PIN for later login"
                  className="clay-input clay-focus text-sm font-bold"
                />
              </ClayField>
            </div>

            <ClayButton
              type="submit"
              variant="primary"
              className="mt-5 min-h-12 w-full px-5"
            >
              Add Staff
            </ClayButton>
          </form>
        </div>

        <form
          onSubmit={handleSaveStaffProfile}
          className="clay-card rounded-[32px] bg-white/72 p-5"
        >
          <ClaySectionHeader
            eyebrow="Selected Staff"
            title={selectedStaff?.name || "No staff selected"}
            description="Edit mock access settings and salon-facing staff profile details."
            icon={UserRound}
            iconTone="pink"
            action={
              selectedStaff && (
                <ClayStatusBadge tone={selectedStaff.active ? "emerald" : "rose"}>
                  {selectedStaff.active ? "Active" : "Inactive"}
                </ClayStatusBadge>
              )
            }
          />

          {!selectedStaff ? (
            <div className="clay-pressed rounded-[32px] p-8 text-center text-sm font-extrabold text-[var(--clay-muted)]">
              Select a staff member to edit their profile.
            </div>
          ) : (
            <>
              <div className="grid gap-4 md:grid-cols-2">
                <ClayField label="Name">
                  <input
                    value={editForm.name}
                    onChange={(event) =>
                      updateEditForm("name", event.target.value)
                    }
                    className="clay-input clay-focus text-sm font-bold"
                  />
                </ClayField>

                <ClayField label="Role">
                  <select
                    value={editForm.role}
                    onChange={(event) =>
                      updateEditForm("role", event.target.value)
                    }
                    className="clay-input clay-focus text-sm font-bold"
                  >
                    {staffRoleOptions.map((role) => (
                      <option key={role.id} value={role.id}>
                        {role.label}
                      </option>
                    ))}
                  </select>
                </ClayField>

                <ClayField label="Active Status">
                  <select
                    value={editForm.active ? "active" : "inactive"}
                    onChange={(event) =>
                      updateEditForm("active", event.target.value === "active")
                    }
                    className="clay-input clay-focus text-sm font-bold"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </ClayField>

                <ClayField label="Commission Rate">
                  <input
                    type="number"
                    min="0"
                    max="1"
                    step="0.01"
                    value={editForm.commissionRate}
                    onChange={(event) =>
                      updateEditForm("commissionRate", event.target.value)
                    }
                    className="clay-input clay-focus text-sm font-bold"
                  />
                </ClayField>

                <ClayField label="Skills" className="md:col-span-2">
                  <input
                    value={editForm.skills}
                    onChange={(event) =>
                      updateEditForm("skills", event.target.value)
                    }
                    placeholder="Gel, Acrylic, Pedicure"
                    className="clay-input clay-focus text-sm font-bold"
                  />
                </ClayField>

                <ClayField label="PIN Code" className="md:col-span-2">
                  <input
                    value={editForm.pinCode}
                    onChange={(event) =>
                      updateEditForm("pinCode", event.target.value)
                    }
                    placeholder="Mock PIN for later login"
                    className="clay-input clay-focus text-sm font-bold"
                  />
                </ClayField>

                <ClayField label="Notes" className="md:col-span-2">
                  <textarea
                    rows={5}
                    value={editForm.notes}
                    onChange={(event) =>
                      updateEditForm("notes", event.target.value)
                    }
                    placeholder="Schedule notes, access notes, or admin reminders."
                    className="clay-input clay-focus min-h-32 resize-none text-sm font-bold"
                  />
                </ClayField>
              </div>

              <ClayButton
                type="submit"
                variant="paid"
                className="mt-5 min-h-12 w-full px-5"
              >
                Save Staff Profile
              </ClayButton>
            </>
          )}
        </form>
      </div>
    </section>
  );
}

function CustomersPanel({ appointmentList, customerProfiles, setCustomerProfiles }) {
  const firstCustomer = customers[0];
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCustomerId, setSelectedCustomerId] = useState(
    firstCustomer?.id || null
  );
  const [noteDraft, setNoteDraft] = useState(
    firstCustomer
      ? customerProfiles[firstCustomer.id]?.internalNote || firstCustomer.notes || ""
      : ""
  );
  const [profileMessage, setProfileMessage] = useState("");

  const normalizedSearch = searchTerm.trim().toLowerCase();
  const normalizedPhoneSearch = normalizePhone(searchTerm);
  const filteredCustomers = customers.filter((customer) => {
    if (!normalizedSearch) {
      return true;
    }

    return (
      customer.name.toLowerCase().includes(normalizedSearch) ||
      (normalizedPhoneSearch &&
        normalizePhone(customer.phone).includes(normalizedPhoneSearch))
    );
  });
  const selectedCustomer = getCustomer(selectedCustomerId) || filteredCustomers[0];
  const selectedAppointments = selectedCustomer
    ? getCustomerAppointments(selectedCustomer.id, appointmentList)
    : [];
  const latestAppointment = selectedAppointments[0];
  const totalServiceValue = selectedAppointments.reduce((total, appointment) => {
    const service = getService(appointment.serviceId);

    return total + (service?.price || 0);
  }, 0);
  const profilePreferredTechnician = getTechnician(
    selectedCustomer?.preferredTechId
  );
  const frequentTechnician = getTechnician(
    Number(getMostFrequentTechnicianId(selectedAppointments))
  );
  const preferredTechnician = profilePreferredTechnician || frequentTechnician;
  const mostRecentService =
    (latestAppointment && getService(latestAppointment.serviceId)?.name) ||
    getService(selectedCustomer?.lastServiceId)?.name ||
    "None yet";

  function getSavedInternalNote(customer) {
    if (!customer) {
      return "";
    }

    return customerProfiles[customer.id]?.internalNote || customer.notes || "";
  }

  function handleSelectCustomer(customerId) {
    const nextCustomer = getCustomer(customerId);

    setSelectedCustomerId(customerId);
    setNoteDraft(getSavedInternalNote(nextCustomer));
    setProfileMessage("");
  }

  function handleSaveCustomerNotes() {
    if (!selectedCustomer) {
      return;
    }

    setCustomerProfiles((currentProfiles) => ({
      ...currentProfiles,
      [selectedCustomer.id]: {
        ...currentProfiles[selectedCustomer.id],
        internalNote: noteDraft,
        updatedAt: getDisplayTimestamp(),
      },
    }));
    setProfileMessage(`Notes saved for ${selectedCustomer.name}.`);
  }

  return (
    <section className="clay-card rounded-[40px] p-6">
      <ClaySectionHeader
        eyebrow="CRM"
        title="Customers"
        description="Search customer profiles, review preferences, appointment history, service notes, and visit value."
        icon={Users}
        iconTone="sky"
        action={
          <ClayStatusBadge tone="sky">
            {customers.length} profiles
          </ClayStatusBadge>
        }
      />

      {profileMessage && (
        <div className="mb-5 rounded-[28px] bg-emerald-100/70 px-5 py-4 text-sm font-extrabold text-emerald-700">
          {profileMessage}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[0.8fr_1.2fr]">
        <div className="space-y-5">
          <div className="clay-card rounded-[32px] bg-white/72 p-5">
            <ClayField label="Search Customers">
              <input
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search by name or phone"
                className="clay-input clay-focus text-sm font-bold"
              />
            </ClayField>
          </div>

          <div className="clay-card rounded-[32px] bg-white/72 p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <p className="text-sm font-black text-[var(--clay-text)]">
                Customer List
              </p>
              <ClayStatusBadge tone="violet">
                {filteredCustomers.length} shown
              </ClayStatusBadge>
            </div>

            {filteredCustomers.length === 0 ? (
              <div className="clay-pressed rounded-[28px] p-6 text-center text-sm font-extrabold text-[var(--clay-muted)]">
                No customers match that search.
              </div>
            ) : (
              <div className="space-y-3">
                {filteredCustomers.map((customer) => {
                  const customerAppointments = getCustomerAppointments(
                    customer.id,
                    appointmentList
                  );
                  const latestVisit = customerAppointments[0];
                  const isSelected = customer.id === selectedCustomer?.id;

                  return (
                    <article
                      key={customer.id}
                      className={`clay-card rounded-[28px] bg-white/72 p-4 transition ${
                        isSelected ? "ring-4 ring-sky-200/75" : ""
                      }`}
                    >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <p className="font-black text-[var(--clay-text)]">
                            {customer.name}
                          </p>
                          <p className="mt-1 flex items-center gap-2 text-sm font-bold text-[var(--clay-muted)]">
                            <Phone className="h-4 w-4 text-[var(--clay-sky)]" />
                            {customer.phone}
                          </p>
                          <p className="mt-1 text-xs font-extrabold text-[var(--clay-muted)]">
                            Last visit: {getAppointmentVisitLabel(latestVisit)}
                          </p>
                        </div>

                        <ClayStatusBadge tone="sky">
                          {customerAppointments.length} visits
                        </ClayStatusBadge>
                      </div>

                      <ClayButton
                        type="button"
                        variant={isSelected ? "sky" : "soft"}
                        onClick={() => handleSelectCustomer(customer.id)}
                        className="mt-4 min-h-10 px-4"
                      >
                        {isSelected ? "Selected" : "Select"}
                      </ClayButton>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6">
          {!selectedCustomer ? (
            <div className="clay-pressed flex min-h-[24rem] items-center justify-center rounded-[40px] p-8 text-center">
              <div>
                <ClayIconOrb
                  icon={UserRound}
                  tone="sky"
                  className="mx-auto h-16 w-16 rounded-[32px]"
                />
                <p className="mt-4 text-lg font-black text-[var(--clay-text)]">
                  Select a customer
                </p>
                <p className="mt-2 text-sm font-bold text-[var(--clay-muted)]">
                  Profile details, notes, summary, and history will appear here.
                </p>
              </div>
            </div>
          ) : (
            <>
              <div className="clay-card rounded-[32px] bg-white/72 p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="text-sm font-extrabold text-[var(--clay-accent)]">
                      Customer Profile
                    </p>
                    <h3 className="mt-1 text-3xl font-black text-[var(--clay-text)]">
                      {selectedCustomer.name}
                    </h3>
                    <p className="mt-1 flex items-center gap-2 text-sm font-bold text-[var(--clay-muted)]">
                      <Phone className="h-4 w-4 text-[var(--clay-sky)]" />
                      {selectedCustomer.phone}
                    </p>
                  </div>

                  <ClayIconOrb icon={UserRound} tone="sky" />
                </div>

                <div className="mt-5 grid gap-3 md:grid-cols-2">
                  <PreferenceRow
                    label="Preferred Tech"
                    value={preferredTechnician?.name}
                  />
                  <PreferenceRow
                    label="Favorite Shape"
                    value={selectedCustomer.favoriteShape}
                  />
                  <PreferenceRow
                    label="Favorite Color"
                    value={selectedCustomer.favoriteColor}
                  />
                  <PreferenceRow
                    label="Last Service"
                    value={getService(selectedCustomer.lastServiceId)?.name}
                  />
                </div>

                <div className="mt-5">
                  <ClayField label="Internal Note">
                    <textarea
                      value={noteDraft}
                      onChange={(event) => setNoteDraft(event.target.value)}
                      rows={4}
                      placeholder="Add front desk notes, preferences, allergies, or service reminders."
                      className="clay-input clay-focus min-h-28 resize-none text-sm font-bold"
                    />
                  </ClayField>

                  <ClayButton
                    type="button"
                    variant="primary"
                    onClick={handleSaveCustomerNotes}
                    className="mt-4 min-h-11 px-5"
                  >
                    Save Notes
                  </ClayButton>
                </div>
              </div>

              <div className="clay-card rounded-[32px] bg-white/72 p-5">
                <p className="mb-4 text-sm font-black text-[var(--clay-text)]">
                  Visit Summary
                </p>

                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                  <CheckoutSummaryItem
                    label="Total Visits"
                    value={selectedAppointments.length}
                    tone="sky"
                  />
                  <CheckoutSummaryItem
                    label="Service Value"
                    value={formatMoney(totalServiceValue)}
                    tone="emerald"
                  />
                  <CheckoutSummaryItem
                    label="Recent Service"
                    value={mostRecentService}
                    tone="pink"
                  />
                  <CheckoutSummaryItem
                    label="Preferred Tech"
                    value={preferredTechnician?.name || "Not set"}
                    tone="violet"
                  />
                </div>
              </div>

              <div className="clay-card rounded-[32px] bg-white/72 p-5">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <p className="text-sm font-black text-[var(--clay-text)]">
                    Appointment History
                  </p>
                  <ClayStatusBadge tone="sky">
                    {selectedAppointments.length} appointments
                  </ClayStatusBadge>
                </div>

                {selectedAppointments.length === 0 ? (
                  <div className="clay-pressed rounded-[28px] p-6 text-center text-sm font-extrabold text-[var(--clay-muted)]">
                    No appointments for this customer yet.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {selectedAppointments.map((appointment) => {
                      const service = getService(appointment.serviceId);
                      const technician = getTechnician(appointment.technicianId);

                      return (
                        <article
                          key={appointment.id}
                          className="clay-pressed rounded-[28px] p-4"
                        >
                          <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                            <div>
                              <p className="text-sm font-extrabold text-[var(--clay-accent)]">
                                {appointment.date || "Today"} •{" "}
                                {appointment.startTime} - {appointment.endTime}
                              </p>
                              <h4 className="mt-1 text-lg font-black text-[var(--clay-text)]">
                                {service?.name}
                              </h4>
                              <p className="mt-1 text-sm font-bold text-[var(--clay-muted)]">
                                Technician: {technician?.name || "Unassigned"}
                              </p>
                            </div>

                            <ClayStatusBadge
                              tone={getStatusTone(appointment.status)}
                            >
                              {formatStatus(appointment.status)}
                            </ClayStatusBadge>
                          </div>

                          <p className="mt-3 rounded-[22px] bg-white/55 px-4 py-3 text-sm font-bold text-[var(--clay-muted)]">
                            Notes: {appointment.notes || "None"}
                          </p>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

function GiftCardsPanel({
  currentRole,
  giftCards,
  setGiftCards,
  giftCardTransactions,
  setGiftCardTransactions,
}) {
  const [createForm, setCreateForm] = useState({
    customerName: "",
    amount: "",
    customCode: "",
  });
  const [searchCode, setSearchCode] = useState("");
  const [selectedGiftCardId, setSelectedGiftCardId] = useState(null);
  const [redeemAmount, setRedeemAmount] = useState("");
  const [redeemNote, setRedeemNote] = useState("");
  const [giftCardMessage, setGiftCardMessage] = useState("");

  const selectedGiftCard = giftCards.find(
    (giftCard) => giftCard.id === selectedGiftCardId
  );
  const selectedTransactions = giftCardTransactions
    .filter((transaction) => transaction.giftCardId === selectedGiftCardId)
    .slice()
    .reverse();
  const canVoidGiftCards = currentRole === "owner";

  function updateCreateForm(field, value) {
    setCreateForm((currentForm) => ({
      ...currentForm,
      [field]: value,
    }));
  }

  function handleCreateGiftCard(event) {
    event.preventDefault();

    const customerName = createForm.customerName.trim();
    const amount = roundMoney(parseMoney(createForm.amount));
    const code = createForm.customCode.trim()
      ? createForm.customCode.trim().toUpperCase()
      : generateGiftCardCode(giftCards);

    if (!customerName) {
      alert("Please enter the gift card customer name.");
      return;
    }

    if (amount <= 0) {
      alert("Please enter a gift card amount greater than 0.");
      return;
    }

    const codeExists = giftCards.some(
      (giftCard) => giftCard.code.toUpperCase() === code
    );

    if (codeExists) {
      alert("A gift card with this code already exists.");
      return;
    }

    const giftCard = {
      id: getDemoId("gift-card"),
      code,
      customerName,
      originalAmount: amount,
      balance: amount,
      status: "active",
      createdAt: getDisplayTimestamp(),
    };

    setGiftCards((currentCards) => [giftCard, ...currentCards]);
    setGiftCardTransactions((currentTransactions) => [
      ...currentTransactions,
      createGiftCardTransaction(
        giftCard.id,
        "create",
        amount,
        `Gift card created for ${customerName}.`
      ),
    ]);
    setSelectedGiftCardId(giftCard.id);
    setCreateForm({
      customerName: "",
      amount: "",
      customCode: "",
    });
    setGiftCardMessage(`Gift card ${code} created.`);
  }

  function handleSearchGiftCard(event) {
    event.preventDefault();

    const normalizedCode = searchCode.trim().toUpperCase();

    if (!normalizedCode) {
      setGiftCardMessage("Enter a gift card code to search.");
      return;
    }

    const match = giftCards.find(
      (giftCard) => giftCard.code.toUpperCase() === normalizedCode
    );

    if (!match) {
      setSelectedGiftCardId(null);
      setGiftCardMessage(`No gift card found for ${normalizedCode}.`);
      return;
    }

    setSelectedGiftCardId(match.id);
    setGiftCardMessage(`Gift card ${match.code} selected.`);
  }

  function handleRedeemGiftCard(event) {
    event.preventDefault();

    if (!selectedGiftCard) {
      alert("Please select a gift card first.");
      return;
    }

    if (selectedGiftCard.status !== "active") {
      alert("Only active gift cards can be redeemed.");
      return;
    }

    const amount = roundMoney(parseMoney(redeemAmount));

    if (amount <= 0) {
      alert("Redeem amount must be greater than 0.");
      return;
    }

    if (amount > selectedGiftCard.balance) {
      alert("Redeem amount cannot exceed the gift card balance.");
      return;
    }

    const nextBalance = roundMoney(selectedGiftCard.balance - amount);
    const nextStatus = nextBalance === 0 ? "depleted" : "active";

    setGiftCards((currentCards) =>
      currentCards.map((giftCard) =>
        giftCard.id === selectedGiftCard.id
          ? {
              ...giftCard,
              balance: nextBalance,
              status: nextStatus,
            }
          : giftCard
      )
    );
    setGiftCardTransactions((currentTransactions) => [
      ...currentTransactions,
      createGiftCardTransaction(
        selectedGiftCard.id,
        "redeem",
        amount,
        redeemNote.trim() || "Gift card redeemed at checkout."
      ),
    ]);
    setRedeemAmount("");
    setRedeemNote("");
    setGiftCardMessage(
      `${formatMoney(amount)} redeemed from ${selectedGiftCard.code}.`
    );
  }

  function handleVoidGiftCard() {
    if (!selectedGiftCard || currentRole !== "owner") {
      return;
    }

    const confirmed = window.confirm(
      `Void gift card ${selectedGiftCard.code}? This sets the balance to $0.`
    );

    if (!confirmed) {
      return;
    }

    setGiftCards((currentCards) =>
      currentCards.map((giftCard) =>
        giftCard.id === selectedGiftCard.id
          ? {
              ...giftCard,
              balance: 0,
              status: "voided",
            }
          : giftCard
      )
    );
    setGiftCardTransactions((currentTransactions) => [
      ...currentTransactions,
      createGiftCardTransaction(
        selectedGiftCard.id,
        "void",
        selectedGiftCard.balance,
        "Gift card voided by owner."
      ),
    ]);
    setGiftCardMessage(`Gift card ${selectedGiftCard.code} voided.`);
  }

  return (
    <section className="clay-card rounded-[40px] p-6">
      <ClaySectionHeader
        eyebrow="POS"
        title="Gift Cards"
        description="Create, search, redeem, and review salon gift cards. Owner access is required to void a card."
        icon={Gift}
        iconTone="pink"
        action={
          <ClayStatusBadge tone="pink">
            {giftCards.length} cards
          </ClayStatusBadge>
        }
      />

      {giftCardMessage && (
        <div className="mb-5 rounded-[28px] bg-violet-100/60 px-5 py-4 text-sm font-extrabold text-violet-700">
          {giftCardMessage}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        <div className="space-y-6">
          <form
            onSubmit={handleCreateGiftCard}
            className="clay-card rounded-[32px] bg-white/72 p-5"
          >
            <p className="mb-4 text-sm font-black text-[var(--clay-text)]">
              Create Gift Card
            </p>

            <div className="grid gap-4 md:grid-cols-2">
              <ClayField label="Customer Name">
                <input
                  value={createForm.customerName}
                  onChange={(event) =>
                    updateCreateForm("customerName", event.target.value)
                  }
                  placeholder="Test Customer"
                  className="clay-input clay-focus text-sm font-bold"
                />
              </ClayField>

              <ClayField label="Amount">
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={createForm.amount}
                  onChange={(event) =>
                    updateCreateForm("amount", event.target.value)
                  }
                  placeholder="100"
                  className="clay-input clay-focus text-sm font-bold"
                />
              </ClayField>

              <ClayField label="Custom Code" className="md:col-span-2">
                <input
                  value={createForm.customCode}
                  onChange={(event) =>
                    updateCreateForm("customCode", event.target.value)
                  }
                  placeholder="Optional, e.g. GLAM-VIP100"
                  className="clay-input clay-focus text-sm font-bold"
                />
              </ClayField>
            </div>

            <ClayButton
              type="submit"
              variant="primary"
              className="mt-5 min-h-12 w-full px-5"
            >
              Create Gift Card
            </ClayButton>
          </form>

          <form
            onSubmit={handleSearchGiftCard}
            className="clay-card rounded-[32px] bg-white/72 p-5"
          >
            <p className="mb-4 text-sm font-black text-[var(--clay-text)]">
              Search Gift Card
            </p>

            <div className="grid gap-3 md:grid-cols-[1fr_auto] md:items-end">
              <ClayField label="Gift Card Code">
                <input
                  value={searchCode}
                  onChange={(event) => setSearchCode(event.target.value)}
                  placeholder="GLAM-123456"
                  className="clay-input clay-focus text-sm font-bold"
                />
              </ClayField>

              <ClayButton
                type="submit"
                variant="sky"
                className="min-h-12 px-5"
              >
                Search
              </ClayButton>
            </div>
          </form>

          <div className="clay-card rounded-[32px] bg-white/72 p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <p className="text-sm font-black text-[var(--clay-text)]">
                Gift Card List
              </p>
              <ClayStatusBadge tone="violet">
                {giftCards.filter((card) => card.status === "active").length}{" "}
                active
              </ClayStatusBadge>
            </div>

            {giftCards.length === 0 ? (
              <div className="clay-pressed rounded-[28px] p-6 text-center text-sm font-extrabold text-[var(--clay-muted)]">
                No gift cards created yet.
              </div>
            ) : (
              <div className="space-y-3">
                {giftCards.map((giftCard) => {
                  const isSelected = giftCard.id === selectedGiftCardId;

                  return (
                    <article
                      key={giftCard.id}
                      className={`clay-card rounded-[28px] bg-white/72 p-4 transition ${
                        isSelected ? "ring-4 ring-pink-200/75" : ""
                      }`}
                    >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <p className="font-black text-[var(--clay-text)]">
                            {giftCard.code}
                          </p>
                          <p className="text-sm font-bold text-[var(--clay-muted)]">
                            {giftCard.customerName}
                          </p>
                          <p className="text-xs font-extrabold text-[var(--clay-muted)]">
                            Created {giftCard.createdAt}
                          </p>
                        </div>

                        <div className="text-left sm:text-right">
                          <p className="text-xl font-black text-[var(--clay-text)]">
                            {formatMoney(giftCard.balance)}
                          </p>
                          <ClayStatusBadge
                            tone={getStatusTone(giftCard.status)}
                            className="mt-1"
                          >
                            {formatStatus(giftCard.status)}
                          </ClayStatusBadge>
                        </div>
                      </div>

                      <ClayButton
                        type="button"
                        variant={isSelected ? "pink" : "soft"}
                        onClick={() => setSelectedGiftCardId(giftCard.id)}
                        className="mt-4 min-h-10 px-4"
                      >
                        {isSelected ? "Selected" : "Select"}
                      </ClayButton>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6">
          {!selectedGiftCard ? (
            <div className="clay-pressed flex min-h-[24rem] items-center justify-center rounded-[40px] p-8 text-center">
              <div>
                <ClayIconOrb
                  icon={Gift}
                  tone="pink"
                  className="mx-auto h-16 w-16 rounded-[32px]"
                />
                <p className="mt-4 text-lg font-black text-[var(--clay-text)]">
                  Select or search a gift card
                </p>
                <p className="mt-2 max-w-md text-sm font-bold text-[var(--clay-muted)]">
                  Details, redemption, void controls, and transaction history
                  will appear here.
                </p>
              </div>
            </div>
          ) : (
            <>
              <div className="clay-card rounded-[32px] bg-white/72 p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="text-sm font-extrabold text-[var(--clay-pink)]">
                      Selected Gift Card
                    </p>
                    <h3 className="mt-1 text-3xl font-black text-[var(--clay-text)]">
                      {selectedGiftCard.code}
                    </h3>
                    <p className="mt-1 text-sm font-bold text-[var(--clay-muted)]">
                      {selectedGiftCard.customerName}
                    </p>
                  </div>

                  <ClayStatusBadge tone={getStatusTone(selectedGiftCard.status)}>
                    {formatStatus(selectedGiftCard.status)}
                  </ClayStatusBadge>
                </div>

                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <CheckoutSummaryItem
                    label="Original Amount"
                    value={formatMoney(selectedGiftCard.originalAmount)}
                    tone="violet"
                  />
                  <CheckoutSummaryItem
                    label="Current Balance"
                    value={formatMoney(selectedGiftCard.balance)}
                    tone={
                      selectedGiftCard.status === "active"
                        ? "emerald"
                        : "slate"
                    }
                  />
                </div>

                {canVoidGiftCards && selectedGiftCard.status !== "voided" && (
                  <ClayButton
                    type="button"
                    variant="danger"
                    onClick={handleVoidGiftCard}
                    className="mt-5 min-h-11 px-5"
                  >
                    Void Gift Card
                  </ClayButton>
                )}
              </div>

              <form
                onSubmit={handleRedeemGiftCard}
                className="clay-card rounded-[32px] bg-white/72 p-5"
              >
                <p className="mb-4 text-sm font-black text-[var(--clay-text)]">
                  Redeem Gift Card
                </p>

                <div className="grid gap-4 md:grid-cols-2">
                  <ClayField label="Redeem Amount">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={redeemAmount}
                      disabled={selectedGiftCard.status !== "active"}
                      onChange={(event) => setRedeemAmount(event.target.value)}
                      placeholder="25"
                      className="clay-input clay-focus text-sm font-bold"
                    />
                  </ClayField>

                  <ClayField label="Note">
                    <input
                      value={redeemNote}
                      disabled={selectedGiftCard.status !== "active"}
                      onChange={(event) => setRedeemNote(event.target.value)}
                      placeholder="Applied at checkout"
                      className="clay-input clay-focus text-sm font-bold"
                    />
                  </ClayField>
                </div>

                <ClayButton
                  type="submit"
                  variant="emerald"
                  disabled={selectedGiftCard.status !== "active"}
                  className="mt-5 min-h-12 w-full px-5"
                >
                  Redeem Gift Card
                </ClayButton>
              </form>

              <div className="clay-card rounded-[32px] bg-white/72 p-5">
                <p className="mb-4 text-sm font-black text-[var(--clay-text)]">
                  Transaction History
                </p>

                {selectedTransactions.length === 0 ? (
                  <div className="clay-pressed rounded-[28px] p-6 text-center text-sm font-extrabold text-[var(--clay-muted)]">
                    No transactions yet.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {selectedTransactions.map((transaction) => (
                      <article
                        key={transaction.id}
                        className="clay-pressed rounded-[24px] p-4"
                      >
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                          <div>
                            <ClayStatusBadge
                              tone={getStatusTone(
                                transaction.type === "void"
                                  ? "voided"
                                  : "active"
                              )}
                            >
                              {formatStatus(transaction.type)}
                            </ClayStatusBadge>
                            <p className="mt-2 text-sm font-bold text-[var(--clay-muted)]">
                              {transaction.note}
                            </p>
                            <p className="mt-1 text-xs font-extrabold text-[var(--clay-muted)]">
                              {transaction.createdAt}
                            </p>
                          </div>

                          <p className="text-lg font-black text-[var(--clay-text)]">
                            {formatMoney(transaction.amount)}
                          </p>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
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
  showOwnerFinancials = true,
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
              Ready checkout appointments will appear here.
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
                  {showOwnerFinancials ? "Split Summary" : "Checkout Summary"}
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
                  {!showOwnerFinancials && (
                    <CheckoutSummaryItem
                      label="Service Payment Collected"
                      value={formatMoney(checkoutTotals.servicePaidTotal)}
                      tone="sky"
                    />
                  )}
                  {showOwnerFinancials && (
                    <>
                      <CheckoutSummaryItem
                        label="Net Owner Share"
                        value={formatMoney(checkoutTotals.netOwnerShare)}
                        tone="violet"
                      />
                      <CheckoutSummaryItem
                        label="Technician Commission"
                        value={formatMoney(
                          checkoutTotals.technicianCommission
                        )}
                        tone="emerald"
                      />
                    </>
                  )}
                  <CheckoutSummaryItem
                    label={showOwnerFinancials ? "Cash Tip Kept" : "Cash Tip"}
                    value={formatMoney(checkoutTotals.cashTipKept)}
                    tone="amber"
                  />
                  <CheckoutSummaryItem
                    label={
                      showOwnerFinancials ? "Card Tip Payable" : "Card Tip"
                    }
                    value={formatMoney(checkoutTotals.cardTipPayable)}
                    tone="sky"
                  />
                  {showOwnerFinancials && (
                    <CheckoutSummaryItem
                      label="Total Technician Check Payable"
                      value={formatMoney(
                        checkoutTotals.totalTechnicianCheckPayable
                      )}
                      tone="emerald"
                    />
                  )}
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

function TechnicianSelector({ selectedTechnicianId, onTechnicianChange }) {
  const selectedTechnician = getTechnician(Number(selectedTechnicianId));

  return (
    <section className="clay-card rounded-[32px] p-5">
      <div className="grid gap-5 xl:grid-cols-[1fr_2fr] xl:items-center">
        <div>
          <p className="text-sm font-extrabold text-[var(--clay-accent)]">
            Viewing staff app as
          </p>
          <h2 className="mt-1 text-3xl font-black text-[var(--clay-text)]">
            {selectedTechnician?.name || "Technician"}
          </h2>
          <p className="mt-1 text-sm font-bold text-[var(--clay-muted)]">
            Personal schedule, current customer, ticket items, and payout only.
          </p>
        </div>

        <div className="clay-pressed grid gap-2 rounded-[32px] p-2 sm:grid-cols-4">
          {technicians.map((technician) => {
            const isSelected = Number(selectedTechnicianId) === technician.id;

            return (
              <button
                key={technician.id}
                type="button"
                onClick={() => onTechnicianChange(technician.id)}
                className={`clay-focus rounded-[26px] px-4 py-3 text-sm font-black transition hover:-translate-y-0.5 active:scale-95 ${
                  isSelected
                    ? "bg-gradient-to-br from-[#8B5CF6] to-[#7C3AED] text-white shadow-[10px_10px_22px_rgba(124,58,237,0.24)]"
                    : "bg-white/55 text-[var(--clay-muted)] hover:bg-white/80 hover:text-[var(--clay-text)]"
                }`}
              >
                {technician.name}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function TechnicianSchedule({ appointments, technician, onSelectAppointment }) {
  return (
    <section className="clay-card rounded-[40px] p-6">
      <ClaySectionHeader
        eyebrow="Technician"
        title="My Schedule"
        description={`Appointments assigned to ${technician?.name || "this technician"}.`}
        icon={CalendarDays}
        iconTone="violet"
      />

      {appointments.length === 0 ? (
        <div className="clay-pressed rounded-[32px] p-6 text-center text-sm font-extrabold text-[var(--clay-muted)]">
          No appointments assigned.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {appointments.map((appointment) => {
            const customer = appointment.customerId
              ? getCustomer(appointment.customerId)
              : null;
            const service = getService(appointment.serviceId);
            const displayName =
              customer?.name || appointment.walkInName || "Walk-in Customer";
            const displayPhone = customer?.phone || appointment.walkInPhone;

            return (
              <button
                type="button"
                key={appointment.id}
                onClick={() => onSelectAppointment(appointment.id)}
                className="clay-card clay-focus rounded-[32px] bg-white/72 p-5 text-left transition hover:-translate-y-1 active:scale-95"
              >
                <div className="flex items-start justify-between gap-3">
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
                    <p className="mt-1 text-sm font-bold text-[var(--clay-muted)]">
                      {service?.name}
                    </p>
                    <p className="mt-2 flex items-center gap-2 text-sm font-bold text-[var(--clay-muted)]">
                      <Clock className="h-4 w-4 text-[var(--clay-accent)]" />
                      {appointment.startTime} - {appointment.endTime}
                    </p>
                  </div>

                  <ClayStatusBadge tone={getStatusTone(appointment.status)}>
                    {formatStatus(appointment.status)}
                  </ClayStatusBadge>
                </div>

                {appointment.notes && (
                  <p className="mt-4 rounded-[24px] bg-white/60 px-4 py-3 text-sm font-bold text-[var(--clay-muted)] shadow-[inset_5px_5px_12px_rgba(185,177,203,0.18),inset_-5px_-5px_12px_rgba(255,255,255,0.75)]">
                    {appointment.notes}
                  </p>
                )}
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}

function CurrentCustomerPanel({ appointment, technician, onUpdateStatus }) {
  if (!appointment) {
    return (
      <section className="clay-card rounded-[40px] p-6">
        <ClaySectionHeader
          eyebrow="Technician"
          title="Current Customer"
          description={`No active customer for ${technician?.name || "this technician"} right now.`}
          icon={UserRound}
          iconTone="emerald"
        />

        <div className="clay-pressed rounded-[32px] p-8 text-center">
          <p className="text-lg font-black text-[var(--clay-text)]">
            No current customer
          </p>
          <p className="mt-2 text-sm font-bold text-[var(--clay-muted)]">
            Checked-in and in-service appointments will appear here first.
          </p>
        </div>
      </section>
    );
  }

  const customer = appointment.customerId
    ? getCustomer(appointment.customerId)
    : null;
  const service = getService(appointment.serviceId);
  const displayName =
    customer?.name || appointment.walkInName || "Walk-in Customer";
  const displayPhone = customer?.phone || appointment.walkInPhone;
  const quickActionMap = {
    checked_in: {
      label: "Start Service",
      nextStatus: "in_service",
      variant: "primary",
    },
    in_service: {
      label: "Complete Service",
      nextStatus: "completed",
      variant: "sky",
    },
    completed: {
      label: "Ready for Checkout",
      nextStatus: "ready_for_checkout",
      variant: "amber",
    },
  };
  const action = quickActionMap[appointment.status];

  return (
    <section className="clay-card rounded-[40px] p-6">
      <ClaySectionHeader
        eyebrow="Technician"
        title="Current Customer"
        description={`Focused customer card for ${technician?.name || "this technician"}.`}
        icon={UserRound}
        iconTone="emerald"
        action={
          <ClayStatusBadge tone={getStatusTone(appointment.status)}>
            {formatStatus(appointment.status)}
          </ClayStatusBadge>
        }
      />

      <div className="rounded-[40px] bg-gradient-to-br from-white/85 to-emerald-50/80 p-6 shadow-[16px_16px_32px_rgba(160,150,180,0.18),-10px_-10px_24px_rgba(255,255,255,0.85)]">
        <div className="grid gap-5 lg:grid-cols-[1fr_auto] lg:items-center">
          <div>
            <h3 className="text-3xl font-black text-[var(--clay-text)]">
              {displayName}
            </h3>

            {displayPhone && (
              <p className="mt-2 flex items-center gap-2 text-sm font-bold text-[var(--clay-muted)]">
                <Phone className="h-4 w-4 text-[var(--clay-sky)]" />
                {displayPhone}
              </p>
            )}

            <p className="mt-4 text-lg font-black text-[var(--clay-text)]">
              {service?.name}
            </p>

            <p className="mt-2 flex items-center gap-2 text-sm font-bold text-[var(--clay-muted)]">
              <Clock className="h-4 w-4 text-[var(--clay-accent)]" />
              {appointment.startTime} - {appointment.endTime}
            </p>

            {appointment.notes && (
              <p className="mt-4 rounded-[24px] bg-white/65 px-4 py-3 text-sm font-bold text-[var(--clay-muted)]">
                {appointment.notes}
              </p>
            )}
          </div>

          {action ? (
            <ClayButton
              type="button"
              variant={action.variant}
              onClick={() => onUpdateStatus(appointment.id, action.nextStatus)}
              className="min-h-12 px-5"
            >
              {action.label}
            </ClayButton>
          ) : (
            <ClayStatusBadge tone={getStatusTone(appointment.status)}>
              Waiting
            </ClayStatusBadge>
          )}
        </div>
      </div>
    </section>
  );
}

function TechnicianTickets({ lineItems, technician }) {
  return (
    <section className="clay-card rounded-[40px] p-6">
      <ClaySectionHeader
        eyebrow="Technician"
        title="My Tickets"
        description={`Ticket line items assigned to ${technician?.name || "this technician"}.`}
        icon={ReceiptText}
        iconTone="pink"
      />

      {lineItems.length === 0 ? (
        <div className="clay-pressed rounded-[32px] p-6 text-center text-sm font-extrabold text-[var(--clay-muted)]">
          No ticket items yet.
        </div>
      ) : (
        <div className="clay-pressed overflow-x-auto rounded-[32px]">
          <div className="grid min-w-[720px] grid-cols-[1.3fr_0.8fr_0.6fr_1fr] rounded-t-[32px] bg-gradient-to-r from-violet-500 to-pink-500 px-4 py-3 text-sm font-extrabold text-white">
            <span>Service</span>
            <span>Category</span>
            <span>Amount</span>
            <span>Note</span>
          </div>

          {lineItems.map((item) => (
            <div
              key={item.id}
              className="grid min-w-[720px] grid-cols-[1.3fr_0.8fr_0.6fr_1fr] border-b border-white/70 bg-white/58 px-4 py-3 text-sm font-bold text-[var(--clay-muted)] last:border-b-0"
            >
              <span className="font-black text-[var(--clay-text)]">
                {item.serviceName}
              </span>
              <span>{item.category}</span>
              <span>{formatMoney(item.finalAmount)}</span>
              <span>{item.note || "None"}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function TechnicianPayout({ lineItems, checkoutRecords, technician }) {
  const technicianId = technician?.id;
  const tipRecords = checkoutRecords.filter(
    (record) => record.tipTechnicianId === technicianId
  );

  const serviceTotal = lineItems.reduce(
    (total, item) => total + parseMoney(item.finalAmount),
    0
  );
  const commissionTotal = roundMoney(serviceTotal * 0.6);
  const cashTips = tipRecords.reduce(
    (total, record) => total + parseMoney(record.cashTip),
    0
  );
  const cardTips = tipRecords.reduce(
    (total, record) => total + parseMoney(record.cardTip),
    0
  );
  const checkPayable = roundMoney(commissionTotal + cardTips);

  return (
    <section className="clay-card rounded-[40px] p-6">
      <ClaySectionHeader
        eyebrow="Technician"
        title="My Payout"
        description={`Only payout information for ${technician?.name || "this technician"} is shown.`}
        icon={WalletCards}
        iconTone="emerald"
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <CheckoutSummaryItem
          label="My Service Total"
          value={formatMoney(serviceTotal)}
          tone="sky"
        />
        <CheckoutSummaryItem
          label="My Commission"
          value={formatMoney(commissionTotal)}
          tone="emerald"
        />
        <CheckoutSummaryItem
          label="Cash Tips Kept"
          value={formatMoney(cashTips)}
          tone="amber"
        />
        <CheckoutSummaryItem
          label="Card Tips Payable"
          value={formatMoney(cardTips)}
          tone="violet"
        />
        <CheckoutSummaryItem
          label="Check Payable"
          value={formatMoney(checkPayable)}
          tone="emerald"
        />
      </div>
    </section>
  );
}

function DailyCloseoutPanel({
  appointmentList,
  checkoutRecords,
  giftCardTransactions,
}) {
  const [exportMessage, setExportMessage] = useState("");
  const closeout = calculateDailyCloseout({
    appointmentList,
    checkoutRecords,
    giftCardTransactions,
  });
  const checklistItems = [
    {
      label: "All completed appointments paid?",
      detail:
        closeout.completedNotPaidAppointments === 0 &&
        closeout.readyForCheckoutAppointments === 0
          ? "Clear"
          : "Needs review",
      tone:
        closeout.completedNotPaidAppointments === 0 &&
        closeout.readyForCheckoutAppointments === 0
          ? "emerald"
          : "amber",
    },
    {
      label: "Cash drawer reviewed?",
      detail:
        closeout.cashServiceCollected > 0
          ? `${formatMoney(closeout.cashServiceCollected)} cash service`
          : "No cash service recorded",
      tone: closeout.cashServiceCollected > 0 ? "amber" : "muted",
    },
    {
      label: "Card tips reviewed?",
      detail:
        closeout.cardTipsPayable > 0
          ? `${formatMoney(closeout.cardTipsPayable)} payable`
          : "No card tips recorded",
      tone: closeout.cardTipsPayable > 0 ? "violet" : "muted",
    },
    {
      label: "Gift card redemptions checked?",
      detail:
        closeout.giftCardRedeemedAmount > 0
          ? `${formatMoney(closeout.giftCardRedeemedAmount)} redeemed`
          : "No redemptions",
      tone: closeout.giftCardRedeemedAmount > 0 ? "pink" : "muted",
    },
    {
      label: "Technician payout reviewed?",
      detail: `${formatMoney(closeout.technicianCommissionPayable)} commission`,
      tone: closeout.technicianCommissionPayable > 0 ? "emerald" : "muted",
    },
  ];

  function handleExportSummary() {
    const summaryText = buildCloseoutSummaryText(closeout);

    if (
      typeof navigator !== "undefined" &&
      navigator.clipboard?.writeText
    ) {
      navigator.clipboard
        .writeText(summaryText)
        .then(() => {
          setExportMessage("Closeout summary copied to clipboard.");
        })
        .catch(() => {
          console.log(summaryText);
          setExportMessage("Clipboard unavailable. Summary logged to console.");
        });
      return;
    }

    console.log(summaryText);
    setExportMessage("Summary logged to console.");
  }

  return (
    <section className="clay-card rounded-[40px] p-6">
      <ClaySectionHeader
        eyebrow="Owner"
        title="Daily Closeout"
        description="End-of-day view for service collection, tips, technician payout, gift cards, and unpaid work."
        icon={ClipboardList}
        iconTone="emerald"
        action={
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <ClayStatusBadge tone="emerald">
              {closeout.sourceLabel}
            </ClayStatusBadge>
            <ClayButton
              type="button"
              variant="primary"
              onClick={handleExportSummary}
              className="min-h-11 px-4"
            >
              Export Summary
            </ClayButton>
          </div>
        }
      />

      {exportMessage && (
        <div className="mb-5 rounded-[28px] bg-emerald-100/70 px-5 py-4 text-sm font-extrabold text-emerald-700">
          {exportMessage}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <CheckoutSummaryItem
          label="Appointments"
          value={closeout.totalAppointments}
          tone="sky"
        />
        <CheckoutSummaryItem
          label="Paid"
          value={closeout.paidAppointments}
          tone="emerald"
        />
        <CheckoutSummaryItem
          label="Unpaid"
          value={closeout.unpaidAppointments}
          tone="amber"
        />
        <CheckoutSummaryItem
          label="Completed Not Paid"
          value={closeout.completedNotPaidAppointments}
          tone="pink"
        />
        <CheckoutSummaryItem
          label="Ready Checkout"
          value={closeout.readyForCheckoutAppointments}
          tone="violet"
        />
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <CheckoutSummaryItem
          label="Gross Service Revenue"
          value={formatMoney(closeout.grossServiceRevenue)}
          tone="emerald"
        />
        <CheckoutSummaryItem
          label="Cash Service"
          value={formatMoney(closeout.cashServiceCollected)}
          tone="amber"
        />
        <CheckoutSummaryItem
          label="Card Service"
          value={formatMoney(closeout.cardServiceCollected)}
          tone="sky"
        />
        <CheckoutSummaryItem
          label="Cash Tips"
          value={formatMoney(closeout.cashTipsRecorded)}
          tone="amber"
        />
        <CheckoutSummaryItem
          label="Card Tips Payable"
          value={formatMoney(closeout.cardTipsPayable)}
          tone="violet"
        />
        <CheckoutSummaryItem
          label="Tech Commission"
          value={formatMoney(closeout.technicianCommissionPayable)}
          tone="pink"
        />
        <CheckoutSummaryItem
          label="Owner Net Share"
          value={formatMoney(closeout.estimatedOwnerNetShare)}
          tone="emerald"
        />
        <CheckoutSummaryItem
          label="Gift Card Created"
          value={formatMoney(closeout.giftCardCreatedAmount)}
          tone="sky"
        />
        <CheckoutSummaryItem
          label="Gift Card Redeemed"
          value={formatMoney(closeout.giftCardRedeemedAmount)}
          tone="pink"
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <div className="clay-card rounded-[32px] bg-white/72 p-5">
          <p className="mb-4 text-sm font-black text-[var(--clay-text)]">
            Closeout Checklist
          </p>

          <div className="space-y-3">
            {checklistItems.map((item) => (
              <div
                key={item.label}
                className="clay-pressed flex flex-col gap-3 rounded-[24px] p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <p className="text-sm font-black text-[var(--clay-text)]">
                  {item.label}
                </p>
                <ClayStatusBadge tone={item.tone}>
                  {item.detail}
                </ClayStatusBadge>
              </div>
            ))}
          </div>
        </div>

        <div className="clay-card rounded-[32px] bg-white/72 p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <p className="text-sm font-black text-[var(--clay-text)]">
              Needs Attention
            </p>
            <ClayStatusBadge
              tone={closeout.attentionAppointments.length > 0 ? "amber" : "emerald"}
            >
              {closeout.attentionAppointments.length} appointments
            </ClayStatusBadge>
          </div>

          {closeout.attentionAppointments.length === 0 ? (
            <div className="clay-pressed rounded-[28px] p-6 text-center text-sm font-extrabold text-[var(--clay-muted)]">
              No completed or ready checkout appointments are waiting for
              payment.
            </div>
          ) : (
            <div className="space-y-3">
              {closeout.attentionAppointments.map((appointment) => {
                const customer = appointment.customerId
                  ? getCustomer(appointment.customerId)
                  : null;
                const service = getService(appointment.serviceId);
                const technician = getTechnician(appointment.technicianId);
                const displayName =
                  customer?.name ||
                  appointment.walkInName ||
                  "Walk-in Customer";

                return (
                  <article
                    key={appointment.id}
                    className="clay-pressed rounded-[28px] p-4"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <p className="font-black text-[var(--clay-text)]">
                          {displayName}
                        </p>
                        <p className="mt-1 text-sm font-bold text-[var(--clay-muted)]">
                          {service?.name || "Service"} with{" "}
                          {technician?.name || "Unassigned"}
                        </p>
                        <p className="mt-1 flex items-center gap-2 text-sm font-bold text-[var(--clay-muted)]">
                          <Clock className="h-4 w-4 text-[var(--clay-sky)]" />
                          {appointment.startTime} - {appointment.endTime}
                        </p>
                      </div>

                      <ClayStatusBadge tone={getStatusTone(appointment.status)}>
                        {formatStatus(appointment.status)}
                      </ClayStatusBadge>
                    </div>

                    {appointment.notes && (
                      <p className="mt-3 rounded-[22px] bg-white/55 px-4 py-3 text-sm font-bold text-[var(--clay-muted)]">
                        {appointment.notes}
                      </p>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function ReportsPanel({
  appointmentList,
  checkoutRecords,
  walkIns,
  giftCardTransactions,
}) {
  const paidAppointments = appointmentList.filter(
    (appointment) => appointment.status === "paid"
  );
  const readyForCheckout = appointmentList.filter(
    (appointment) => appointment.status === "ready_for_checkout"
  );
  const grossCollected = checkoutRecords.reduce(
    (total, record) => total + parseMoney(record.serviceTotal),
    0
  );
  const ownerNet = checkoutRecords.reduce(
    (total, record) => total + parseMoney(record.totals?.netOwnerShare),
    0
  );
  const technicianPayable = checkoutRecords.reduce(
    (total, record) =>
      total + parseMoney(record.totals?.totalTechnicianCheckPayable),
    0
  );

  return (
    <div className="space-y-6">
      <DailyCloseoutPanel
        appointmentList={appointmentList}
        checkoutRecords={checkoutRecords}
        giftCardTransactions={giftCardTransactions}
      />

      <section className="clay-card rounded-[40px] p-6">
        <ClaySectionHeader
          eyebrow="Owner"
          title="Reports"
          description="Demo owner report for checkout activity and operational counts."
          icon={ClipboardList}
          iconTone="violet"
        />

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          <CheckoutSummaryItem
            label="Paid Appointments"
            value={paidAppointments.length}
            tone="emerald"
          />
          <CheckoutSummaryItem
            label="Ready Checkout"
            value={readyForCheckout.length}
            tone="amber"
          />
          <CheckoutSummaryItem
            label="Walk-ins Waiting"
            value={walkIns.length}
            tone="sky"
          />
          <CheckoutSummaryItem
            label="Gross Collected"
            value={formatMoney(grossCollected)}
            tone="pink"
          />
          <CheckoutSummaryItem
            label="Owner Net"
            value={formatMoney(ownerNet)}
            tone="violet"
          />
        </div>

        <div className="mt-5 rounded-[28px] bg-emerald-100/60 p-4 text-sm font-extrabold text-emerald-700">
          Technician check payable across paid checkout records:{" "}
          {formatMoney(technicianPayable)}
        </div>
      </section>
    </div>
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
  const [kioskSuccessMessage, setKioskSuccessMessage] = useState("");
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
  const [giftCards, setGiftCards] = useLocalStorage("glamlab-gift-cards", []);
  const [giftCardTransactions, setGiftCardTransactions] = useLocalStorage(
    "glamlab-gift-card-transactions",
    []
  );
  const [customerProfiles, setCustomerProfiles] = useLocalStorage(
    "glamlab-customer-profiles",
    {}
  );
  const [staffProfiles, setStaffProfiles] = useLocalStorage(
    "glamlab-staff-profiles",
    getInitialStaffProfiles()
  );
  const [currentRole, setCurrentRole] = useLocalStorage(
    "glamlab-current-role",
    "owner"
  );
  const [selectedTechnicianId, setSelectedTechnicianId] = useLocalStorage(
    "glamlab-selected-technician-id",
    technicians[0]?.id || 1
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
  const visibleTabs = getTabsForRole(currentRole);
  const effectiveActiveTab = visibleTabs.some((tab) => tab.id === activeTab)
    ? activeTab
    : visibleTabs[0]?.id;
  const selectedTechnician = getTechnician(Number(selectedTechnicianId));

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

  function handleRoleChange(nextRole) {
    const nextTabs = getTabsForRole(nextRole);

    setCurrentRole(nextRole);
    setActiveTab(nextTabs[0]?.id || "check-in");
    setSelectedAppointmentId(null);
    setIsAppointmentModalOpen(false);
    handleClearCheckout();
    handleKioskStartOver();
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
      "Reset all demo data? This will clear new appointments, walk-ins, ticket items, checkout records, gift cards, and customer notes."
    );

    if (!confirmed) {
      return;
    }

    setAppointmentList(initialAppointments);
    setWalkIns([]);
    setTicketLineItems([]);
    setTicketStatus("draft");
    setCheckoutRecords([]);
    setGiftCards([]);
    setGiftCardTransactions([]);
    setCustomerProfiles({});
    setStaffProfiles(getInitialStaffProfiles());
    setPhoneInput("");
    setMatchedAppointments([]);
    setSearchMessage("");
    setKioskSuccessMessage("");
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
    return true;
  }

  function handleJoinWalkInQueue() {
    const cleanInput = phoneInput.trim();
    const normalizedInput = normalizePhone(cleanInput);

    if (!normalizedInput) {
      setSearchMessage(
        "Please enter a phone number before joining the walk-in queue."
      );
      return false;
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
    return true;
  }

  function handleKioskStartOver() {
    setPhoneInput("");
    setMatchedAppointments([]);
    setSearchMessage("");
    setKioskSuccessMessage("");
  }

  function handleKioskFindAppointment() {
    setKioskSuccessMessage("");
    handleFindAppointment();
  }

  function handleKioskCustomerCheckIn(appointmentId) {
    const checkedIn = handleCustomerCheckIn(appointmentId);

    if (checkedIn) {
      setKioskSuccessMessage("You’re checked in! Please have a seat.");
    }
  }

  function handleKioskJoinWalkInQueue() {
    const joinedQueue = handleJoinWalkInQueue();

    if (joinedQueue) {
      setKioskSuccessMessage(
        "You’re on the walk-in list. We’ll call you soon."
      );
    }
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
  const frontDeskTicketAppointments = appointmentList.filter((appointment) =>
    ["in_service", "completed", "ready_for_checkout"].includes(
      appointment.status
    )
  );
  const technicianAppointments = appointmentList.filter(
    (appointment) => appointment.technicianId === Number(selectedTechnicianId)
  );
  const technicianTicketLineItems = ticketLineItems.filter(
    (item) => item.technicianId === Number(selectedTechnicianId)
  );
  const currentTechnicianAppointment = getCurrentTechnicianAppointment(
    technicianAppointments
  );
  const summaryCardsByRole = {
    owner: [
      {
        label: "Today’s Appointments",
        value: appointmentList.length,
        icon: CalendarDays,
        accent: "sky",
      },
      {
        label: "Expected Revenue",
        value: `$${expectedRevenue}`,
        icon: DollarSign,
        accent: "emerald",
      },
      {
        label: "Checked In",
        value: checkedInCount,
        icon: CheckCircle2,
        accent: "emerald",
      },
      {
        label: "In Service",
        value: inServiceCount,
        icon: Scissors,
        accent: "violet",
      },
      {
        label: "Walk-ins Waiting",
        value: walkIns.length,
        icon: Users,
        accent: "amber",
      },
    ],
    front_desk: [
      {
        label: "Today’s Appointments",
        value: appointmentList.length,
        icon: CalendarDays,
        accent: "sky",
      },
      {
        label: "Checked In",
        value: checkedInCount,
        icon: CheckCircle2,
        accent: "emerald",
      },
      {
        label: "In Service",
        value: inServiceCount,
        icon: Scissors,
        accent: "violet",
      },
      {
        label: "Ready Checkout",
        value: readyCheckoutAppointments.length,
        icon: CreditCard,
        accent: "amber",
      },
      {
        label: "Walk-ins Waiting",
        value: walkIns.length,
        icon: Users,
        accent: "amber",
      },
    ],
    technician: [
      {
        label: "My Appointments",
        value: technicianAppointments.length,
        icon: CalendarDays,
        accent: "violet",
      },
      {
        label: "My Checked In",
        value: technicianAppointments.filter(
          (appointment) => appointment.status === "checked_in"
        ).length,
        icon: CheckCircle2,
        accent: "emerald",
      },
      {
        label: "My In Service",
        value: technicianAppointments.filter(
          (appointment) => appointment.status === "in_service"
        ).length,
        icon: Scissors,
        accent: "sky",
      },
      {
        label: "My Tickets",
        value: technicianTicketLineItems.length,
        icon: ReceiptText,
        accent: "pink",
      },
      {
        label: "My Paid Jobs",
        value: checkoutRecords.filter(
          (record) => record.technicianId === Number(selectedTechnicianId)
        ).length,
        icon: WalletCards,
        accent: "emerald",
      },
    ],
  };
  const summaryCards = summaryCardsByRole[currentRole] || summaryCardsByRole.owner;
  const canCreateAppointments =
    currentRole === "owner" || currentRole === "front_desk";
  const canResetDemoData = currentRole === "owner";

  if (currentRole === "kiosk") {
    return (
      <div className="clay-app relative min-h-screen overflow-hidden text-[var(--clay-text)]">
        <span className="clay-blob left-[-7rem] top-16 h-80 w-80 bg-pink-300/35" />
        <span className="clay-blob right-[-6rem] top-24 h-96 w-96 bg-sky-300/35" />
        <span className="clay-blob bottom-[-8rem] left-1/4 h-[28rem] w-[28rem] bg-violet-300/30" />

        <div className="relative z-10 mx-auto flex min-h-screen max-w-6xl flex-col px-5 py-5 md:px-8">
          <div className="flex justify-end">
            <div className="clay-glass rounded-[32px] p-2">
              <p className="mb-2 px-2 text-xs font-extrabold text-[var(--clay-muted)]">
                Demo role
              </p>
              <RoleSwitcher
                currentRole={currentRole}
                onRoleChange={handleRoleChange}
              />
            </div>
          </div>

          <KioskCheckInApp
            phoneInput={phoneInput}
            setPhoneInput={setPhoneInput}
            matchedAppointments={matchedAppointments}
            searchMessage={searchMessage}
            successMessage={kioskSuccessMessage}
            onFindAppointment={handleKioskFindAppointment}
            onCustomerCheckIn={handleKioskCustomerCheckIn}
            onJoinWalkInQueue={handleKioskJoinWalkInQueue}
            onStartOver={handleKioskStartOver}
          />
        </div>
      </div>
    );
  }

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

          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <RoleSwitcher
              currentRole={currentRole}
              onRoleChange={handleRoleChange}
            />

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              {canResetDemoData && (
                <ClayButton
                  type="button"
                  variant="soft"
                  onClick={handleResetDemoData}
                  className="min-h-11 px-4"
                >
                  Reset Demo
                </ClayButton>
              )}

              {canCreateAppointments && (
                <ClayButton
                  type="button"
                  variant="primary"
                  onClick={() => setIsAppointmentModalOpen(true)}
                  className="min-h-11 px-4"
                >
                  <Plus className="h-4 w-4" />
                  New Appointment
                </ClayButton>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-7xl space-y-6 px-6 py-6">
        {currentRole === "technician" && (
          <TechnicianSelector
            selectedTechnicianId={selectedTechnicianId}
            onTechnicianChange={setSelectedTechnicianId}
          />
        )}

        {currentRole === "front_desk" && (
          <FrontDeskWorkflowBanner
            walkInCount={walkIns.length}
            readyCheckoutCount={readyCheckoutAppointments.length}
          />
        )}

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {summaryCards.map((card) => (
            <StatCard
              key={card.label}
              label={card.label}
              value={card.value}
              icon={card.icon}
              accent={card.accent}
            />
          ))}
        </section>

        <WorkspaceTabs
          tabs={visibleTabs}
          activeTab={effectiveActiveTab}
          onTabChange={setActiveTab}
        />

        {currentRole !== "kiosk" && effectiveActiveTab === "schedule" && (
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

        {currentRole !== "kiosk" && effectiveActiveTab === "check-in" && (
          <>
            {currentRole === "front_desk" && (
              <FrontDeskQueueBanner count={walkIns.length} />
            )}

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
          </>
        )}

        {(currentRole === "owner" || currentRole === "front_desk") &&
          effectiveActiveTab === "customers" && (
            <CustomersPanel
              appointmentList={appointmentList}
              customerProfiles={customerProfiles}
              setCustomerProfiles={setCustomerProfiles}
            />
          )}

        {currentRole !== "kiosk" && effectiveActiveTab === "service-ticket" && (
          <>
            {currentRole === "front_desk" ? (
              <FrontDeskTicketsPanel
                appointments={frontDeskTicketAppointments}
                lineItems={ticketLineItems}
                setLineItems={setTicketLineItems}
                ticketStatus={ticketStatus}
                onSubmitTicket={handleSubmitTicket}
                onSelectAppointment={setSelectedAppointmentId}
              />
            ) : (
              <ServiceTicketBuilder
                lineItems={ticketLineItems}
                setLineItems={setTicketLineItems}
                ticketStatus={ticketStatus}
                onSubmitTicket={handleSubmitTicket}
              />
            )}
          </>
        )}

        {currentRole !== "kiosk" && effectiveActiveTab === "checkout" && (
          <CheckoutPanel
            readyAppointments={readyCheckoutAppointments}
            selectedCheckoutAppointmentId={selectedCheckoutAppointmentId}
            checkoutForm={checkoutForm}
            setCheckoutForm={setCheckoutForm}
            checkoutRecords={checkoutRecords}
            showOwnerFinancials={currentRole === "owner"}
            onOpenCheckout={handleOpenCheckout}
            onClearCheckout={handleClearCheckout}
            onMarkPaid={handleMarkAppointmentPaid}
          />
        )}

        {(currentRole === "owner" || currentRole === "front_desk") &&
          effectiveActiveTab === "gift-cards" && (
            <GiftCardsPanel
              currentRole={currentRole}
              giftCards={giftCards}
              setGiftCards={setGiftCards}
              giftCardTransactions={giftCardTransactions}
              setGiftCardTransactions={setGiftCardTransactions}
            />
          )}

        {currentRole === "owner" && effectiveActiveTab === "staff" && (
          <StaffManagementPanel
            staffProfiles={staffProfiles}
            setStaffProfiles={setStaffProfiles}
          />
        )}

        {currentRole === "technician" &&
          effectiveActiveTab === "my-schedule" && (
            <TechnicianSchedule
              appointments={technicianAppointments}
              technician={selectedTechnician}
              onSelectAppointment={setSelectedAppointmentId}
            />
          )}

        {currentRole === "technician" &&
          effectiveActiveTab === "current-customer" && (
            <CurrentCustomerPanel
              appointment={currentTechnicianAppointment}
              technician={selectedTechnician}
              onUpdateStatus={handleUpdateAppointmentStatus}
            />
          )}

        {currentRole === "technician" && effectiveActiveTab === "my-tickets" && (
          <TechnicianTickets
            lineItems={technicianTicketLineItems}
            technician={selectedTechnician}
          />
        )}

        {currentRole === "technician" && effectiveActiveTab === "my-payout" && (
          <TechnicianPayout
            lineItems={technicianTicketLineItems}
            checkoutRecords={checkoutRecords}
            technician={selectedTechnician}
          />
        )}

        {currentRole === "owner" && effectiveActiveTab === "money" && (
          <MoneyPreview lineItems={ticketLineItems} />
        )}

        {currentRole === "owner" && effectiveActiveTab === "reports" && (
          <ReportsPanel
            appointmentList={appointmentList}
            checkoutRecords={checkoutRecords}
            walkIns={walkIns}
            giftCardTransactions={giftCardTransactions}
          />
        )}
      </main>

      {canCreateAppointments && (
        <AppointmentModal
          isOpen={isAppointmentModalOpen}
          onClose={() => setIsAppointmentModalOpen(false)}
          onCreateAppointment={handleCreateAppointment}
          timeSlots={timeSlots}
          existingAppointments={appointmentList}
        />
      )}

      <AppointmentDetailsDrawer
        appointment={selectedAppointment}
        onClose={() => setSelectedAppointmentId(null)}
        onUpdateStatus={handleUpdateAppointmentStatus}
      />
    </div>
  );
}

export default App;
