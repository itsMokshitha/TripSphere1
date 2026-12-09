// TRiPSPHERE — Smart INR Travel Budget Calculator with Live Recalculation & Currency Conversion
import { apiRequest } from './api.js';
import { escapeHtml, formatINR } from './app.js';

const EXPENSE_FIELDS = [
  { key: 'accommodation', label: 'Accommodation' },
  { key: 'food', label: 'Food & Dining' },
  { key: 'transportation', label: 'Transportation' },
  { key: 'activities', label: 'Activities & Sightseeing' },
  { key: 'shopping', label: 'Shopping & Souvenirs' },
  { key: 'other', label: 'Other Expenses' },
];

let exchangeState = {
  loaded: false,
  live: false,
  source: 'Loading exchange rates...',
  rates: {
    USD: 0.0119,
    EUR: 0.011,
    GBP: 0.0094,
    AED: 0.0437,
    JPY: 1.82,
    SGD: 0.016,
    THB: 0.41,
    AUD: 0.0182,
  },
};

export function getExpensesFromInputs() {
  const result = {};
  for (const field of EXPENSE_FIELDS) {
    const el = document.getElementById(`exp-${field.key}`);
    const val = Number(el?.value || 0);
    result[field.key] = Number.isFinite(val) && val >= 0 ? Math.round(val) : 0;
  }
  return result;
}

export function setExpensesToInputs(expenses = {}) {
  for (const field of EXPENSE_FIELDS) {
    const el = document.getElementById(`exp-${field.key}`);
    if (el) el.value = Math.max(0, Math.round(Number(expenses[field.key]) || 0));
  }
  recalculateBudget();
}

export function autoFillExpenses(destCostPerPerson, days, travellers, stopCount = 1) {
  const basePerPerson = Math.max(3000, Number(destCostPerPerson) || 15000);
  const dayFactor = Math.max(0.5, (Number(days) || 10) / 4);
  const people = Math.max(1, Number(travellers) || 4);
  const stops = Math.max(1, Number(stopCount) || 1);

  // Shared group transport / stay slightly lowers per-person overhead for larger groups,
  // while multiple stops add inter-city road/rail transfer allowance.
  const groupEfficiency = people >= 4 ? 0.92 : 1;
  const transferFactor = stops > 1 ? 1 + (stops - 1) * 0.08 : 1;
  const totalEst = Math.round(basePerPerson * dayFactor * people * groupEfficiency * transferFactor);

  const transportShare = stops > 1 ? 0.28 : 0.24;
  const stayShare = stops > 1 ? 0.31 : 0.34;

  const breakdown = {
    accommodation: Math.round(totalEst * stayShare),
    food: Math.round(totalEst * 0.18),
    transportation: Math.round(totalEst * transportShare),
    activities: Math.round(totalEst * 0.12),
    shopping: Math.round(totalEst * 0.06),
    other: Math.round(totalEst * 0.05),
  };
  setExpensesToInputs(breakdown);
  return breakdown;
}

export function autoFillMultiDestinationExpenses(selectedDests, days, travellers) {
  const list = Array.isArray(selectedDests) && selectedDests.length ? selectedDests : [{ estimatedCost: 16000 }];
  const avgPerPerson =
    list.reduce((sum, d) => sum + (Number(d.estimatedCost) || 16000), 0) / list.length;
  return autoFillExpenses(avgPerPerson, days, travellers, list.length);
}

