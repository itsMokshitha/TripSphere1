import PDFDocument from 'pdfkit';
import { TripRepo, DestinationRepo, isValidObjectId } from '../config/store.js';

function pdfSafe(value, maxLen = 400) {
  return String(value ?? '')
    .replace(/₹/g, 'Rs. ')
    .replace(/→/g, ' -> ')
    .replace(/—/g, ' - ')
    .replace(/–/g, '-')
    .replace(/·/g, ' | ')
    .replace(/×/g, 'x')
    .replace(/≤/g, '<=')
    .replace(/≥/g, '>=')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function cleanInt(value, fallback = 0, max = 50000000) {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return fallback;
  return Math.min(max, Math.round(n));
}

function formatRs(amount) {
  const num = Math.round(Number(amount) || 0);
  return 'Rs. ' + num.toLocaleString('en-IN');
}

function buildHelpers(doc) {
  const LEFT = 56;
  const RIGHT = 56;
  const BOTTOM = 56;
  const CONTENT_W = doc.page.width - LEFT - RIGHT;
  const PAGE_BOTTOM = doc.page.height - BOTTOM;

  const colors = {
    navy: '#102A43',
    ocean: '#167D9A',
    ink: '#1E293B',
    muted: '#475569',
    border: '#CBD5E1',
    headerBg: '#F1F5F9',
    stripeBg: '#F8FAFC',
  };

  function ensureSpace(minHeight) {
    if (doc.y + minHeight > PAGE_BOTTOM) {
      doc.addPage();
    }
  }

  function sectionHeading(title) {
    ensureSpace(46);
    doc.moveDown(0.5);
    doc
      .font('Helvetica-Bold')
      .fontSize(12)
      .fillColor(colors.navy)
      .text(pdfSafe(title), LEFT, doc.y, { width: CONTENT_W });
    const ruleY = doc.y + 3;
    doc
      .moveTo(LEFT, ruleY)
      .lineTo(LEFT + CONTENT_W, ruleY)
      .lineWidth(1)
      .strokeColor(colors.navy)
      .stroke();
    doc.y = ruleY + 8;
  }

  function paragraph(text) {
    ensureSpace(28);
    doc
      .font('Helvetica')
      .fontSize(9.5)
      .fillColor(colors.ink)
      .text(pdfSafe(text, 1200), LEFT, doc.y, { width: CONTENT_W, lineGap: 2.5 });
    doc.moveDown(0.45);
  }

  function drawTable(headers, rows, colRatios) {
    const colWidths = colRatios.map((r) => Math.floor(CONTENT_W * r));
    colWidths[colWidths.length - 1] += CONTENT_W - colWidths.reduce((a, b) => a + b, 0);

    const padX = 7;
    const padY = 5;

    function drawRow(cells, isHeader, rowIndex) {
      const fontSize = isHeader ? 8.6 : 8.5;
      doc.font(isHeader ? 'Helvetica-Bold' : 'Helvetica').fontSize(fontSize);

      const clean = cells.map((c) => pdfSafe(c, 360));
      let maxH = 0;
      for (let i = 0; i < clean.length; i++) {
        const h = doc.heightOfString(clean[i], { width: colWidths[i] - padX * 2, lineGap: 1.5 });
        if (h > maxH) maxH = h;
      }
      const rowH = Math.max(20, maxH + padY * 2);

      if (doc.y + rowH > PAGE_BOTTOM) {
        doc.addPage();
        if (!isHeader) drawRow(headers, true, -1);
      }

      const y = doc.y;
      let x = LEFT;

      if (isHeader) {
        doc.rect(LEFT, y, CONTENT_W, rowH).fill(colors.headerBg);
      } else if (rowIndex % 2 === 1) {
        doc.rect(LEFT, y, CONTENT_W, rowH).fill(colors.stripeBg);
      }

      for (let i = 0; i < clean.length; i++) {
        doc.rect(x, y, colWidths[i], rowH).lineWidth(0.5).strokeColor(colors.border).stroke();
        doc
          .font(isHeader || i === 0 ? 'Helvetica-Bold' : 'Helvetica')
          .fontSize(fontSize)
          .fillColor(isHeader ? colors.navy : colors.ink)
          .text(clean[i], x + padX, y + padY, { width: colWidths[i] - padX * 2, lineGap: 1.5 });
        x += colWidths[i];
      }

      doc.y = y + rowH;
    }

    ensureSpace(44);
    drawRow(headers, true, -1);
    rows.forEach((row, idx) => drawRow(row, false, idx));
    doc.moveDown(0.6);
  }

  function bulletList(items) {
    for (const item of items) {
      const clean = pdfSafe(item, 400);
      if (!clean) continue;
      const estH = Math.max(16, Math.ceil(clean.length / 84) * 13 + 5);
      ensureSpace(estH);
      const y = doc.y;
      doc.font('Helvetica-Bold').fontSize(9.2).fillColor(colors.ocean).text('-', LEFT + 6, y);
      doc
        .font('Helvetica')
        .fontSize(9.2)
        .fillColor(colors.ink)
        .text(clean, LEFT + 18, y, { width: CONTENT_W - 18, lineGap: 2 });
      doc.moveDown(0.2);
    }
    doc.moveDown(0.25);
  }

  function stampFooters(footerText) {
    const range = doc.bufferedPageRange();
    const total = range.count;
    for (let i = range.start; i < range.start + total; i++) {
      doc.switchToPage(i);
      const footY = doc.page.height - 36;
      doc
        .moveTo(LEFT, footY - 6)
        .lineTo(LEFT + CONTENT_W, footY - 6)
        .lineWidth(0.5)
        .strokeColor(colors.border)
        .stroke();
      doc
        .font('Helvetica')
        .fontSize(8)
        .fillColor(colors.muted)
        .text(pdfSafe(footerText, 120), LEFT, footY, {
          width: CONTENT_W * 0.72,
        });
      doc
        .font('Helvetica-Bold')
        .fontSize(8)
        .fillColor(colors.navy)
        .text(`Page ${i + 1} of ${total}`, LEFT + CONTENT_W * 0.72, footY, {
          width: CONTENT_W * 0.28,
          align: 'right',
        });
    }
  }

  return {
    LEFT,
    CONTENT_W,
    colors,
    ensureSpace,
    sectionHeading,
    paragraph,
    drawTable,
    bulletList,
    stampFooters,
  };
}

function streamTripPdf(res, trip, { isDraft, refCode, travelerName, travelerEmail, filename }) {
  const routeStops =
    Array.isArray(trip.destinationNames) && trip.destinationNames.length
      ? trip.destinationNames.map((n) => pdfSafe(n, 80)).filter(Boolean)
      : [pdfSafe(trip.destinationName || 'Planned Journey', 80)];

  const displayTitle = pdfSafe(trip.tripTitle || routeStops.join(' -> ') || 'TRiPSPHERE Trip', 130);
  const travellers = Math.max(1, Math.min(60, cleanInt(trip.travellers, 4, 60)));
  const days = Math.max(1, Math.min(30, cleanInt(trip.days, 10, 30)));
  const budget = cleanInt(trip.budget, 0);
  const perPerson = Math.round(budget / travellers);

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');

  const doc = new PDFDocument({
    size: 'A4',
    margins: { top: 52, bottom: 56, left: 56, right: 56 },
    bufferPages: true,
    info: {
      Title: `TRiPSPHERE ${isDraft ? 'Draft Trip Plan' : 'Confirmed Trip'} - ${displayTitle}`,
      Author: pdfSafe(travelerName || 'TRiPSPHERE Traveler', 80),
      Subject: 'Trip Itinerary, Hotels, Tempo Traveller & INR Budget Summary',
    },
  });

  doc.pipe(res);
  const h = buildHelpers(doc);

  // Clean, Xerox-friendly Header Banner (white background, crisp navy border)
  const bannerY = doc.y;
  const bannerH = 88;
  doc
    .rect(h.LEFT, bannerY, h.CONTENT_W, bannerH)
    .lineWidth(1.4)
    .strokeColor(h.colors.navy)
    .stroke();
  doc.rect(h.LEFT, bannerY, 6, bannerH).fill(isDraft ? h.colors.ocean : h.colors.navy);

  const kickerText = isDraft
    ? 'TRiPSPHERE  |  DRAFT TRIP PLAN (PRE-CONFIRMATION PREVIEW)'
    : `TRiPSPHERE  |  CONFIRMED TRIP DETAILS  |  REF: ${refCode}`;

  doc
    .font('Helvetica-Bold')
    .fontSize(8.5)
    .fillColor(h.colors.ocean)
    .text(kickerText, h.LEFT + 18, bannerY + 13, { width: h.CONTENT_W - 30 });
  doc
    .font('Helvetica-Bold')
    .fontSize(16.5)
    .fillColor(h.colors.navy)
    .text(displayTitle, h.LEFT + 18, bannerY + 28, { width: h.CONTENT_W - 30, ellipsis: true });

  const travelerLine = travelerName
    ? `Traveler: ${travelerName}${travelerEmail ? ` (${travelerEmail})` : ''}  |  `
    : '';
  doc
    .font('Helvetica')
    .fontSize(9)
    .fillColor(h.colors.muted)
    .text(
      pdfSafe(
        `${travelerLine}Start Date: ${trip.startDate || 'Flexible'}  |  ${days} Days / ${Math.max(
          1,
          days - 1
        )} Nights  |  ${travellers} Travellers`
      ),
      h.LEFT + 18,
      bannerY + 62,
      { width: h.CONTENT_W - 30 }
    );

  doc.y = bannerY + bannerH + 10;

  // 1. Trip Overview
  h.sectionHeading('1. Trip Overview & Route Summary');
  h.drawTable(
    ['Detail', isDraft ? 'Planned Details (Draft)' : 'Confirmed Plan'],
    [
      ['Status', isDraft ? 'Draft Plan (Not yet confirmed — preview for group review)' : `Confirmed (Reference ${refCode})`],
      ['Route (' + routeStops.length + ' stop' + (routeStops.length > 1 ? 's' : '') + ')', routeStops.join(' -> ')],
      ['Start Date & Duration', `${trip.startDate || 'Flexible'}  |  ${days} Days / ${Math.max(1, days - 1)} Nights`],
      ['Group Size & Style', `${travellers} Travellers (${trip.groupType || 'Group'})`],
      ['Target Group Budget', `${formatRs(budget)}  (${formatRs(perPerson)} per person)`],
      [
        'Travel Preferences',
        Array.isArray(trip.preferences) && trip.preferences.length
          ? trip.preferences.join(', ')
          : 'Balanced sightseeing & leisure',
      ],
    ],
    [0.3, 0.7]
  );

  // 2. Accommodation & Best Hotels
  if (trip.stayPlan && Array.isArray(trip.stayPlan.selectedHotels) && trip.stayPlan.selectedHotels.length) {
    h.sectionHeading('2. Selected Hotels & Room-Sharing Summary');
    const sharingLabels = {
      double: 'Double Sharing (2/room)',
      triple: 'Triple Sharing (3/room)',
      villa: 'Group Villa / Homestay (5/unit)',
    };
    h.paragraph(
      `Tier: ${trip.stayPlan.tier || 'Mid-Range'} | Room Style: ${
        sharingLabels[trip.stayPlan.roomSharing] || trip.stayPlan.roomSharing || 'Double Sharing'
      } | Rooms Required: ${trip.stayPlan.roomsNeeded || 1} | Total Nights: ${
        trip.stayPlan.totalNights || Math.max(1, days - 1)
      } | Estimated Stay Cost: ${formatRs(trip.stayPlan.estimatedStayCost)}`
    );
    h.drawTable(
      ['Stop', 'Selected Hotel / Resort', 'Area', 'Nights', 'Rate / Night'],
      trip.stayPlan.selectedHotels.map((hotel) => [
        hotel.destinationName || '-',
        hotel.hotelName || '-',
        hotel.area || '-',
        String(hotel.nights || 1),
        formatRs(hotel.nightlyRate),
      ]),
      [0.19, 0.34, 0.21, 0.1, 0.16]
    );
  }

  // 3. Tempo Traveller / Group Vehicle Plan
  if (trip.transportPlan && trip.transportPlan.vehicleLabel) {
    h.sectionHeading('3. Group Vehicle & Tempo Traveller Plan');
    h.drawTable(
      ['Transport Detail', 'Estimated Specification'],
      [
        ['Vehicle Selected', `${trip.transportPlan.vehicleLabel} (${trip.transportPlan.seats || travellers} seats)`],
        ['Pickup & Drop Hub', trip.transportPlan.pickupHub || 'Primary Airport / Railway Hub'],
        [
          'Estimated Distance & Tariff',
          `${Number(trip.transportPlan.estimatedKm || 0).toLocaleString('en-IN')} km @ ${formatRs(
            trip.transportPlan.ratePerKm
          )} / km`,
        ],
        [
          'Driver Bhatta & Permits',
          `Driver Bhatta: ${formatRs(trip.transportPlan.driverAllowance)}  |  Tolls & Hill Permits: ${formatRs(
            trip.transportPlan.tollPermit
          )}`,
        ],
        [
          'Estimated Vehicle Cost',
          `${formatRs(trip.transportPlan.estimatedTransportCost)}  (${formatRs(
            trip.transportPlan.perPersonTransport
          )} per person)`,
        ],
      ],
      [0.34, 0.66]
    );
  }

  // 4. INR Expense Split
  if (trip.expenses && typeof trip.expenses === 'object') {
    const expEntries = Object.entries(trip.expenses).filter(([, v]) => Number(v) > 0);
    if (expEntries.length) {
      const expTotal = expEntries.reduce((sum, [, v]) => sum + (Number(v) || 0), 0);
      const expRows = expEntries.map(([k, v]) => [
        k.charAt(0).toUpperCase() + k.slice(1),
        formatRs(v),
        formatRs(Math.round(Number(v) / travellers)),
      ]);
      expRows.push(['Total Estimated Expenses', formatRs(expTotal), formatRs(Math.round(expTotal / travellers))]);

      h.sectionHeading('4. INR Budget & Per-Person Expense Split');
      h.drawTable(['Expense Category', 'Group Total (INR)', 'Per Person (INR)'], expRows, [0.46, 0.27, 0.27]);
    }
  }

  // 5. Day-Wise Itinerary
  h.sectionHeading(`5. Day-Wise Itinerary (${days} Days)`);
  const itinerary = Array.isArray(trip.itinerary) ? trip.itinerary : [];
  if (!itinerary.length) {
    h.paragraph('No daily activities were recorded for this trip.');
  } else {
    for (const dayObj of itinerary) {
      h.ensureSpace(56);
      doc
        .font('Helvetica-Bold')
        .fontSize(10.2)
        .fillColor(h.colors.navy)
        .text(pdfSafe(`Day ${dayObj.day}: ${dayObj.title || `Day ${dayObj.day}`}`), h.LEFT, doc.y + 3, {
          width: h.CONTENT_W,
        });
      doc.moveDown(0.18);
      const acts = Array.isArray(dayObj.activities) ? dayObj.activities : [];
      if (acts.length) {
        h.bulletList(acts);
      }
    }
  }

  if (trip.notes) {
    h.sectionHeading('6. Group Notes & Special Instructions');
    h.paragraph(trip.notes);
  }

  h.ensureSpace(34);
  doc
    .font('Helvetica-Oblique')
    .fontSize(8.2)
    .fillColor(h.colors.muted)
    .text(
      isDraft
        ? 'Draft Preview: Review this plan with your group and click "Confirm & Save Trip" in TRiPSPHERE to lock in your confirmed trip reference.'
        : 'Note: Budgets, hotel tariffs, and Tempo Traveller quotes are planning estimates generated in TRiPSPHERE. Confirm live availability before departure.',
      h.LEFT,
      doc.y + 6,
      { width: h.CONTENT_W }
    );

  h.stampFooters(
    isDraft ? 'TRiPSPHERE Draft Trip Plan (Pre-Confirmation)' : `TRiPSPHERE Confirmed Trip Summary  |  Ref: ${refCode}`
  );
  doc.end();
}

// ============================================================================
// 1. DRAFT TRIP PDF EXPORT (BEFORE CONFIRMING — PUBLIC, STRICTLY SANITIZED)
// ============================================================================
export async function exportDraftTripPdf(req, res, next) {
  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const destinationNames = Array.isArray(body.destinationNames)
      ? body.destinationNames.slice(0, 8).map((n) => pdfSafe(n, 80)).filter(Boolean)
      : [];

    const itinerary = Array.isArray(body.itinerary)
      ? body.itinerary.slice(0, 30).map((d, idx) => ({
          day: cleanInt(d?.day, idx + 1, 30) || idx + 1,
          title: pdfSafe(d?.title || `Day ${idx + 1}`, 140),
          activities: Array.isArray(d?.activities)
            ? d.activities.slice(0, 20).map((a) => pdfSafe(a, 240)).filter(Boolean)
            : [],
        }))
      : [];

    if (!destinationNames.length && !itinerary.length) {
      return res.status(400).json({ error: 'Select at least one destination before exporting a draft PDF.' });
    }

    const ALLOWED_TIERS = new Set(['Budget', 'Mid-Range', 'Luxury']);
    const ALLOWED_SHARING = new Set(['double', 'triple', 'villa']);

    const rawStay = body.stayPlan && typeof body.stayPlan === 'object' ? body.stayPlan : null;
    const stayPlan = rawStay
      ? {
          tier: ALLOWED_TIERS.has(rawStay.tier) ? rawStay.tier : 'Mid-Range',
          roomSharing: ALLOWED_SHARING.has(rawStay.roomSharing) ? rawStay.roomSharing : 'double',
          roomsNeeded: Math.max(1, cleanInt(rawStay.roomsNeeded, 1, 30)),
          totalNights: Math.max(1, cleanInt(rawStay.totalNights, 1, 30)),
          estimatedStayCost: cleanInt(rawStay.estimatedStayCost, 0, 20000000),
          selectedHotels: Array.isArray(rawStay.selectedHotels)
            ? rawStay.selectedHotels.slice(0, 10).map((h) => ({
                destinationName: pdfSafe(h?.destinationName || '', 100),
                hotelName: pdfSafe(h?.hotelName || '', 120),
                area: pdfSafe(h?.area || '', 100),
                nights: Math.max(1, cleanInt(h?.nights, 1, 30)),
                nightlyRate: cleanInt(h?.nightlyRate, 0, 500000),
              }))
            : [],
        }
      : undefined;

    const rawTrans = body.transportPlan && typeof body.transportPlan === 'object' ? body.transportPlan : null;
    const transportPlan = rawTrans
      ? {
          vehicleLabel: pdfSafe(rawTrans.vehicleLabel || '', 120),
          seats: Math.max(1, cleanInt(rawTrans.seats, 4, 60)),
          pickupHub: pdfSafe(rawTrans.pickupHub || '', 120),
          estimatedKm: cleanInt(rawTrans.estimatedKm, 0, 20000),
          ratePerKm: cleanInt(rawTrans.ratePerKm, 0, 5000),
          driverAllowance: cleanInt(rawTrans.driverAllowance, 0, 200000),
          tollPermit: cleanInt(rawTrans.tollPermit, 0, 200000),
          estimatedTransportCost: cleanInt(rawTrans.estimatedTransportCost, 0, 20000000),
          perPersonTransport: cleanInt(rawTrans.perPersonTransport, 0, 10000000),
        }
      : undefined;

    const rawExp = body.expenses && typeof body.expenses === 'object' ? body.expenses : {};
    const expenses = {
      accommodation: cleanInt(rawExp.accommodation, 0),
      food: cleanInt(rawExp.food, 0),
      transportation: cleanInt(rawExp.transportation, 0),
      activities: cleanInt(rawExp.activities, 0),
      shopping: cleanInt(rawExp.shopping, 0),
      other: cleanInt(rawExp.other, 0),
    };

    const draftTrip = {
      tripTitle: pdfSafe(body.tripTitle || destinationNames.join(' -> '), 140),
      destinationNames,
      startDate: pdfSafe(body.startDate || 'Flexible', 30),
      days: Math.max(1, Math.min(30, cleanInt(body.days, 10, 30))),
      travellers: Math.max(1, Math.min(60, cleanInt(body.travellers, 4, 60))),
      groupType: pdfSafe(body.groupType || 'Friends Group', 50),
      budget: cleanInt(body.budget, 0),
      preferences: Array.isArray(body.preferences)
        ? body.preferences.slice(0, 12).map((p) => pdfSafe(p, 40)).filter(Boolean)
        : [],
      itinerary,
      expenses,
      stayPlan,
      transportPlan,
      notes: pdfSafe(body.notes || '', 600),
    };

    return streamTripPdf(res, draftTrip, {
      isDraft: true,
      refCode: 'DRAFT',
      travelerName: req.user?.name || '',
      travelerEmail: req.user?.email || '',
      filename: 'TRiPSPHERE_Draft_Trip_Plan.pdf',
    });
  } catch (err) {
    next(err);
  }
}

