import { useState } from "react";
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

function normalizePhone(phone) {
  return String(phone || "").replace(/\D/g, "");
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
    if (typeof onClick === "function") {
      onClick();
    }
  }
  return (
    <button
      type="button"
      onClick={handleCardClick}
      className={`w-full rounded-xl border border-l-4 border-slate-200 bg-white p-3 text-left shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md active:scale-[0.98] ${
        statusColorMap[appointment.status] || "border-l-slate-200"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-bold leading-tight text-slate-900">
            {displayName}
          </h3>
          <p className="mt-1 line-clamp-2 text-xs font-medium text-slate-600">
            {service?.name}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {appointment.startTime} - {appointment.endTime}
          </p>
        </div>
        <span
          className={`shrink-0 rounded-full border px-2 py-0.5 text-xs font-semibold ${statusStyle}`}
        >
          {formatStatus(appointment.status)}
        </span>
      </div>
      <div className="mt-2 flex items-center justify-between text-xs">
        <span className="font-semibold text-slate-900">
          ${service?.price}
        </span>
        <span className="font-medium text-slate-400">
          Click to open
        </span>
      </div>
      {displayPhone && (
        <p className="mt-1.5 truncate text-xs text-slate-400">
          📱 {displayPhone}
        </p>
      )}
      {appointment.checkedInAt && (
        <p className="mt-1.5 rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
          ✓ Checked in at {appointment.checkedInAt}
        </p>
      )}
      <div className="mt-3 rounded-lg bg-slate-100 px-2 py-1 text-center text-xs font-semibold text-slate-700">
        View details
      </div>
    </button>
  );
}

function CheckInKiosk({
  phoneInput,
  setPhoneInput,
  matchedAppointment,
  searchMessage,
  onFindAppointment,
  onCustomerCheckIn,
  onJoinWalkInQueue,
}) {
  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-5">
        <p className="text-sm font-semibold uppercase tracking-wide text-emerald-600">
          Customer Kiosk
        </p>

        <h2 className="mt-1 text-xl font-bold">Customer Check-in</h2>

        <p className="mt-1 text-sm text-slate-500">
          Customers enter their phone number to check in or join the walk-in queue.
        </p>
      </div>

      <div className="flex flex-col gap-3 md:flex-row">
        <input
          value={phoneInput}
          onChange={(event) => setPhoneInput(event.target.value)}
          placeholder="Enter phone number, e.g. 325-555-1234"
          className="flex-1 rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-slate-900"
        />

        <button
          onClick={onFindAppointment}
          className="rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-700"
        >
          Find Appointment
        </button>
      </div>

      {searchMessage && (
        <p className="mt-4 rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
          {searchMessage}
        </p>
      )}

      {matchedAppointment && (
        <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
          <p className="text-sm font-semibold text-emerald-700">
            Appointment Found
          </p>

          <h3 className="mt-2 text-lg font-bold text-slate-900">
            {matchedAppointment.customer?.name}
          </h3>

          <p className="mt-1 text-sm text-slate-600">
            {matchedAppointment.service?.name} with{" "}
            {matchedAppointment.technician?.name}
          </p>

          <p className="mt-1 text-sm text-slate-600">
            Time: {matchedAppointment.appointment.startTime} -{" "}
            {matchedAppointment.appointment.endTime}
          </p>

          <button
            onClick={() => onCustomerCheckIn(matchedAppointment.appointment.id)}
            className="mt-4 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            Check In Customer
          </button>
        </div>
      )}

      {searchMessage === "No appointment found for this phone number today." && (
        <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <p className="text-sm font-semibold text-amber-700">
            Walk-in Option
          </p>

          <p className="mt-1 text-sm text-slate-600">
            Add this customer to the walk-in queue. A technician can claim them
            when available.
          </p>

          <button
            onClick={onJoinWalkInQueue}
            className="mt-4 rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-600"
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
      <div className="mb-5 flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-amber-600">
            Front Desk
          </p>

          <h2 className="mt-1 text-xl font-bold">Walk-in Queue</h2>

          <p className="mt-1 text-sm text-slate-500">
            Walk-ins wait here until an available tech claims the customer.
          </p>
        </div>

        <span className="rounded-full bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-700">
          {walkIns.length} waiting
        </span>
      </div>

      {walkIns.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-400">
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
                  <p className="font-semibold text-slate-900">
                    {index + 1}. {walkIn.name}
                  </p>

                  <p className="text-sm text-slate-500">Phone: {walkIn.phone}</p>

                  <p className="text-xs text-slate-400">
                    Checked in at {walkIn.checkedInAt}
                  </p>
                </div>

                <button
                  onClick={() => onOpenClaimForm(walkIn)}
                  className="rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-700"
                >
                  Claim
                </button>
              </div>

              {claimForm.walkInId === walkIn.id && (
                <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-4">
                  <p className="mb-3 text-sm font-semibold text-slate-900">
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
                      className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
                    >
                      Add to Calendar
                    </button>

                    <button
                      onClick={onCancelClaim}
                      className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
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

function App() {
  const [appointmentList, setAppointmentList] = useState(initialAppointments);
  const [phoneInput, setPhoneInput] = useState("");
  const [matchedAppointment, setMatchedAppointment] = useState(null);
  const [searchMessage, setSearchMessage] = useState("");
  const [walkIns, setWalkIns] = useState([]);
  const [ticketLineItems, setTicketLineItems] = useState([]);
  const [ticketStatus, setTicketStatus] = useState("draft");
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
    setMatchedAppointment(null);
    setSearchMessage("Please enter a phone number.");
    return;
  }

  const customer = customers.find(
    (item) => normalizePhone(item.phone) === normalizedInput
  );

  if (!customer) {
    setMatchedAppointment(null);
    setSearchMessage(
      `No customer found for ${cleanInput}. Try entering the 10-digit phone number.`
    );
    return;
  }

  const appointment = appointmentList.find(
    (item) => item.customerId === customer.id && item.status !== "cancelled"
  );

  if (!appointment) {
    setMatchedAppointment(null);
    setSearchMessage(
      `${customer.name} was found, but no active appointment was found today.`
    );
    return;
  }

  if (appointment.status === "checked_in") {
    setMatchedAppointment(null);
    setSearchMessage(`${customer.name} is already checked in.`);
    return;
  }

  const service = getService(appointment.serviceId);
  const technician = getTechnician(appointment.technicianId);

  setMatchedAppointment({
    appointment,
    customer,
    service,
    technician,
  });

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

    setMatchedAppointment(null);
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
  setMatchedAppointment(null);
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
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">GlamLab</h1>

            <p className="text-sm text-slate-500">
              Smart scheduling system for nail salons
            </p>
          </div>

          <button
            onClick={() => setIsAppointmentModalOpen(true)}
            className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700"
          >
            New Appointment
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-6">
        <section className="grid gap-4 md:grid-cols-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Today&apos;s Appointments</p>
            <h2 className="mt-2 text-3xl font-bold">
              {appointmentList.length}
            </h2>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Expected Revenue</p>
            <h2 className="mt-2 text-3xl font-bold">${expectedRevenue}</h2>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Checked In</p>
            <h2 className="mt-2 text-3xl font-bold">{checkedInCount}</h2>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">In Service</p>
            <h2 className="mt-2 text-3xl font-bold">{inServiceCount}</h2>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Walk-ins Waiting</p>
            <h2 className="mt-2 text-3xl font-bold">{walkIns.length}</h2>
          </div>
        </section>

        <section className="mt-6 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <CheckInKiosk
            phoneInput={phoneInput}
            setPhoneInput={setPhoneInput}
            matchedAppointment={matchedAppointment}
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

        <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold">Appointment Board</h2>

              <p className="text-sm text-slate-500">
                Track appointments, walk-ins, technicians, and live service
                status in one place.
              </p>
            </div>

            <span className="rounded-full bg-emerald-100 px-3 py-1 text-sm font-medium text-emerald-700">
              Live Day View
            </span>
          </div>

          <div className="overflow-x-auto">
            <div className="grid min-w-[900px] grid-cols-[80px_repeat(4,1fr)] gap-2">
              <div className="rounded-lg bg-slate-100 p-3 text-xs font-bold text-slate-600 uppercase tracking-wider">
                Time
              </div>

              {technicians.map((tech) => (
                <div
                  key={tech.id}
                  className="rounded-lg bg-gradient-to-b from-slate-800 to-slate-900 p-3 shadow-sm"
                >
                  <p className="text-sm font-bold text-white leading-tight">{tech.name}</p>
                  <p className="mt-1 text-xs font-medium text-slate-300">
                    {tech.skills.slice(0, 2).join(" • ")}
                  </p>
                </div>
              ))}

              {timeSlots.map((time) => (
                <div key={time} className="contents">
                  <div className="rounded-lg bg-slate-100 p-3 text-xs font-bold text-slate-600 uppercase tracking-wider flex items-center justify-center">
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
                        className="min-h-[140px] rounded-lg bg-white border border-slate-200 p-2 transition-colors duration-200 hover:bg-slate-50"
                      >
                        {appointment ? (
                          <AppointmentCard 
                            appointment={appointment}
                            onClick={() => setSelectedAppointmentId(appointment.id)}
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center">
                            <span className="text-xs text-slate-300 font-medium">—</span>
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

        <ServiceTicketBuilder
          lineItems={ticketLineItems}
          setLineItems={setTicketLineItems}
          ticketStatus={ticketStatus}
          onSubmitTicket={handleSubmitTicket}
        />

        <MoneyPreview lineItems={ticketLineItems} />
      </main>

      <AppointmentModal
        isOpen={isAppointmentModalOpen}
        onClose={() => setIsAppointmentModalOpen(false)}
        onCreateAppointment={handleCreateAppointment}
        timeSlots={timeSlots}
        existingAppointments={appointmentList}
      />

      {selectedAppointment && (
        <div className="fixed inset-0 z-30 bg-slate-900/20 transition-opacity duration-200" 
          onClick={() => setSelectedAppointmentId(null)} 
        />
      )}

      {selectedAppointment && (
        <div className="fixed right-0 top-0 h-screen w-full max-w-md border-l border-slate-200 bg-white shadow-2xl z-40 overflow-y-auto transition-transform duration-200">
          <div className="sticky top-0 bg-white border-b border-slate-200 p-6 flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">Appointment Details</h2>
            <button
              onClick={() => setSelectedAppointmentId(null)}
              className="rounded-full bg-slate-100 p-2 text-slate-600 hover:bg-slate-200 transition-colors"
            >
              ✕
            </button>
          </div>

          <div className="p-6 space-y-5">
            {(() => {
              const customer = selectedAppointment.customerId
                ? getCustomer(selectedAppointment.customerId)
                : null;
              const service = getService(selectedAppointment.serviceId);
              const technician = getTechnician(selectedAppointment.technicianId);
              const statusStyle = getStatusStyle(selectedAppointment.status);

              return (
                <>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Customer</p>
                    <h3 className="mt-2 text-xl font-bold text-slate-900">
                      {customer?.name || selectedAppointment.walkInName || "Walk-in Customer"}
                    </h3>
                    {(customer?.phone || selectedAppointment.walkInPhone) && (
                      <p className="mt-1 text-sm text-slate-600">
                        📱 {customer?.phone || selectedAppointment.walkInPhone}
                      </p>
                    )}
                  </div>

                  <div className="border-t border-slate-200 pt-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Service</p>
                    <p className="mt-2 text-base font-semibold text-slate-900">{service?.name}</p>
                    <p className="mt-1 text-sm text-slate-600">${service?.price} • {service?.duration} min</p>
                  </div>

                  <div className="border-t border-slate-200 pt-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Appointment</p>
                    <div className="mt-2 space-y-1">
                      <p className="text-sm text-slate-900">
                        <span className="font-semibold">Time:</span> {selectedAppointment.startTime} - {selectedAppointment.endTime}
                      </p>
                      <p className="text-sm text-slate-900">
                        <span className="font-semibold">Technician:</span> {technician?.name}
                      </p>
                      <p className="mt-2">
                        <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${statusStyle}`}>
                          {formatStatus(selectedAppointment.status)}
                        </span>
                      </p>
                    </div>
                  </div>

                  {selectedAppointment.checkedInAt && (
                    <div className="border-t border-slate-200 pt-4">
                      <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-700">
                        ✓ Checked in at {selectedAppointment.checkedInAt}
                      </p>
                    </div>
                  )}

                  {customer && (
                    <div className="border-t border-slate-200 pt-4">
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-3">Customer Preferences</p>
                      <div className="space-y-2">
                        {customer.favoriteShape && (
                          <div className="flex items-center justify-between bg-slate-50 rounded-lg p-3">
                            <span className="text-sm text-slate-600">Favorite Shape:</span>
                            <span className="text-sm font-semibold text-slate-900">{customer.favoriteShape}</span>
                          </div>
                        )}
                        {customer.favoriteColor && (
                          <div className="flex items-center justify-between bg-slate-50 rounded-lg p-3">
                            <span className="text-sm text-slate-600">Favorite Color:</span>
                            <span className="text-sm font-semibold text-slate-900">{customer.favoriteColor}</span>
                          </div>
                        )}
                        {customer.lastServiceId && (
                          <div className="flex items-center justify-between bg-slate-50 rounded-lg p-3">
                            <span className="text-sm text-slate-600">Last Service:</span>
                            <span className="text-sm font-semibold text-slate-900">{customer.lastServiceId}</span>
                          </div>
                        )}
                        {customer.preferredTechId && (
                          <div className="flex items-center justify-between bg-slate-50 rounded-lg p-3">
                            <span className="text-sm text-slate-600">Preferred Tech:</span>
                            <span className="text-sm font-semibold text-slate-900">{getTechnician(customer.preferredTechId)?.name}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {selectedAppointment.notes && (
                    <div className="border-t border-slate-200 pt-4">
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">Notes</p>
                      <p className="text-sm text-slate-700 bg-slate-50 rounded-lg p-3">{selectedAppointment.notes}</p>
                    </div>
                  )}
                </>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;