export function recalculateBudget() {
  const expenses = getExpensesFromInputs();
  const totalCost = Object.values(expenses).reduce((sum, n) => sum + n, 0);
  const travellers = Math.max(1, Number(document.getElementById('plan-travellers')?.value) || 1);
  const targetBudget = Math.max(0, Number(document.getElementById('plan-budget')?.value) || 0);

  const perPerson = Math.round(totalCost / travellers);
  const remaining = targetBudget - totalCost;

  const totalEl = document.getElementById('calc-total-cost');
  const perPersonEl = document.getElementById('calc-per-person');
  const perPersonLabel = document.getElementById('calc-per-person-label');
  const remainingEl = document.getElementById('calc-remaining');
  const statusEl = document.getElementById('calc-budget-status');
  const barsEl = document.getElementById('calc-breakdown-bars');

  if (totalEl) totalEl.textContent = formatINR(totalCost);
  if (perPersonEl) perPersonEl.textContent = formatINR(perPerson);
  if (perPersonLabel) {
    perPersonLabel.textContent =
      travellers > 1 ? `Per-Person Split (${travellers} travellers)` : 'Per-Person Expense';
  }
  if (remainingEl) {
    remainingEl.textContent = remaining >= 0 ? formatINR(remaining) : `-${formatINR(Math.abs(remaining))}`;
  }

  if (statusEl) {
    if (targetBudget === 0) {
      statusEl.className = 'status-banner status-banner--info';
      statusEl.textContent = 'Enter a target budget above to compare against your estimated expenses.';
    } else if (remaining >= 0) {
      const pctUsed = Math.min(100, Math.round((totalCost / targetBudget) * 100));
      statusEl.className = 'status-banner status-banner--ok';
      statusEl.textContent = `Within Budget — ${pctUsed}% allocated, ${formatINR(remaining)} remaining cushion.`;
    } else {
      statusEl.className = 'status-banner status-banner--warn';
      statusEl.textContent = `Over Budget by ${formatINR(Math.abs(remaining))} — consider adjusting accommodation, transport, or target budget.`;
    }
  }

  if (barsEl) {
    barsEl.innerHTML = EXPENSE_FIELDS.map((field) => {
      const val = expenses[field.key];
      const pct = totalCost > 0 ? Math.round((val / totalCost) * 100) : 0;
      return `
        <div class="budget-bar-row">
          <div class="budget-bar-meta">
            <span>${escapeHtml(field.label)}</span>
            <span class="tabular">${formatINR(val)} (${pct}%)</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill ${field.key === 'accommodation' || field.key === 'transportation' ? 'progress-fill--coral' : ''}" style="width:${pct}%;"></div>
          </div>
        </div>
      `;
    }).join('');
  }

  updateCurrencyConversion(totalCost, perPerson);
}

function updateCurrencyConversion(totalINR, perPersonINR) {
  const select = document.getElementById('calc-currency');
  const outEl = document.getElementById('calc-currency-output');
  const noteEl = document.getElementById('calc-currency-note');
  if (!select || !outEl) return;

  const code = select.value;
  if (!code || code === 'INR') {
    outEl.textContent = `Primary Currency: ${formatINR(totalINR)} total (${formatINR(perPersonINR)} / person)`;
    if (noteEl) noteEl.textContent = 'Indian Rupees (₹) is the primary currency across TripSphere.';
    return;
  }

  const rate = exchangeState.rates[code] || 0;
  const convertedTotal = (totalINR * rate).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const convertedPerPerson = (perPersonINR * rate).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  outEl.textContent = `Approx. ${code} ${convertedTotal} total (${code} ${convertedPerPerson} / person)`;
  if (noteEl) {
    noteEl.textContent = exchangeState.live
      ? `Converted via live exchange rate API (1 INR ≈ ${rate.toFixed(4)} ${code}).`
      : `Illustrative sample conversion (live exchange-rate API unavailable; 1 INR ≈ ${rate.toFixed(4)} ${code}).`;
  }
}

export async function initBudgetCalculator() {
  for (const field of EXPENSE_FIELDS) {
    const input = document.getElementById(`exp-${field.key}`);
    input?.addEventListener('input', recalculateBudget);
  }
  document.getElementById('plan-travellers')?.addEventListener('input', recalculateBudget);
  document.getElementById('plan-budget')?.addEventListener('input', recalculateBudget);
  document.getElementById('calc-currency')?.addEventListener('change', recalculateBudget);

  recalculateBudget();

  try {
    const res = await apiRequest('/api/exchange-rates');
    if (res && res.rates) {
      exchangeState = {
        loaded: true,
        live: Boolean(res.live),
        source: res.source || '',
        rates: res.rates,
      };
      recalculateBudget();
    }
  } catch {
    exchangeState.loaded = true;
    exchangeState.live = false;
    recalculateBudget();
  }
}
