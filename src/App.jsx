import ServiceTicketBuilder from "./components/ServiceTicketBuilder";
import MoneyPreview from "./components/MoneyPreview";
import { useState } from "react";
import { appointments as initialAppointments } from "./data/appointments";
import { customers } from "./data/customers";
import { services } from "./data/services";
import { technicians } from "./data/technicians";

const timeSlots = ["10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00"];

function getCustomer(customerId) {
  return customers.find((customer) => customer.id === customerId);
}

function getService(serviceId) {
  return services.find((service) => service.id === serviceId);
}

function getTechnician(technicianId) {
  return technicians.find((tech) => tech.id === technicianId);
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

function AppointmentCard({ appointment }) {
  const customer = getCustomer(appointment.customerId);
  const service = getService(appointment.serviceId);
  const statusStyle = getStatusStyle(appointment.status);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="font-semibold text-slate-900">{customer?.name}</h3>
          <p className="mt-1 text-sm text-slate-500">{service?.name}</p>
        </div>

        <span className={`rounded-full border px-2 py-1 text-xs font-semibold ${statusStyle}`}>
          {formatStatus(appointment.status)}
        </span>
      </div>

      <div className="mt-3 flex items-center justify-between text-sm">
        <span className="text-slate-500">
          {appointment.startTime} - {appointment.endTime}
        </span>
        <span className="font-semibold text-slate-900">${service?.price}</span>
      </div>

      {appointment.checkedInAt && (
        <p className="mt-2 rounded-lg bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-700">
          Checked in at {appointment.checkedInAt}
        </p>
      )}

      {appointment.notes && (
        <p className="mt-2 text-xs text-slate-400">{appointment.notes}</p>
      )}
    </div>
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
          Customers enter their phone number at the front desk to check in for an appointment or join the walk-in queue.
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
            {matchedAppointment.service?.name} with {matchedAppointment.technician?.name}
          </p>

          <p className="mt-1 text-sm text-slate-600">
            Time: {matchedAppointment.appointment.startTime} - {matchedAppointment.appointment.endTime}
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
          <p className="text-sm font-semibold text-amber-700">Walk-in Option</p>
          <p className="mt-1 text-sm text-slate-600">
            If the customer does not have an appointment, add them to the walk-in queue so the front desk can assign a technician later.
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

function WalkInQueue({ walkIns }) {
  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-amber-600">
            Front Desk
          </p>
          <h2 className="mt-1 text-xl font-bold">Walk-in Queue</h2>
          <p className="mt-1 text-sm text-slate-500">
            Walk-ins wait here until the front desk assigns a technician.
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
              className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 p-4"
            >
              <div>
                <p className="font-semibold text-slate-900">
                  {index + 1}. {walkIn.name}
                </p>
                <p className="text-sm text-slate-500">
                  Phone: {walkIn.phone}
                </p>
                <p className="text-xs text-slate-400">
                  Checked in at {walkIn.checkedInAt}
                </p>
              </div>

              <span className="rounded-full border border-amber-200 bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700">
                Waiting
              </span>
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

  function getCurrentTime() {
    return new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  function handleFindAppointment() {
    const cleanInput = phoneInput.trim();

    if (!cleanInput) {
      setMatchedAppointment(null);
      setSearchMessage("Please enter a phone number.");
      return;
    }

    const customer = customers.find((item) => item.phone === cleanInput);

    if (!customer) {
      setMatchedAppointment(null);
      setSearchMessage("No appointment found for this phone number today.");
      return;
    }

    const appointment = appointmentList.find(
      (item) => item.customerId === customer.id && item.status !== "cancelled"
    );

    if (!appointment) {
      setMatchedAppointment(null);
      setSearchMessage("No appointment found for this phone number today.");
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
    setSearchMessage("Customer checked in successfully. The calendar has been updated.");
    setPhoneInput("");
  }

  function handleJoinWalkInQueue() {
    const cleanInput = phoneInput.trim();

    if (!cleanInput) {
      setSearchMessage("Please enter a phone number before joining the walk-in queue.");
      return;
    }

    const existingCustomer = customers.find((customer) => customer.phone === cleanInput);

    const walkIn = {
      id: Date.now(),
      name: existingCustomer?.name || "Walk-in Customer",
      phone: cleanInput,
      status: "waiting",
      checkedInAt: getCurrentTime(),
    };

    setWalkIns((currentWalkIns) => [...currentWalkIns, walkIn]);
    setMatchedAppointment(null);
    setSearchMessage("Walk-in customer added to queue. Front desk can assign a technician later.");
    setPhoneInput("");
  }

  function handleSubmitTicket() {
    if (ticketLineItems.length === 0) {
    alert("Please add at least one service before submitting the ticket.");
    return;
  }

  setTicketStatus("ready_for_checkout");
  }

  const checkedInCount = appointmentList.filter(
    (appointment) => appointment.status === "checked_in"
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

          <button className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white">
            New Appointment
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-6">
        <section className="grid gap-4 md:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Today&apos;s Appointments</p>
            <h2 className="mt-2 text-3xl font-bold">{appointmentList.length}</h2>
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

          <WalkInQueue walkIns={walkIns} />
        </section>

        <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold">Appointment Board</h2>
              <p className="text-sm text-slate-500">
                Track customers, services, technicians, and check-in status in one place.
              </p>
            </div>

            <span className="rounded-full bg-emerald-100 px-3 py-1 text-sm font-medium text-emerald-700">
              Live Day View
            </span>
          </div>

          <div className="overflow-x-auto">
            <div className="grid min-w-[900px] grid-cols-[90px_repeat(4,1fr)] gap-3">
              <div className="rounded-xl bg-slate-50 p-3 text-sm font-semibold text-slate-500">
                Time
              </div>

              {technicians.map((tech) => (
                <div
                  key={tech.id}
                  className="rounded-xl bg-slate-900 p-3 text-sm font-semibold text-white"
                >
                  {tech.name}
                  <p className="mt-1 text-xs font-normal text-slate-300">
                    {tech.skills.slice(0, 2).join(" • ")}
                  </p>
                </div>
              ))}

              {timeSlots.map((time) => (
                <div key={time} className="contents">
                  <div className="rounded-xl bg-slate-50 p-3 text-sm font-medium text-slate-500">
                    {time}
                  </div>

                  {technicians.map((tech) => {
                    const appointment = appointmentList.find(
                      (item) =>
                        item.technicianId === tech.id && item.startTime === time
                    );

                    return (
                      <div
                        key={`${tech.id}-${time}`}
                        className="min-h-[130px] rounded-xl border border-dashed border-slate-200 bg-slate-50 p-2"
                      >
                        {appointment ? (
                          <AppointmentCard appointment={appointment} />
                        ) : (
                          <div className="flex h-full items-center justify-center text-xs text-slate-300">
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
        <ServiceTicketBuilder
          lineItems={ticketLineItems}
          setLineItems={setTicketLineItems}
          ticketStatus={ticketStatus}
          onSubmitTicket={handleSubmitTicket}
        />
        <MoneyPreview lineItems={ticketLineItems} />
      </main>
    </div>
  );
}

export default App;