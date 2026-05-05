import { useState } from "react";
import { customers } from "../data/customers";
import { services } from "../data/services";
import { technicians } from "../data/technicians";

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

function AppointmentModal({ isOpen, onClose, onCreateAppointment, timeSlots, existingAppointments }) {
  const [customerId, setCustomerId] = useState("");
  const [serviceId, setServiceId] = useState("");
  const [technicianId, setTechnicianId] = useState("");
  const [startTime, setStartTime] = useState("");
  const [status, setStatus] = useState("booked");
  const [notes, setNotes] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  if (!isOpen) {
    return null;
  }

  const selectedService = services.find((service) => service.id === serviceId);

  const selectedCustomer = customers.find(
    (customer) => customer.id === Number(customerId)
  );

  const selectedTechnician = technicians.find(
    (technician) => technician.id === Number(technicianId)
  );

  const endTime =
    selectedService && startTime
      ? addMinutesToTime(startTime, selectedService.duration)
      : "";

  function resetForm() {
    setCustomerId("");
    setServiceId("");
    setTechnicianId("");
    setStartTime("");
    setStatus("booked");
    setNotes("");
    setErrorMessage("");
  }

  function handleSave() {
    if (!customerId || !serviceId || !technicianId || !startTime) {
      setErrorMessage("Please select customer, service, technician, and start time.");
      return;
    }

    const hasConflict = existingAppointments.some(
      (appointment) =>
        appointment.technicianId === Number(technicianId) &&
        appointment.startTime === startTime
    );

    if (hasConflict) {
      setErrorMessage("Conflict detected: this technician already has an appointment at this time.");
      return;
    }

    const newAppointment = {
      id: Date.now(),
      customerId: Number(customerId),
      technicianId: Number(technicianId),
      serviceId,
      startTime,
      endTime,
      status,
      checkedInAt: null,
      notes,
    };

    onCreateAppointment(newAppointment);
    resetForm();
    onClose();
  }

  function handleClose() {
    resetForm();
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4">
      <div className="w-full max-w-3xl rounded-3xl bg-white p-6 shadow-2xl">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-pink-600">
              GlamLab Booking
            </p>

            <h2 className="mt-1 text-2xl font-bold text-slate-900">
              New Appointment
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Create a new appointment and place it directly on the salon board.
            </p>
          </div>

          <button
            onClick={handleClose}
            className="rounded-full bg-slate-100 px-3 py-1 text-sm font-semibold text-slate-600 hover:bg-slate-200"
          >
            Close
          </button>
        </div>

        {errorMessage && (
          <div className="mb-5 rounded-2xl border border-red-200 bg-red-50 p-4">
            <p className="text-sm font-semibold text-red-700">{errorMessage}</p>
          </div>
        )}

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">
              Customer
            </label>

            <select
              value={customerId}
              onChange={(event) => setCustomerId(event.target.value)}
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-slate-900"
            >
              <option value="">Select customer</option>
              {customers.map((customer) => (
                <option key={customer.id} value={customer.id}>
                  {customer.name} — {customer.phone}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">
              Service
            </label>

            <select
              value={serviceId}
              onChange={(event) => setServiceId(event.target.value)}
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-slate-900"
            >
              <option value="">Select service</option>
              {services.map((service) => (
                <option key={service.id} value={service.id}>
                  {service.name} — {service.priceLabel || `$${service.price}`}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">
              Technician
            </label>

            <select
              value={technicianId}
              onChange={(event) => setTechnicianId(event.target.value)}
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-slate-900"
            >
              <option value="">Select technician</option>
              {technicians.map((technician) => (
                <option key={technician.id} value={technician.id}>
                  {technician.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">
              Start Time
            </label>

            <select
              value={startTime}
              onChange={(event) => setStartTime(event.target.value)}
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-slate-900"
            >
              <option value="">Select start time</option>
              {timeSlots.map((time) => (
                <option key={time} value={time}>
                  {time}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">
              Status
            </label>

            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-slate-900"
            >
              <option value="booked">Booked</option>
              <option value="confirmed">Confirmed</option>
              <option value="checked_in">Checked In</option>
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">
              Notes
            </label>

            <input
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Preference, color, shape, special request..."
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-slate-900"
            />
          </div>
        </div>

        <div className="mt-5 rounded-2xl bg-slate-50 p-4">
          <p className="text-sm font-semibold text-slate-900">
            Appointment Preview
          </p>

          <div className="mt-3 grid gap-3 text-sm text-slate-600 md:grid-cols-2">
            <p>
              Customer:{" "}
              <span className="font-semibold text-slate-900">
                {selectedCustomer?.name || "Not selected"}
              </span>
            </p>

            <p>
              Service:{" "}
              <span className="font-semibold text-slate-900">
                {selectedService?.name || "Not selected"}
              </span>
            </p>

            <p>
              Technician:{" "}
              <span className="font-semibold text-slate-900">
                {selectedTechnician?.name || "Not selected"}
              </span>
            </p>

            <p>
              Time:{" "}
              <span className="font-semibold text-slate-900">
                {startTime && endTime
                  ? `${startTime} - ${endTime}`
                  : "Not selected"}
              </span>
            </p>

            <p>
              Price:{" "}
              <span className="font-semibold text-slate-900">
                {selectedService
                  ? selectedService.priceLabel || `$${selectedService.price}`
                  : "Not selected"}
              </span>
            </p>

            <p>
              Duration:{" "}
              <span className="font-semibold text-slate-900">
                {selectedService
                  ? `${selectedService.duration} min`
                  : "Not selected"}
              </span>
            </p>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            onClick={handleClose}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
          >
            Cancel
          </button>

          <button
            onClick={handleSave}
            className="rounded-xl bg-slate-900 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-700"
          >
            Save Appointment
          </button>
        </div>
      </div>
    </div>
  );
}

export default AppointmentModal;