// ============================================================================
// 2. CONFIRMED TRIP PDF EXPORT (AFTER CONFIRMING — AUTHENTICATED OWNER-ONLY)
// ============================================================================
export async function exportTripDetailsPdf(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid trip identifier.' });
    }

    const trip = await TripRepo.findById(id);
    if (!trip) {
      return res.status(404).json({ error: 'Confirmed trip not found.' });
    }
    if (String(trip.userId) !== String(req.user.id)) {
      return res.status(403).json({ error: 'You do not have permission to export this trip.' });
    }

    const routeStops =
      Array.isArray(trip.destinationNames) && trip.destinationNames.length
        ? [...trip.destinationNames]
        : [trip.destinationName || 'Planned Journey'];

    if (routeStops.length === 1 && routeStops[0] === 'Planned Journey' && trip.destinationId) {
      const dest = await DestinationRepo.findById(trip.destinationId);
      if (dest?.name) routeStops[0] = dest.name;
    }

    const refCode = 'TS-' + String(trip._id).slice(-6).toUpperCase();
    return streamTripPdf(
      res,
      { ...trip, destinationNames: routeStops },
      {
        isDraft: false,
        refCode,
        travelerName: req.user?.name || 'TRiPSPHERE Traveler',
        travelerEmail: req.user?.email || '',
        filename: `TRiPSPHERE_Trip_${refCode}.pdf`,
      }
    );
  } catch (err) {
    next(err);
  }
}
