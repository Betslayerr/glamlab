import { useState } from "react";
import { services } from "../data/services";
import { technicians } from "../data/technicians";

function getTechnicianName(technicianId) {
  return (
    technicians.find((technician) => technician.id === Number(technicianId))?.name ||
    "Unknown"
  );
}

function ServiceTicketBuilder() {
  const [lineItems, setLineItems] = useState([]);
  const [selectedServiceId, setSelectedServiceId] = useState("");
  const [selectedTechnicianId, setSelectedTechnicianId] = useState("");
  const [finalAmount, setFinalAmount] = useState("");
  const [note, setNote] = useState("");

  const selectedService = services.find((service) => service.id === selectedServiceId);

  function handleServiceChange(serviceId) {
    const service = services.find((item) => item.id === serviceId);

    setSelectedServiceId(serviceId);

    if (service) {
      setFinalAmount(String(service.price));
    }
  }

  function handleAddLineItem() {
    if (!selectedServiceId || !selectedTechnicianId || !finalAmount) {
      alert("Please select service, technician, and final amount.");
      return;
    }

    const amount = Number(finalAmount);

    if (Number.isNaN(amount) || amount <= 0) {
      alert("Please enter a valid final amount.");
      return;
    }

    const newLineItem = {
      id: Date.now(),
      serviceId: selectedService.id,
      serviceName: selectedService.name,
      category: selectedService.category,
      technicianId: Number(selectedTechnicianId),
      finalAmount: amount,
      note,
    };

    setLineItems((currentItems) => [...currentItems, newLineItem]);

    setSelectedServiceId("");
    setSelectedTechnicianId("");
    setFinalAmount("");
    setNote("");
  }

  function handleRemoveLineItem(lineItemId) {
    setLineItems((currentItems) =>
      currentItems.filter((item) => item.id !== lineItemId)
    );
  }

  const ticketTotal = lineItems.reduce((total, item) => total + item.finalAmount, 0);

  return (
    <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-5">
        <p className="text-sm font-semibold uppercase tracking-wide text-pink-600">
          Service Ticket
        </p>
        <h2 className="mt-1 text-xl font-bold">Build Service Ticket</h2>
        <p className="mt-1 text-sm text-slate-500">
          Technicians add the actual services performed before checkout. Each line item is tied to a technician for accurate 60/40 split.
        </p>
      </div>

      <div className="grid gap-3 lg:grid-cols-[1.4fr_1fr_0.7fr]">
        <select
          value={selectedServiceId}
          onChange={(event) => handleServiceChange(event.target.value)}
          className="rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-slate-900"
        >
          <option value="">Select service</option>
          {services.map((service) => (
            <option key={service.id} value={service.id}>
              {service.name} — {service.priceLabel || `$${service.price}`}
            </option>
          ))}
        </select>

        <select
          value={selectedTechnicianId}
          onChange={(event) => setSelectedTechnicianId(event.target.value)}
          className="rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-slate-900"
        >
          <option value="">Select technician</option>
          {technicians.map((technician) => (
            <option key={technician.id} value={technician.id}>
              {technician.name}
            </option>
          ))}
        </select>

        <input
          value={finalAmount}
          onChange={(event) => setFinalAmount(event.target.value)}
          placeholder="Final $"
          className="rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-slate-900"
        />
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-[1fr_auto]">
        <input
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="Note, e.g. long nails, chrome, design..."
          className="rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-slate-900"
        />

        <button
          onClick={handleAddLineItem}
          className="rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-700"
        >
          Add Line Item
        </button>
      </div>

      {selectedService && (
        <div className="mt-4 rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
          Selected: <span className="font-semibold">{selectedService.name}</span> •
          Category: {selectedService.category} •
          Estimated duration: {selectedService.duration} min
        </div>
      )}

      <div className="mt-5 rounded-2xl border border-slate-200">
        <div className="grid grid-cols-[1.2fr_0.8fr_0.7fr_0.8fr_auto] border-b border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-600">
          <span>Service</span>
          <span>Technician</span>
          <span>Amount</span>
          <span>Note</span>
          <span></span>
        </div>

        {lineItems.length === 0 ? (
          <div className="p-6 text-center text-sm text-slate-400">
            No services added yet.
          </div>
        ) : (
          lineItems.map((item) => (
            <div
              key={item.id}
              className="grid grid-cols-[1.2fr_0.8fr_0.7fr_0.8fr_auto] items-center border-b border-slate-100 px-4 py-3 text-sm text-slate-700 last:border-b-0"
            >
              <span>
                <span className="font-semibold">{item.serviceName}</span>
                <p className="text-xs text-slate-400">{item.category}</p>
              </span>
              <span>{getTechnicianName(item.technicianId)}</span>
              <span className="font-semibold">${item.finalAmount}</span>
              <span className="text-slate-500">{item.note || "—"}</span>
              <button
                onClick={() => handleRemoveLineItem(item.id)}
                className="rounded-lg px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50"
              >
                Remove
              </button>
            </div>
          ))
        )}
      </div>

      <div className="mt-5 flex items-center justify-between rounded-2xl bg-pink-50 p-4">
        <div>
          <p className="text-sm font-semibold text-pink-700">Ticket Total</p>
          <p className="text-xs text-pink-600">
            This total will be used for checkout and technician split.
          </p>
        </div>

        <p className="text-2xl font-bold text-pink-700">${ticketTotal}</p>
      </div>
    </section>
  );
}

export default ServiceTicketBuilder;