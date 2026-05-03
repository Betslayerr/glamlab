export const sampleTicket = {
  id: 1001,
  appointmentId: 1,
  customerName: "Anna Nguyen",
  status: "ready_for_checkout",
  lineItems: [
    {
      id: 1,
      serviceId: "gel-fill-in",
      serviceName: "Gel Fill-in",
      technicianId: 1,
      finalAmount: 55,
      note: "Almond shape, long nails",
    },
    {
      id: 2,
      serviceId: "french-add-on",
      serviceName: "French Add-on",
      technicianId: 1,
      finalAmount: 10,
      note: "French tips",
    },
    {
      id: 3,
      serviceId: "classic-mani-pedi",
      serviceName: "Classic Pedicure",
      technicianId: 2,
      finalAmount: 40,
      note: "Pedicure handled by second technician",
    },
  ],
};

export const sampleCheckout = {
  ticketId: 1001,
  discount: 10,

  cashServicePaid: 40,
  cardServicePaid: 65,

  tipDistribution: [
    {
      technicianId: 1,
      cashTip: 10,
      cardTip: 15,
    },
    {
      technicianId: 2,
      cashTip: 0,
      cardTip: 8,
    },
  ],
};