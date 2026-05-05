import { useState } from "react";
import { ReceiptText } from "lucide-react";
import {
  ClayButton,
  ClayField,
  ClaySectionHeader,
  ClayStatusBadge,
} from "./ui/Clay";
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
    <section className="clay-card mt-6 rounded-[40px] p-6 text-[var(--clay-text)]">
      <ClaySectionHeader
        eyebrow="Service Ticket"
        title="Build Service Ticket"
        description="Technicians add the actual services performed before checkout. Each line item is tied to a technician for accurate 60/40 split."
        icon={ReceiptText}
        iconTone="pink"
        action={
          <ClayStatusBadge
            tone={ticketStatus === "draft" ? "muted" : "emerald"}
          >
            {ticketStatus === "draft" ? "Draft" : "Ready for Checkout"}
          </ClayStatusBadge>
        }
      />

      <div className="grid gap-3 lg:grid-cols-[1.4fr_1fr_0.7fr]">
        <ClayField label="Service">
          <select
            value={selectedServiceId}
            disabled={isLocked}
            onChange={(event) => handleServiceChange(event.target.value)}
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
            value={selectedTechnicianId}
            disabled={isLocked}
            onChange={(event) => setSelectedTechnicianId(event.target.value)}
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

        <ClayField label="Final Amount">
          <input
            value={finalAmount}
            disabled={isLocked}
            onChange={(event) => setFinalAmount(event.target.value)}
            placeholder="Final $"
            className="clay-input clay-focus text-sm font-bold"
          />
        </ClayField>
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-[1fr_auto]">
        <ClayField label="Note">
          <input
            value={note}
            disabled={isLocked}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Note, e.g. long nails, chrome, design..."
            className="clay-input clay-focus text-sm font-bold"
          />
        </ClayField>

        <ClayButton
          type="button"
          variant="primary"
          onClick={handleAddLineItem}
          disabled={isLocked}
          className="self-end px-5 py-3"
        >
          Add Line Item
        </ClayButton>
      </div>

      {selectedService && (
        <div className="clay-pressed mt-4 rounded-[24px] p-4 text-sm font-bold text-[var(--clay-muted)]">
          Selected:{" "}
          <span className="font-black text-[var(--clay-text)]">
            {selectedService.name}
          </span>{" "}
          •
          Category: {selectedService.category} • Estimated duration:{" "}
          {selectedService.duration} min
        </div>
      )}

      <div className="clay-pressed mt-5 overflow-x-auto rounded-[32px]">
        <div className="grid min-w-[760px] grid-cols-[1.2fr_0.8fr_0.7fr_0.8fr_auto] rounded-t-[32px] bg-gradient-to-r from-violet-500 to-pink-500 px-4 py-3 text-sm font-extrabold text-white">
          <span>Service</span>
          <span>Technician</span>
          <span>Amount</span>
          <span>Note</span>
          <span></span>
        </div>

        {lineItems.length === 0 ? (
          <div className="min-w-[760px] p-6 text-center text-sm font-extrabold text-[var(--clay-muted)]">
            No services added yet.
          </div>
        ) : (
          lineItems.map((item) => (
            <div
              key={item.id}
              className="grid min-w-[760px] grid-cols-[1.2fr_0.8fr_0.7fr_0.8fr_auto] items-center border-b border-white/70 bg-white/58 px-4 py-3 text-sm font-bold text-[var(--clay-muted)] last:border-b-0"
            >
              <span>
                <span className="font-black text-[var(--clay-text)]">
                  {item.serviceName}
                </span>
                <p className="text-xs font-bold text-[var(--clay-muted)]">
                  {item.category}
                </p>
              </span>

              <span>{getTechnicianName(item.technicianId)}</span>

              <span className="font-black text-[var(--clay-text)]">
                ${item.finalAmount}
              </span>

              <span>{item.note || "—"}</span>

              <span>
                {!isLocked && (
                  <ClayButton
                    type="button"
                    variant="danger"
                    onClick={() => handleRemoveLineItem(item.id)}
                    className="min-h-8 px-2 py-1"
                  >
                    Remove
                  </ClayButton>
                )}
              </span>
            </div>
          ))
        )}
      </div>

      <div className="mt-5 flex items-center justify-between rounded-[32px] bg-pink-100/55 p-4 shadow-[inset_8px_8px_18px_rgba(219,39,119,0.08),inset_-8px_-8px_18px_rgba(255,255,255,0.82)]">
        <div>
          <p className="text-sm font-black text-pink-700">
            Ticket Total
          </p>
          <p className="text-xs font-bold text-[var(--clay-muted)]">
            This total will be used for checkout and technician split.
          </p>
        </div>

        <p className="text-3xl font-black text-[var(--clay-text)]">
          ${ticketTotal}
        </p>
      </div>

      <div className="clay-card mt-4 flex flex-col gap-4 rounded-[32px] bg-white/70 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-black text-[var(--clay-text)]">
            Ticket Workflow
          </p>
          <p className="text-xs font-bold text-[var(--clay-muted)]">
            Submit the ticket when the technician finishes entering the actual
            services performed.
          </p>
        </div>

        <ClayButton
          type="button"
          variant="primary"
          onClick={onSubmitTicket}
          disabled={isLocked}
          className="min-h-10 px-4 py-2"
        >
          Submit Ticket
        </ClayButton>
      </div>
    </section>
  );
}

export default ServiceTicketBuilder;
