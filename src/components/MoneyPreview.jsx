import { useState } from "react";
import { WalletCards } from "lucide-react";
import {
  ClayField,
  ClaySectionHeader,
  ClayStatusBadge,
} from "./ui/Clay";
import { technicians } from "../data/technicians";
import { calculateTicketSplit } from "../utils/money";

function getTechnicianName(technicianId) {
  return (
    technicians.find((technician) => technician.id === technicianId)?.name ||
    "Unknown Technician"
  );
}

function MoneyPreview({ lineItems }) {
  const [discount, setDiscount] = useState(0);
  const [cashServicePaid, setCashServicePaid] = useState(0);
  const [cardServicePaid, setCardServicePaid] = useState(0);
  const [cashTip, setCashTip] = useState(0);
  const [cardTip, setCardTip] = useState(0);
  const [tipTechnicianId, setTipTechnicianId] = useState(technicians[0]?.id || 1);

  const ticket = {
    id: 1001,
    appointmentId: 1,
    customerName: "Current Customer",
    status: "draft",
    lineItems,
  };

  const checkout = {
    ticketId: 1001,
    discount: Number(discount) || 0,
    cashServicePaid: Number(cashServicePaid) || 0,
    cardServicePaid: Number(cardServicePaid) || 0,
    tipDistribution: [
      {
        technicianId: Number(tipTechnicianId),
        cashTip: Number(cashTip) || 0,
        cardTip: Number(cardTip) || 0,
      },
    ],
  };

  const result = calculateTicketSplit(ticket, checkout);

  return (
    <section className="clay-card mt-6 rounded-[40px] p-6 text-[var(--clay-text)]">
      <ClaySectionHeader
        eyebrow="Money Engine"
        title="Live Service Ticket Split"
        description="Calculates 60/40 service split, cash tips, card tips, and technician check payable from the ticket above."
        icon={WalletCards}
        iconTone="emerald"
        action={
          <ClayStatusBadge tone="violet">
            Live Preview
          </ClayStatusBadge>
        }
      />

      <div className="grid gap-3 md:grid-cols-5">
        <ClayField label="Cash Service">
          <input
            value={cashServicePaid}
            onChange={(event) => setCashServicePaid(event.target.value)}
            placeholder="Cash service paid"
            className="clay-input clay-focus text-sm font-bold"
          />
        </ClayField>

        <ClayField label="Card Service">
          <input
            value={cardServicePaid}
            onChange={(event) => setCardServicePaid(event.target.value)}
            placeholder="Card service paid"
            className="clay-input clay-focus text-sm font-bold"
          />
        </ClayField>

        <ClayField label="Discount">
          <input
            value={discount}
            onChange={(event) => setDiscount(event.target.value)}
            placeholder="Discount"
            className="clay-input clay-focus text-sm font-bold"
          />
        </ClayField>

        <ClayField label="Cash Tip">
          <input
            value={cashTip}
            onChange={(event) => setCashTip(event.target.value)}
            placeholder="Cash tip"
            className="clay-input clay-focus text-sm font-bold"
          />
        </ClayField>

        <ClayField label="Card Tip">
          <input
            value={cardTip}
            onChange={(event) => setCardTip(event.target.value)}
            placeholder="Card tip"
            className="clay-input clay-focus text-sm font-bold"
          />
        </ClayField>
      </div>

      <div className="mt-3">
        <ClayField label="Tip Technician">
          <select
            value={tipTechnicianId}
            onChange={(event) => setTipTechnicianId(event.target.value)}
            className="clay-input clay-focus text-sm font-bold sm:w-auto"
          >
            {technicians.map((technician) => (
              <option key={technician.id} value={technician.id}>
                Tip assigned to {technician.name}
              </option>
            ))}
          </select>
        </ClayField>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-4">
        <div className="clay-card rounded-[32px] bg-white/72 p-4">
          <p className="text-sm font-extrabold text-[var(--clay-muted)]">
            Gross Service Total
          </p>
          <p className="mt-2 text-3xl font-black text-[var(--clay-text)]">
            ${result.grossServiceTotal}
          </p>
        </div>

        <div className="clay-card rounded-[32px] bg-white/72 p-4">
          <p className="text-sm font-extrabold text-[var(--clay-muted)]">
            Owner Net Share
          </p>
          <p className="mt-2 text-3xl font-black text-[var(--clay-text)]">
            ${result.ownerNetShare}
          </p>
        </div>

        <div className="clay-card rounded-[32px] bg-white/72 p-4">
          <p className="text-sm font-extrabold text-[var(--clay-muted)]">
            Card Tips Payable
          </p>
          <p className="mt-2 text-3xl font-black text-[var(--clay-text)]">
            ${result.totalCardTipsPayable}
          </p>
        </div>

        <div className="rounded-[32px] bg-gradient-to-br from-emerald-400 to-violet-500 p-4 text-white shadow-[14px_14px_28px_rgba(16,185,129,0.2),-8px_-8px_18px_rgba(255,255,255,0.7)]">
          <p className="text-sm font-extrabold text-white/85">
            Total Check Payable
          </p>
          <p className="mt-2 text-3xl font-black">
            ${result.totalCheckPayable}
          </p>
        </div>
      </div>

      <div className="clay-pressed mt-5 overflow-x-auto rounded-[32px]">
        <div className="grid min-w-[820px] grid-cols-5 rounded-t-[32px] bg-gradient-to-r from-sky-500 to-violet-500 px-4 py-3 text-sm font-extrabold text-white">
          <span>Technician</span>
          <span>Service Amount</span>
          <span>Commission 60%</span>
          <span>Cash Tip Kept</span>
          <span>Check Payable</span>
        </div>

        {result.technicianPayouts.length === 0 ? (
          <div className="min-w-[820px] p-6 text-center text-sm font-extrabold text-[var(--clay-muted)]">
            Add service ticket line items to calculate technician payout.
          </div>
        ) : (
          result.technicianPayouts.map((tech) => (
            <div
              key={tech.technicianId}
              className="grid min-w-[820px] grid-cols-5 border-b border-white/70 bg-white/58 px-4 py-3 text-sm font-bold text-[var(--clay-muted)] last:border-b-0"
            >
              <span className="font-black text-[var(--clay-text)]">
                {getTechnicianName(tech.technicianId)}
              </span>
              <span>${tech.serviceAmount}</span>
              <span>${tech.technicianCommission}</span>
              <span>${tech.cashTipKept}</span>
              <span className="font-black text-[var(--clay-text)]">
                ${tech.checkPayable}
              </span>
            </div>
          ))
        )}
      </div>

      <div className="clay-pressed mt-4 rounded-[28px] p-4 text-sm font-bold text-[var(--clay-muted)]">
        Discount is owner-side only. Cash tips are kept immediately by technicians.
        Card tips and service commission are included in the technician check.
      </div>
    </section>
  );
}

export default MoneyPreview;
