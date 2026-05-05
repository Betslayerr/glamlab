import { useState } from "react";
import { CalendarPlus, X } from "lucide-react";
import { ClayButton, ClayField, ClayIconOrb } from "./ui/Clay";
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#332F3A]/24 px-4 py-6 backdrop-blur-sm">
      <div className="clay-glass max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-[40px] p-6">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <ClayIconOrb icon={CalendarPlus} tone="pink" />

            <div>
              <p className="text-sm font-extrabold text-[var(--clay-pink)]">
                GlamLab Booking
              </p>

              <h2 className="mt-1 text-3xl font-black tracking-tight text-[var(--clay-text)]">
                New Appointment
              </h2>

              <p className="mt-1 text-sm font-bold text-[var(--clay-muted)]">
                Create a new appointment and place it directly on the salon board.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close new appointment modal"
            className="clay-focus clay-pressed rounded-full p-3 text-[var(--clay-muted)] transition hover:-translate-y-0.5 hover:text-[var(--clay-text)] active:scale-95"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {errorMessage && (
          <div className="mb-5 rounded-[28px] bg-rose-100/80 p-4 shadow-[inset_8px_8px_18px_rgba(225,29,72,0.08),inset_-8px_-8px_18px_rgba(255,255,255,0.82)]">
            <p className="text-sm font-extrabold text-rose-700">{errorMessage}</p>
          </div>
        )}

        <div className="grid gap-4 md:grid-cols-2">
          <ClayField label="Customer">
            <select
              value={customerId}
              onChange={(event) => setCustomerId(event.target.value)}
              className="clay-input clay-focus text-sm font-bold"
            >
              <option value="">Select customer</option>
              {customers.map((customer) => (
                <option key={customer.id} value={customer.id}>
                  {customer.name} — {customer.phone}
                </option>
              ))}
            </select>
          </ClayField>

          <ClayField label="Service">
            <select
              value={serviceId}
              onChange={(event) => setServiceId(event.target.value)}
              className="clay-input clay-focus text-sm font-bold"
            >
              <option value="">Select service</option>
              {services.map((service) => (
                <option key={service.id} value={service.id}>
                  {service.name} — {service.priceLabel || `$${service.price}`}
                </option>
              ))}
            </select>
          </ClayField>

          <ClayField label="Technician">
            <select
              value={technicianId}
              onChange={(event) => setTechnicianId(event.target.value)}
              className="clay-input clay-focus text-sm font-bold"
            >
              <option value="">Select technician</option>
              {technicians.map((technician) => (
                <option key={technician.id} value={technician.id}>
                  {technician.name}
                </option>
              ))}
            </select>
          </ClayField>

          <ClayField label="Start Time">
            <select
              value={startTime}
              onChange={(event) => setStartTime(event.target.value)}
              className="clay-input clay-focus text-sm font-bold"
            >
              <option value="">Select start time</option>
              {timeSlots.map((time) => (
                <option key={time} value={time}>
                  {time}
                </option>
              ))}
            </select>
          </ClayField>

          <ClayField label="Status">
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              className="clay-input clay-focus text-sm font-bold"
            >
              <option value="booked">Booked</option>
              <option value="confirmed">Confirmed</option>
              <option value="checked_in">Checked In</option>
            </select>
          </ClayField>

          <ClayField label="Notes">
            <input
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Preference, color, shape, special request..."
              className="clay-input clay-focus text-sm font-bold"
            />
          </ClayField>
        </div>

        <div className="clay-pressed mt-5 rounded-[32px] p-4">
          <p className="text-sm font-black text-[var(--clay-text)]">
            Appointment Preview
          </p>

          <div className="mt-3 grid gap-3 text-sm font-bold text-[var(--clay-muted)] md:grid-cols-2">
            <p>
              Customer:{" "}
              <span className="font-black text-[var(--clay-text)]">
                {selectedCustomer?.name || "Not selected"}
              </span>
            </p>

            <p>
              Service:{" "}
              <span className="font-black text-[var(--clay-text)]">
                {selectedService?.name || "Not selected"}
              </span>
            </p>

            <p>
              Technician:{" "}
              <span className="font-black text-[var(--clay-text)]">
                {selectedTechnician?.name || "Not selected"}
              </span>
            </p>

            <p>
              Time:{" "}
              <span className="font-black text-[var(--clay-text)]">
                {startTime && endTime
                  ? `${startTime} - ${endTime}`
                  : "Not selected"}
              </span>
            </p>

            <p>
              Price:{" "}
              <span className="font-black text-[var(--clay-text)]">
                {selectedService
                  ? selectedService.priceLabel || `$${selectedService.price}`
                  : "Not selected"}
              </span>
            </p>

            <p>
              Duration:{" "}
              <span className="font-black text-[var(--clay-text)]">
                {selectedService
                  ? `${selectedService.duration} min`
                  : "Not selected"}
              </span>
            </p>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3">
          <ClayButton
            type="button"
            variant="soft"
            onClick={handleClose}
            className="px-4 py-2"
          >
            Cancel
          </ClayButton>

          <ClayButton
            type="button"
            variant="primary"
            onClick={handleSave}
            className="px-5 py-2"
          >
            Save Appointment
          </ClayButton>
        </div>
      </div>
    </div>
  );
}

export default AppointmentModal;
