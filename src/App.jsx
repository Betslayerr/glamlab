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

function getStatusStyle(status) {
  const styles = {
    booked: "bg-slate-100 text-slate-700 border-slate-200",
    confirmed: "bg-blue-100 text-blue-700 border-blue-200",
    checked_in: "bg-emerald-100 text-emerald-700 border-emerald-200",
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

function AppointmentCard({ appointment, onCheckIn }) {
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

      {appointment.status !== "checked_in" && (
        <button
          onClick={() => onCheckIn(appointment.id)}
          className="mt-3 w-full rounded-xl bg-emerald-600 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          Check In
        </button>
      )}

      {appointment.notes && (
        <p className="mt-2 text-xs text-slate-400">{appointment.notes}</p>
      )}
    </div>
  );
}

function App() {
  const [appointmentList, setAppointmentList] = useState(initialAppointments);

  function handleCheckIn(appointmentId) {
    const now = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });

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
        <section className="grid gap-4 md:grid-cols-3">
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
                          <AppointmentCard
                            appointment={appointment}
                            onCheckIn={handleCheckIn}
                          />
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
      </main>
    </div>
  );
}

export default App;