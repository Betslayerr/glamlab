import { useState } from "react";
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
    <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-5">
        <p className="text-sm font-semibold uppercase tracking-wide text-violet-600">
          Money Engine
        </p>
        <h2 className="mt-1 text-xl font-bold">Live Service Ticket Split</h2>
        <p className="mt-1 text-sm text-slate-500">
          Calculates 60/40 service split, cash tips, card tips, and technician check payable from the ticket above.
        </p>
      </div>

      <div className="grid gap-3 md:grid-cols-5">
        <input
          value={cashServicePaid}
          onChange={(event) => setCashServicePaid(event.target.value)}
          placeholder="Cash service paid"
          className="rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-slate-900"
        />

        <input
          value={cardServicePaid}
          onChange={(event) => setCardServicePaid(event.target.value)}
          placeholder="Card service paid"
          className="rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-slate-900"
        />

        <input
          value={discount}
          onChange={(event) => setDiscount(event.target.value)}
          placeholder="Discount"
          className="rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-slate-900"
        />

        <input
          value={cashTip}
          onChange={(event) => setCashTip(event.target.value)}
          placeholder="Cash tip"
          className="rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-slate-900"
        />

        <input
          value={cardTip}
          onChange={(event) => setCardTip(event.target.value)}
          placeholder="Card tip"
          className="rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-slate-900"
        />
      </div>

      <div className="mt-3">
        <select
          value={tipTechnicianId}
          onChange={(event) => setTipTechnicianId(event.target.value)}
          className="rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-slate-900"
        >
          {technicians.map((technician) => (
            <option key={technician.id} value={technician.id}>
              Tip assigned to {technician.name}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-4">
        <div className="rounded-2xl bg-slate-50 p-4">
          <p className="text-sm text-slate-500">Gross Service Total</p>
          <p className="mt-1 text-2xl font-bold">${result.grossServiceTotal}</p>
        </div>

        <div className="rounded-2xl bg-slate-50 p-4">
          <p className="text-sm text-slate-500">Owner Net Share</p>
          <p className="mt-1 text-2xl font-bold">${result.ownerNetShare}</p>
        </div>

        <div className="rounded-2xl bg-slate-50 p-4">
          <p className="text-sm text-slate-500">Card Tips Payable</p>
          <p className="mt-1 text-2xl font-bold">${result.totalCardTipsPayable}</p>
        </div>

        <div className="rounded-2xl bg-slate-50 p-4">
          <p className="text-sm text-slate-500">Total Check Payable</p>
          <p className="mt-1 text-2xl font-bold">${result.totalCheckPayable}</p>
        </div>
      </div>

      <div className="mt-5 rounded-2xl border border-slate-200">
        <div className="grid grid-cols-5 border-b border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-600">
          <span>Technician</span>
          <span>Service Amount</span>
          <span>Commission 60%</span>
          <span>Cash Tip Kept</span>
          <span>Check Payable</span>
        </div>

        {result.technicianPayouts.length === 0 ? (
          <div className="p-6 text-center text-sm text-slate-400">
            Add service ticket line items to calculate technician payout.
          </div>
        ) : (
          result.technicianPayouts.map((tech) => (
            <div
              key={tech.technicianId}
              className="grid grid-cols-5 px-4 py-3 text-sm text-slate-700"
            >
              <span className="font-semibold">
                {getTechnicianName(tech.technicianId)}
              </span>
              <span>${tech.serviceAmount}</span>
              <span>${tech.technicianCommission}</span>
              <span>${tech.cashTipKept}</span>
              <span className="font-semibold">${tech.checkPayable}</span>
            </div>
          ))
        )}
      </div>

      <div className="mt-4 rounded-2xl bg-violet-50 p-4 text-sm text-violet-700">
        Discount is owner-side only. Cash tips are kept immediately by technicians.
        Card tips and service commission are included in the technician check.
      </div>
    </section>
  );
}

export default MoneyPreview;