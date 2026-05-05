import { useState } from "react";
import {
  DecoButton,
  DecoField,
  DecoSectionHeader,
  DecoStatusBadge,
} from "./ui/Deco";
import { services } from "../data/services";
import { technicians } from "../data/technicians";

function getTechnicianName(technicianId) {
  return (
    technicians.find((technician) => technician.id === Number(technicianId))?.name ||
    "Unknown"
  );
}

function ServiceTicketBuilder({
  lineItems,
  setLineItems,
  ticketStatus,
  onSubmitTicket,
}) {
  const [selectedServiceId, setSelectedServiceId] = useState("");
  const [selectedTechnicianId, setSelectedTechnicianId] = useState("");
  const [finalAmount, setFinalAmount] = useState("");
  const [note, setNote] = useState("");

  const isLocked = ticketStatus !== "draft";

  const selectedService = services.find(
    (service) => service.id === selectedServiceId
  );

  function handleServiceChange(serviceId) {
    const service = services.find((item) => item.id === serviceId);

    setSelectedServiceId(serviceId);

    if (service) {
      setFinalAmount(String(service.price));
    }
  }

  function handleAddLineItem() {
    if (isLocked) {
      return;
    }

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
    if (isLocked) {
      return;
    }

    setLineItems((currentItems) =>
      currentItems.filter((item) => item.id !== lineItemId)
    );
  }

  const ticketTotal = lineItems.reduce(
    (total, item) => total + item.finalAmount,
    0
  );

  return (
    <section className="mt-6 border border-[rgba(212,175,55,0.34)] bg-white/95 p-6 text-[#241f14] shadow-[0_18px_46px_rgba(36,31,20,0.09)]">
      <DecoSectionHeader
        tone="light"
        eyebrow="Service Ticket"
        title="Build Service Ticket"
        description="Technicians add the actual services performed before checkout. Each line item is tied to a technician for accurate 60/40 split."
        action={
          <DecoStatusBadge
            tone={ticketStatus === "draft" ? "muted" : "success"}
            className={
              ticketStatus === "draft"
                ? "bg-[#fffaf0] text-[#6e6658]"
                : "bg-emerald-50 text-emerald-700"
            }
          >
            {ticketStatus === "draft" ? "Draft" : "Ready for Checkout"}
          </DecoStatusBadge>
        }
      />

      <div className="grid gap-3 lg:grid-cols-[1.4fr_1fr_0.7fr]">
        <DecoField label="Service">
          <select
            value={selectedServiceId}
            disabled={isLocked}
            onChange={(event) => handleServiceChange(event.target.value)}
            className="deco-focus min-h-12 w-full border border-[rgba(212,175,55,0.28)] bg-[#fffaf0] px-4 py-3 text-sm font-semibold text-black outline-none disabled:bg-slate-100 disabled:text-slate-400"
          >
            <option value="">Select service</option>
            {services.map((service) => (
              <option key={service.id} value={service.id}>
                {service.name} — {service.priceLabel || `$${service.price}`}
              </option>
            ))}
          </select>
        </DecoField>

        <DecoField label="Technician">
          <select
            value={selectedTechnicianId}
            disabled={isLocked}
            onChange={(event) => setSelectedTechnicianId(event.target.value)}
            className="deco-focus min-h-12 w-full border border-[rgba(212,175,55,0.28)] bg-[#fffaf0] px-4 py-3 text-sm font-semibold text-black outline-none disabled:bg-slate-100 disabled:text-slate-400"
          >
            <option value="">Select technician</option>
            {technicians.map((technician) => (
              <option key={technician.id} value={technician.id}>
                {technician.name}
              </option>
            ))}
          </select>
        </DecoField>

        <DecoField label="Final Amount">
          <input
            value={finalAmount}
            disabled={isLocked}
            onChange={(event) => setFinalAmount(event.target.value)}
            placeholder="Final $"
            className="deco-focus min-h-12 w-full border border-[rgba(212,175,55,0.28)] bg-[#fffaf0] px-4 py-3 text-sm font-semibold text-black outline-none disabled:bg-slate-100 disabled:text-slate-400"
          />
        </DecoField>
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-[1fr_auto]">
        <DecoField label="Note">
          <input
            value={note}
            disabled={isLocked}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Note, e.g. long nails, chrome, design..."
            className="deco-focus min-h-12 w-full border border-[rgba(212,175,55,0.28)] bg-[#fffaf0] px-4 py-3 text-sm font-semibold text-black outline-none disabled:bg-slate-100 disabled:text-slate-400"
          />
        </DecoField>

        <DecoButton
          type="button"
          variant="black"
          onClick={handleAddLineItem}
          disabled={isLocked}
          className="self-end px-5 py-3 tracking-[0.16em]"
        >
          Add Line Item
        </DecoButton>
      </div>

      {selectedService && (
        <div className="mt-4 border border-[rgba(212,175,55,0.24)] bg-[#fffaf0] p-4 text-sm font-medium text-[#6e6658]">
          Selected:{" "}
          <span className="font-bold text-black">{selectedService.name}</span> •
          Category: {selectedService.category} • Estimated duration:{" "}
          {selectedService.duration} min
        </div>
      )}

      <div className="mt-5 overflow-x-auto border border-[rgba(212,175,55,0.28)]">
        <div className="grid min-w-[760px] grid-cols-[1.2fr_0.8fr_0.7fr_0.8fr_auto] border-b border-[rgba(212,175,55,0.22)] bg-black px-4 py-3 text-xs font-bold uppercase tracking-[0.18em] text-[var(--deco-gold-bright)]">
          <span>Service</span>
          <span>Technician</span>
          <span>Amount</span>
          <span>Note</span>
          <span></span>
        </div>

        {lineItems.length === 0 ? (
          <div className="min-w-[760px] bg-white p-6 text-center text-sm font-semibold text-[#9b927f]">
            No services added yet.
          </div>
        ) : (
          lineItems.map((item) => (
            <div
              key={item.id}
              className="grid min-w-[760px] grid-cols-[1.2fr_0.8fr_0.7fr_0.8fr_auto] items-center border-b border-[rgba(212,175,55,0.16)] bg-white px-4 py-3 text-sm font-medium text-[#6e6658] last:border-b-0"
            >
              <span>
                <span className="font-bold text-black">{item.serviceName}</span>
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#9b927f]">
                  {item.category}
                </p>
              </span>

              <span>{getTechnicianName(item.technicianId)}</span>

              <span className="font-bold text-black">${item.finalAmount}</span>

              <span>{item.note || "—"}</span>

              <span>
                {!isLocked && (
                  <DecoButton
                    type="button"
                    variant="danger"
                    onClick={() => handleRemoveLineItem(item.id)}
                    className="min-h-8 px-2 py-1 tracking-[0.12em]"
                  >
                    Remove
                  </DecoButton>
                )}
              </span>
            </div>
          ))
        )}
      </div>

      <div className="mt-5 flex items-center justify-between border border-[rgba(212,175,55,0.34)] bg-[#fffaf0] p-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#8a6e14]">
            Ticket Total
          </p>
          <p className="text-xs font-semibold text-[#6e6658]">
            This total will be used for checkout and technician split.
          </p>
        </div>

        <p className="font-display text-3xl text-black">${ticketTotal}</p>
      </div>

      <div className="mt-4 flex flex-col gap-4 border border-[rgba(212,175,55,0.24)] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-bold text-black">
            Ticket Workflow
          </p>
          <p className="text-xs font-medium text-[#6e6658]">
            Submit the ticket when the technician finishes entering the actual
            services performed.
          </p>
        </div>

        <DecoButton
          type="button"
          variant="black"
          onClick={onSubmitTicket}
          disabled={isLocked}
          className="min-h-10 px-4 py-2 tracking-[0.14em]"
        >
          Submit Ticket
        </DecoButton>
      </div>
    </section>
  );
}

export default ServiceTicketBuilder;
