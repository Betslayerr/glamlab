import { sampleCheckout, sampleTicket } from "../data/tickets";
import { technicians } from "../data/technicians";
import { calculateTicketSplit } from "../utils/money";

function getTechnicianName(technicianId) {
  return (
    technicians.find((technician) => technician.id === technicianId)?.name ||
    "Unknown Technician"
  );
}

function MoneyPreview() {
  const result = calculateTicketSplit(sampleTicket, sampleCheckout);

  return (
    <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-5">
        <p className="text-sm font-semibold uppercase tracking-wide text-violet-600">
          Money Engine
        </p>
        <h2 className="mt-1 text-xl font-bold">Service Ticket Split Preview</h2>
        <p className="mt-1 text-sm text-slate-500">
          Calculates 60/40 service split, cash tips, card tips, and technician check payable.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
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

        {result.technicianPayouts.map((tech) => (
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
        ))}
      </div>

      <div className="mt-4 rounded-2xl bg-violet-50 p-4 text-sm text-violet-700">
        Discount is applied to owner share only. Cash tips are kept immediately by technicians.
        Card tips are added to the biweekly check.
      </div>
    </section>
  );
}

export default MoneyPreview;