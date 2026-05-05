import { useState } from "react";
import { WalletCards } from "lucide-react";
import {
  DecoField,
  DecoSectionHeader,
  DecoStatusBadge,
} from "./ui/Deco";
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
    <section className="mt-6 border border-[rgba(212,175,55,0.34)] bg-white/95 p-6 text-[#241f14] shadow-[0_18px_46px_rgba(36,31,20,0.09)]">
      <DecoSectionHeader
        tone="light"
        eyebrow="Money Engine"
        title="Live Service Ticket Split"
        description="Calculates 60/40 service split, cash tips, card tips, and technician check payable from the ticket above."
        icon={WalletCards}
        action={
          <DecoStatusBadge tone="gold" className="bg-[#fffaf0]">
            Live Preview
          </DecoStatusBadge>
        }
      />

      <div className="grid gap-3 md:grid-cols-5">
        <DecoField label="Cash Service">
          <input
            value={cashServicePaid}
            onChange={(event) => setCashServicePaid(event.target.value)}
            placeholder="Cash service paid"
            className="deco-focus min-h-12 w-full border border-[rgba(212,175,55,0.28)] bg-[#fffaf0] px-4 py-3 text-sm font-semibold text-black outline-none"
          />
        </DecoField>

        <DecoField label="Card Service">
          <input
            value={cardServicePaid}
            onChange={(event) => setCardServicePaid(event.target.value)}
            placeholder="Card service paid"
            className="deco-focus min-h-12 w-full border border-[rgba(212,175,55,0.28)] bg-[#fffaf0] px-4 py-3 text-sm font-semibold text-black outline-none"
          />
        </DecoField>

        <DecoField label="Discount">
          <input
            value={discount}
            onChange={(event) => setDiscount(event.target.value)}
            placeholder="Discount"
            className="deco-focus min-h-12 w-full border border-[rgba(212,175,55,0.28)] bg-[#fffaf0] px-4 py-3 text-sm font-semibold text-black outline-none"
          />
        </DecoField>

        <DecoField label="Cash Tip">
          <input
            value={cashTip}
            onChange={(event) => setCashTip(event.target.value)}
            placeholder="Cash tip"
            className="deco-focus min-h-12 w-full border border-[rgba(212,175,55,0.28)] bg-[#fffaf0] px-4 py-3 text-sm font-semibold text-black outline-none"
          />
        </DecoField>

        <DecoField label="Card Tip">
          <input
            value={cardTip}
            onChange={(event) => setCardTip(event.target.value)}
            placeholder="Card tip"
            className="deco-focus min-h-12 w-full border border-[rgba(212,175,55,0.28)] bg-[#fffaf0] px-4 py-3 text-sm font-semibold text-black outline-none"
          />
        </DecoField>
      </div>

      <div className="mt-3">
        <DecoField label="Tip Technician">
          <select
            value={tipTechnicianId}
            onChange={(event) => setTipTechnicianId(event.target.value)}
            className="deco-focus min-h-12 w-full border border-[rgba(212,175,55,0.28)] bg-[#fffaf0] px-4 py-3 text-sm font-semibold text-black outline-none sm:w-auto"
          >
            {technicians.map((technician) => (
              <option key={technician.id} value={technician.id}>
                Tip assigned to {technician.name}
              </option>
            ))}
          </select>
        </DecoField>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-4">
        <div className="border border-[rgba(212,175,55,0.24)] bg-white p-4 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#8a6e14]">
            Gross Service Total
          </p>
          <p className="font-display mt-2 text-3xl text-black">
            ${result.grossServiceTotal}
          </p>
        </div>

        <div className="border border-[rgba(212,175,55,0.24)] bg-white p-4 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#8a6e14]">
            Owner Net Share
          </p>
          <p className="font-display mt-2 text-3xl text-black">
            ${result.ownerNetShare}
          </p>
        </div>

        <div className="border border-[rgba(212,175,55,0.24)] bg-white p-4 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#8a6e14]">
            Card Tips Payable
          </p>
          <p className="font-display mt-2 text-3xl text-black">
            ${result.totalCardTipsPayable}
          </p>
        </div>

        <div className="border border-[rgba(212,175,55,0.24)] bg-black p-4 text-[var(--deco-gold-bright)] shadow-sm">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--deco-gold)]">
            Total Check Payable
          </p>
          <p className="font-display mt-2 text-3xl">
            ${result.totalCheckPayable}
          </p>
        </div>
      </div>

      <div className="mt-5 overflow-x-auto border border-[rgba(212,175,55,0.28)]">
        <div className="grid min-w-[820px] grid-cols-5 border-b border-[rgba(212,175,55,0.22)] bg-black px-4 py-3 text-xs font-bold uppercase tracking-[0.18em] text-[var(--deco-gold-bright)]">
          <span>Technician</span>
          <span>Service Amount</span>
          <span>Commission 60%</span>
          <span>Cash Tip Kept</span>
          <span>Check Payable</span>
        </div>

        {result.technicianPayouts.length === 0 ? (
          <div className="min-w-[820px] bg-white p-6 text-center text-sm font-semibold text-[#9b927f]">
            Add service ticket line items to calculate technician payout.
          </div>
        ) : (
          result.technicianPayouts.map((tech) => (
            <div
              key={tech.technicianId}
              className="grid min-w-[820px] grid-cols-5 border-b border-[rgba(212,175,55,0.16)] bg-white px-4 py-3 text-sm font-medium text-[#6e6658] last:border-b-0"
            >
              <span className="font-bold text-black">
                {getTechnicianName(tech.technicianId)}
              </span>
              <span>${tech.serviceAmount}</span>
              <span>${tech.technicianCommission}</span>
              <span>${tech.cashTipKept}</span>
              <span className="font-bold text-black">${tech.checkPayable}</span>
            </div>
          ))
        )}
      </div>

      <div className="mt-4 border border-[rgba(212,175,55,0.28)] bg-[#fffaf0] p-4 text-sm font-semibold text-[#6e6658]">
        Discount is owner-side only. Cash tips are kept immediately by technicians.
        Card tips and service commission are included in the technician check.
      </div>
    </section>
  );
}

export default MoneyPreview;
