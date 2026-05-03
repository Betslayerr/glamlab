export function calculateTicketSplit(ticket, checkout) {
  const TECH_RATE = 0.6;
  const OWNER_RATE = 0.4;

  const technicianSummary = {};
  let grossServiceTotal = 0;

  ticket.lineItems.forEach((item) => {
    const amount = item.finalAmount;
    grossServiceTotal += amount;

    if (!technicianSummary[item.technicianId]) {
      technicianSummary[item.technicianId] = {
        technicianId: item.technicianId,
        serviceAmount: 0,
        technicianCommission: 0,
        cashTipKept: 0,
        cardTipPayable: 0,
        checkPayable: 0,
      };
    }

    technicianSummary[item.technicianId].serviceAmount += amount;
    technicianSummary[item.technicianId].technicianCommission += amount * TECH_RATE;
  });

  checkout.tipDistribution.forEach((tip) => {
    if (!technicianSummary[tip.technicianId]) {
      technicianSummary[tip.technicianId] = {
        technicianId: tip.technicianId,
        serviceAmount: 0,
        technicianCommission: 0,
        cashTipKept: 0,
        cardTipPayable: 0,
        checkPayable: 0,
      };
    }

    technicianSummary[tip.technicianId].cashTipKept += tip.cashTip || 0;
    technicianSummary[tip.technicianId].cardTipPayable += tip.cardTip || 0;
  });

  const technicianPayouts = Object.values(technicianSummary).map((summary) => {
    return {
      ...summary,
      technicianCommission: roundMoney(summary.technicianCommission),
      checkPayable: roundMoney(
        summary.technicianCommission + summary.cardTipPayable
      ),
    };
  });

  const ownerShareBeforeDiscount = grossServiceTotal * OWNER_RATE;
  const ownerNetShare = ownerShareBeforeDiscount - checkout.discount;

  return {
    grossServiceTotal: roundMoney(grossServiceTotal),
    discount: checkout.discount,
    ownerShareBeforeDiscount: roundMoney(ownerShareBeforeDiscount),
    ownerNetShare: roundMoney(ownerNetShare),
    technicianPayouts,
    cashServiceCollected: checkout.cashServicePaid,
    cardServiceCollected: checkout.cardServicePaid,
    totalCashTipsKept: roundMoney(
      technicianPayouts.reduce((total, tech) => total + tech.cashTipKept, 0)
    ),
    totalCardTipsPayable: roundMoney(
      technicianPayouts.reduce((total, tech) => total + tech.cardTipPayable, 0)
    ),
    totalCheckPayable: roundMoney(
      technicianPayouts.reduce((total, tech) => total + tech.checkPayable, 0)
    ),
  };
}

function roundMoney(value) {
  return Math.round(value * 100) / 100;
}