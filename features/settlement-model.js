/* Pure settlement calculations for the local adapter. Production totals come from the backend. */
(() => {
  "use strict";
  const FEE = 2000;
  const collectionDate = (iso) =>
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date(iso));
  function paise(value) {
    const amount = Number(value);
    if (
      !Number.isFinite(amount) ||
      amount < 0 ||
      !Number.isSafeInteger(Math.round(amount * 100)) ||
      Math.abs(amount * 100 - Math.round(amount * 100)) > 0.000001
    )
      throw Error("Invalid payment amount.");
    return Math.round(amount * 100);
  }
  function settlementId(data, channel, day) {
    return `${data.facility.id}-${channel === "cash" ? "CASH" : "ONLINE"}-${day.replaceAll("-", "")}`;
  }
  function records(data) {
    const all = new Map(),
      seen = new Set(),
      appointments = new Set();
    for (const a of data.appointments) {
      const receipt = a.payments.find(
        (p) => !p.voided && ["cash", "online"].includes(p.kind) && p.amount > 0,
      );
      if (!receipt || seen.has(receipt.id) || appointments.has(a.id)) continue;
      seen.add(receipt.id);
      appointments.add(a.id);
      const day = collectionDate(receipt.at),
        id = settlementId(data, receipt.kind, day);
      if (!all.has(id))
        all.set(id, {
          id,
          channel: receipt.kind,
          collectionDate: day,
          receipts: [],
          events: [],
          gross: 0,
          fee: 0,
        });
      const batch = all.get(id),
        amount = paise(receipt.amount);
      const fee = receipt.platformFeePaise ?? FEE;
      if (!Number.isSafeInteger(fee) || fee < 0)
        throw Error("Invalid platform fee.");
      batch.receipts.push({
        id: receipt.id,
        reference: receipt.reference,
        appointmentId: a.id,
        appointmentReference: a.reference,
        patientId: a.patientId,
        patient: a.patient,
        amount,
        fee,
        at: receipt.at,
      });
      batch.gross += amount;
      batch.fee += fee;
    }
    // Retain existing preview transfer amounts, timestamps and references. Never rewrite a completed transfer.
    for (const legacy of data.settlements || []) {
      const groups = [...all.values()].filter(
        (b) =>
          b.channel === "online" &&
          b.receipts.some((p) => (legacy.paymentIds || []).includes(p.id)),
      );
      const total = groups.reduce(
        (n, b) =>
          n +
          b.receipts
            .filter((p) => legacy.paymentIds.includes(p.id))
            .reduce((v, p) => v + p.amount, 0),
        0,
      );
      let remaining = paise(legacy.amount);
      groups.forEach((b, index) => {
        const part =
          index === groups.length - 1
            ? remaining
            : Math.round(
                (paise(legacy.amount) *
                  b.receipts
                    .filter((p) => legacy.paymentIds.includes(p.id))
                    .reduce((n, p) => n + p.amount, 0)) /
                  total,
              );
        remaining -= part;
        b.events.push({
          id: `legacy-${legacy.id}-${b.collectionDate}`,
          legacyId: legacy.id,
          settlementId: b.id,
          amount: part,
          status:
            legacy.status === "completed"
              ? "completed"
              : legacy.status === "failed"
                ? "failed"
                : "processing",
          initiatedAt: legacy.at,
          confirmedAt:
            legacy.status === "completed" || legacy.status === "failed"
              ? legacy.confirmedAt || legacy.at
              : null,
          reference: legacy.reference,
          source: "Earlier local preview",
        });
      });
    }
    for (const event of data.settlementEvents || []) {
      if (!all.has(event.settlementId))
        all.set(event.settlementId, {
          id: event.settlementId,
          channel: event.channel,
          collectionDate: event.collectionDate,
          receipts: [],
          events: [],
          gross: 0,
          fee: 0,
        });
      const b = all.get(event.settlementId);
      if (!b.events.some((e) => e.id === event.id)) b.events.push({ ...event });
    }
    return [...all.values()]
      .map((b) => {
        b.count = b.receipts.length;
        b.payable = b.channel === "cash" ? b.fee : Math.max(0, b.gross - b.fee);
        b.net = b.gross - b.fee;
        b.paid = b.events
          .filter((e) => e.status === "completed")
          .reduce((n, e) => n + e.amount, 0);
        b.processing = b.events
          .filter((e) => e.status === "processing")
          .reduce((n, e) => n + e.amount, 0);
        b.outstanding = Math.max(0, b.payable - b.paid);
        b.credit = Math.max(0, b.paid - b.payable);
        b.events.sort((a, c) =>
          (c.confirmedAt || c.initiatedAt).localeCompare(
            a.confirmedAt || a.initiatedAt,
          ),
        );
        b.status =
          b.processing > 0
            ? "processing"
            : b.outstanding === 0
              ? "completed"
              : b.events[0]?.status === "failed"
                ? "failed"
                : b.paid > 0
                  ? "partial"
                  : "pending";
        return b;
      })
      .sort(
        (a, b) =>
          b.collectionDate.localeCompare(a.collectionDate) ||
          a.channel.localeCompare(b.channel),
      );
  }
  window.settlementModel = { FEE, paise, collectionDate, records };
})();
