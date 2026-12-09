// TRiPSPHERE — Smart 10-Day Full-State Circuit & Multi-Destination Group Trip Planner
import { apiRequest, downloadPdfBlob } from './api.js';
import { initShell, state, escapeHtml, formatINR, showToast, openInfoModal, closeGlobalModal } from './app.js';
import {
  initBudgetCalculator,
  autoFillMultiDestinationExpenses,
  getExpensesFromInputs,
  setExpensesToInputs,
  recalculateBudget,
} from './budget.js';
import {
  VEHICLE_FLEET,
  calculateStaySummary,
  calculateTransportEstimate,
  recommendVehicleType,
  estimateCircuitKm,
  getDefaultPickupHub,
} from './staysTransport.js';

let destinations = [];
let selectedRouteIds = [];
let currentMode = 'state-circuit'; // 'state-circuit' | 'multi' | 'single'
let currentItinerary = [];
let editingTripId = null;

// Accommodation & Tempo Traveller planner state
let currentStayTier = 'Mid-Range';
let currentRoomSharing = 'double';
let selectedHotelOverrides = {}; // { [destinationId]: hotelName }
let currentVehicleType = 'sedan';
let userOverrodeVehicle = false;
let customCircuitKm = 0;
let customPickupHub = '';
let latestStaySummary = null;
let latestTransportEstimate = null;

// Curated 10-day state circuit blueprints (natural road-trip order across all 17 Indian states & UTs)
const STATE_CIRCUIT_ORDER = {
  'Himachal Pradesh': ['Shimla', 'Manali', 'Kasol & Parvati Valley', 'Bir Billing', 'Dharamshala', 'Dalhousie & Khajjiar', 'Spiti Valley'],
  'Jammu and Kashmir': ['Srinagar (Kashmir)', 'Sonamarg', 'Gulmarg', 'Pahalgam', 'Patnitop'],
  Kerala: ['Kochi', 'Munnar', 'Thekkady', 'Alleppey', 'Varkala', 'Wayanad'],
  Rajasthan: ['Jaipur', 'Pushkar', 'Jodhpur', 'Jaisalmer', 'Udaipur', 'Mount Abu'],
  Karnataka: ['Bengaluru', 'Mysuru', 'Coorg', 'Chikmagalur', 'Gokarna', 'Hampi'],
  'Andhra Pradesh': ['Visakhapatnam', 'Araku Valley', 'Lambasingi', 'Gandikota', 'Tirupati'],
  'Tamil Nadu': ['Mahabalipuram', 'Ooty', 'Kodaikanal', 'Madurai', 'Rameswaram', 'Kanyakumari'],
  Goa: ['North Goa', 'Old Goa & Panaji', 'Dudhsagar & Mollem', 'South Goa'],
  Uttarakhand: ['Rishikesh', 'Mussoorie', 'Auli', 'Nainital', 'Jim Corbett'],
  'West Bengal': ['Kolkata', 'Sundarbans', 'Shantiniketan', 'Darjeeling', 'Kalimpong'],
  Meghalaya: ['Shillong', 'Cherrapunji', 'Mawlynnong', 'Dawki & Shnongpdeng'],
  'Uttar Pradesh': ['Agra', 'Mathura & Vrindavan', 'Lucknow', 'Ayodhya', 'Varanasi'],
  Telangana: ['Hyderabad', 'Ananthagiri Hills', 'Warangal', 'Nagarjuna Sagar', 'Adilabad'],
  Gujarat: ['Statue of Unity (Kevadia)', 'Gir National Park', 'Somnath & Dwarka', 'Rann of Kutch'],
  Punjab: ['Chandigarh', 'Anandpur Sahib & Patiala', 'Amritsar'],
  Ladakh: ['Leh', 'Nubra Valley', 'Pangong & Tso Moriri'],
  'Andaman and Nicobar Islands': ['Port Blair', 'Havelock Island', 'Neil Island (Shaheed Dweep)'],
};

const SIGNATURE_STATE_10DAY = {
  'Himachal Pradesh': [
    {
      title: 'Shimla — Arrival, The Ridge & Mall Road',
      activities: [
        'Group arrival in Shimla (via Chandigarh/Kalka) and hotel check-in',
        'Walk along The Ridge, Christ Church, and Scandal Point',
        'Group welcome dinner at a colonial Mall Road cafe',
      ],
    },
    {
      title: 'Shimla — Kufri Snow Point & Jakhoo Temple',
      activities: [
        'Morning excursion to Kufri ridge viewpoints and cedar trails',
        'Visit hilltop Jakhoo Temple and Viceregal Lodge heritage estate',
        'Evening woollen and local craft shopping at Lakkar Bazaar',
      ],
    },
    {
      title: 'Scenic Road Transfer: Shimla → Kullu → Manali',
      activities: [
        'Early group road journey along the Beas River valley toward Manali',
        'Lunch & optional Beas river-rafting stop in Kullu Valley',
        'Evening check-in at Manali and stroll down Mall Road',
      ],
    },
    {
      title: 'Manali — Solang Valley & Atal Tunnel (Sissu)',
      activities: [
        'Full-day group outing to Solang Valley for snow activities or ropeway',
        'Drive through the Atal Tunnel to Sissu Waterfall & Lahaul valley views',
        'Bonfire dinner and mountain music in Old Manali',
      ],
    },
    {
      title: 'Manali → Kasol & Parvati Valley',
      activities: [
        'Morning visit to cedar-framed Hadimba Devi Temple before departing Manali',
        'Scenic riverside drive into Parvati Valley and check-in at Kasol',
        'Chalal pine river walk, Manikaran hot springs, and riverside cafe evening',
      ],
    },
    {
      title: 'Kasol → Bir Billing (Paragliding Capital)',
      activities: [
        'Morning drive across Mandi and Joginder Nagar hills to Bir',
        'Tandem paragliding flight from Billing take-off ridge to Bir landing site',
        'Sunset gathering at Bir landing meadows and Tibetan monastery cafes',
      ],
    },
    {
      title: 'Bir Billing → Dharamshala (McLeod Ganj)',
      activities: [
        'Morning highway drive across Kangra Valley tea slopes to Dharamshala',
        'Check-in at McLeod Ganj and visit Tsuglagkhang (Dalai Lama Temple)',
        'Tibetan momos, thukpa dinner, and sunset at Naddi Viewpoint',
      ],
    },
    {
      title: 'Dharamshala — Bhagsunag, Triund Trail & Cricket Stadium',
      activities: [
        'Morning hike toward Bhagsunag Waterfall and Galu / Triund ridge trail',
        'Visit Norbulingka Institute Tibetan arts workshops',
        'Photo stop at the scenic HPCA Cricket Stadium framed by Dhauladhar peaks',
      ],
    },
    {
      title: 'Dharamshala → Dalhousie & Khajjiar Meadow',
      activities: [
        'Scenic drive through Chamba valley pine ridges to Dalhousie',
        'Afternoon excursion to Khajjiar alpine meadow ("Mini Switzerland of India")',
        'Stroll through Kalatop forest views and farewell group mountain dinner',
      ],
    },
    {
      title: 'Dalhousie — Dainkund Views, Souvenirs & Departure',
      activities: [
        'Leisurely morning walk near Panchpula and Gandhi Chowk',
        'Pick up Kangra tea, shawls, and local handicrafts',
        'Group check-out and onward departure via Pathankot / Chandigarh',
      ],
    },
  ],
  'Jammu and Kashmir': [
    {
      title: 'Srinagar — Arrival & Dal Lake Shikara Cruise',
      activities: [
        'Group arrival in Srinagar and traditional Dal Lake houseboat check-in',
        'Sunset wooden shikara cruise across Dal Lake and floating lotus gardens',
        'Authentic Kashmiri Wazwan group feast',
      ],
    },
    {
      title: 'Srinagar — Mughal Gardens & Old City Crafts',
      activities: [
        'Morning visit to Nishat Bagh, Shalimar Bagh, and Chashme Shahi',
        'Panoramic valley views from Shankaracharya Temple',
        'Pashmina, walnut woodcraft, and saffron bazaar exploration',
      ],
    },
    {
      title: 'Srinagar → Sonamarg (Meadow of Gold)',
      activities: [
        'Scenic morning drive along the gushing Sindh River to Sonamarg',
        'Pony ride or trek to Thajiwas Glacier snow viewpoint',
        'Evening alpine dinner and stargazing stay in Sonamarg',
      ],
    },
    {
      title: 'Sonamarg — Zero Point Views → Transfer to Gulmarg',
      activities: [
        'Morning excursion toward Zoji La / Zero Point snow meadows (seasonal)',
        'Drive via Tangmarg pine forests to Gulmarg hill resort',
        'Check-in and cozy evening Kashmiri Kahwa tasting',
      ],
    },
    {
      title: 'Gulmarg — Gondola Phase 1 & 2 Snow Peaks',
      activities: [
        'Ride the Gulmarg Gondola to Kongdoori and Apharwat snow peaks',
        'Group snow sports, sledging, or summer meadow walks',
        'Visit St. Mary’s Church and Strawberry Valley viewpoints',
      ],
    },
    {
      title: 'Gulmarg → Pahalgam via Pampore Saffron Fields',
      activities: [
        'Scenic drive southward stopping at Pampore saffron fields and Awantipora ruins',
        'Arrival in Pahalgam and riverside check-in along the Lidder River',
        'Relaxed group evening under pine-covered slopes',
      ],
    },
    {
      title: 'Pahalgam — Betaab Valley, Aru & Chandanwari',
      activities: [
        'Group jeep excursion to emerald Betaab Valley and Aru meadow',
        'Optional riverside picnic or Lidder white-water rafting',
        'Evening bonfire and group music by the valley',
      ],
    },
    {
      title: 'Pahalgam — Baisaran Meadow → Transfer to Patnitop',
      activities: [
        'Morning visit to Baisaran ("Mini Switzerland") pine clearing',
        'Scenic mountain highway transfer south toward Patnitop plateau',
        'Check-in at cedar-framed Patnitop ridge hotel',
      ],
    },
    {
      title: 'Patnitop — Nathatop Skyview & Sanasar Lake',
      activities: [
        'Morning gondola ride to Nathatop panoramic ridge',
        'Excursion to Sanasar meadow and lake for group activities or paragliding',
        'Farewell group dinner in the Shivalik pine hills',
      ],
    },
    {
      title: 'Patnitop — Pine Walk & Onward Departure',
      activities: [
        'Morning visit to ancient Naag Mandir pine trail',
        'Local dry-fruit, saffron, and handicraft shopping',
        'Group check-out and onward departure via Jammu / Udhampur',
      ],
    },
  ],
};

const SIGNATURE_SINGLE_10DAY = {
  Manali: [
    { title: 'Arrival & Local Manali', activities: ['Arrival in Manali and resort check-in', 'Cedar walk through Van Vihar', 'Evening Mall Road exploration and Himachali cafe dinner'] },
    { title: 'Solang Valley & Snow Adventure', activities: ['Scenic morning drive to Solang Valley', 'Ropeway ride, snow trails, or paragliding (seasonal)', 'Hot mountain tea overlooking Dhauladhar peaks'] },
    { title: 'Atal Tunnel & Sissu Valley Excursion', activities: ['Drive through Atal Tunnel into Lahaul Valley', 'Visit Sissu Waterfall and glacial lake viewpoint', 'Return to Manali for riverside dinner'] },
    { title: 'Temples & Old Manali Culture', activities: ['Morning visit to Hadimba Devi Temple', 'Manu Temple and walk into Old Manali', 'Artisan boutiques and acoustic evening cafes'] },
    { title: 'Vashisht Hot Springs & Jogini Falls', activities: ['Guided morning hike to Jogini Waterfall', 'Relax at Vashisht natural hot springs', 'Traditional Himachali Dham lunch'] },
    { title: 'Naggar Castle & Roerich Art Gallery', activities: ['Heritage Naggar Castle and Nicholas Roerich Gallery', 'Jana Waterfall wooden-mill lunch stop', 'Return to Manali for bonfire evening'] },
    { title: 'Kullu Valley & River Rafting Day', activities: ['Morning Beas river rafting adventure in Kullu', 'Visit Great Himalayan National Park edge or shawl weavers', 'Relaxed riverside dinner'] },
    { title: 'Kasol & Manikaran Day Excursion', activities: ['Scenic day drive into Parvati Valley and Kasol', 'Visit Manikaran hot springs and Chalal forest trail', 'Evening return to Manali'] },
    { title: 'Hampta / Sethan Igloo Ridge & Cafes', activities: ['Jeep excursion to Sethan snow/alpine village viewpoint', 'Afternoon cafe-hopping and local bakery trail in Old Manali', 'Farewell group mountain feast'] },
    { title: 'Local Shopping & Departure', activities: ['Tibetan Monastery visit and woollen shopping', 'Leisurely mountain-view breakfast', 'Check-out and onward departure'] },
  ],
  'Srinagar (Kashmir)': [
    { title: 'Arrival & Dal Lake Shikara', activities: ['Arrival in Srinagar and houseboat check-in', 'Golden-hour wooden shikara ride across Dal Lake', 'Traditional Kashmiri Wazwan dinner'] },
    { title: 'Mughal Gardens & Old Srinagar', activities: ['Stroll through Nishat Bagh and Shalimar Bagh', 'Views from Shankaracharya Temple', 'Pashmina and saffron bazaar walk'] },
    { title: 'Nigeen Lake & Heritage Old City', activities: ['Morning visit to Hazratbal Shrine and Jamia Masjid', 'Artisan papier-mache and copperware workshop walk', 'Sunset boat glide on quiet Nigeen Lake'] },
    { title: 'Gulmarg Alpine Meadow & Gondola', activities: ['Day drive to Gulmarg pine meadows', 'Gulmarg Gondola Phase 1 & 2 snow viewpoints', 'Evening Kahwa back in Srinagar'] },
    { title: 'Sonamarg Glacier Valley Day Trip', activities: ['Drive along Sindh River to Sonamarg', 'Walk toward Thajiwas Glacier viewpoint', 'Evening relaxation by the lakeside'] },
    { title: 'Doodhpathri Secret Meadow Excursion', activities: ['Scenic drive to Doodhpathri rolling green meadows', 'Picnic beside the milky Shaliganga mountain stream', 'Return to Srinagar for Kashmiri kebab dinner'] },
    { title: 'Pahalgam & Lidder River Valley', activities: ['Drive past Pampore saffron fields to Pahalgam', 'Walk along Lidder River and pine groves', 'Overnight stay in Pahalgam'] },
    { title: 'Betaab Valley & Aru Meadow', activities: ['Tour of Betaab Valley and Aru meadow', 'Optional pony ride to Baisaran meadow', 'Evening bonfire in Pahalgam'] },
    { title: 'Yusmarg Pine Ridges & Return to Srinagar', activities: ['Scenic return via Yusmarg or Charar-i-Sharif viewpoints', 'Final shopping at Lal Chowk and Polo View Market', 'Farewell Kashmiri dinner on Dal Lake'] },
    { title: 'Floating Market & Departure', activities: ['Early dawn floating vegetable market visit', 'Craft and dry-fruit souvenir pickup', 'Check-out and airport departure'] },
  ],
  Darjeeling: [
    { title: 'Arrival & Chowrasta Promenade', activities: ['Arrival in Darjeeling and hillside check-in', 'Evening walk along Mall Road and Chowrasta', 'First-flush Darjeeling tea tasting'] },
    { title: 'Tiger Hill & Himalayan Toy Train', activities: ['Pre-dawn Kanchenjunga sunrise at Tiger Hill', 'Batasia Loop and Ghoom Monastery', 'UNESCO Himalayan Toy Train ride'] },
    { title: 'Tea Gardens & Monastery Heritage', activities: ['Guided tour of Happy Valley Tea Estate', 'Japanese Peace Pagoda and Dali Monastery', 'Tibetan momos and thukpa dinner'] },
    { title: 'Mountaineering Institute & Ropeway', activities: ['Himalayan Mountaineering Institute & Padmaja Park visit', 'Darjeeling Ropeway ride over tea valleys', 'Evening bakery stop at Glenary’s'] },
    { title: 'Mirik Lake & Gopaldhara Day Trip', activities: ['Drive through Gopaldhara tea slopes to Mirik', 'Boating at Sumendu Lake and Pashupati views', 'Return to Darjeeling'] },
    { title: 'Lamahatta Pine Forest & Tinchuley', activities: ['Lamahatta Eco Park prayer-flag trail', 'Tinchuley viewpoint overlooking Teesta River', 'Orange orchard and homestyle lunch'] },
    { title: 'Kurseong & Makaibari Heritage Trail', activities: ['Scenic hill drive to Kurseong Eagle’s Crag', 'Visit historic Makaibari organic tea estate', 'Evening return to Darjeeling'] },
    { title: 'Kalimpong & Deolo Ridge Excursion', activities: ['Cross Teesta valley to Kalimpong Deolo Hill', 'Visit Zang Dhok Palri Monastery and cactus nurseries', 'Return to Darjeeling for dinner'] },
    { title: 'Rock Garden, Chatakpur & Farewell Evening', activities: ['Morning excursion to Rock Garden and Ganga Maya Park', 'Leisure afternoon at Keventer’s terrace', 'Farewell Darjeeling group dinner'] },
    { title: 'Estate Tea Shopping & Departure', activities: ['Single-estate tea and woollens shopping', 'Scenic coffee stop overlooking the valley', 'Check-out and onward departure'] },
  ],
};

const PREFERENCE_ACTIVITIES = {
  Beaches: 'Golden-hour shoreline walk and group coastal activities',
  Mountains: 'Scenic mountain ridge viewpoint and pine trail',
  Adventure: 'Guided group adventure activity or outdoor trail excursion',
  Shopping: 'Explore local craft bazaars, boutiques, and souvenirs',
  Museums: 'Visit the flagship regional museum and heritage gallery',
  Food: 'Shared regional food trail and signature local group dinner',
  Nature: 'Morning waterfall hike, botanical garden, or nature reserve',
  Heritage: 'Guided architectural walk through historic forts and old quarters',
  'Spiritual tourism': 'Peaceful dawn visit to iconic local temples, monasteries, or ghats',
};

function getSelectedPreferences() {
  return [...document.querySelectorAll('input[name="trip-pref"]:checked')].map((el) => el.value);
}

function getSelectedDestinations() {
  if (currentMode === 'single') {
    const id = document.getElementById('plan-destination')?.value;
    const found = destinations.find((d) => d._id === id);
    return found ? [found] : [];
  }
  return selectedRouteIds
    .map((id) => destinations.find((d) => d._id === id))
    .filter(Boolean);
}

function allocateDaysAcrossStops(stops, totalDays) {
  const n = stops.length;
  const days = Math.max(n, totalDays);
  const base = Math.floor(days / n);
  let remainder = days % n;
  return stops.map((stop, idx) => {
    // Give extra days to middle/headline stops first
    const extra = remainder > 0 ? 1 : 0;
    if (remainder > 0) remainder -= 1;
    return { stop, allocated: base + extra, index: idx };
  });
}

function generateRouteItinerary(selectedDests, days, preferences, stateRegion = '', groupType = 'Friends Group') {
  const numDays = Math.max(1, Math.min(30, Number(days) || 10));
  if (!selectedDests.length) return [];

  // 1. Check curated 10-day state circuit blueprint when full state 10-day circuit matches
  if (
    currentMode === 'state-circuit' &&
    numDays === 10 &&
    selectedDests.length >= 5 &&
    stateRegion &&
    SIGNATURE_STATE_10DAY[stateRegion]
  ) {
    return SIGNATURE_STATE_10DAY[stateRegion].map((dayObj, idx) => {
      const acts = [...dayObj.activities];
      if (preferences.length && idx === 4) {
        const extra = PREFERENCE_ACTIVITIES[preferences[0]];
        if (extra && !acts.some((a) => a.toLowerCase().includes(preferences[0].toLowerCase()))) {
          acts.push(`${preferences[0]} pick (${groupType}): ${extra}`);
        }
      }
      return { day: idx + 1, title: dayObj.title, activities: acts };
    });
  }

  // 2. Single-destination mode
  if (selectedDests.length === 1) {
    const dest = selectedDests[0];
    const sig = SIGNATURE_SINGLE_10DAY[dest.name];
    if (sig && numDays <= sig.length) {
      return sig.slice(0, numDays).map((dayObj, idx) => {
        const acts = [...dayObj.activities];
        if (idx === numDays - 1 && !acts.some((a) => a.toLowerCase().includes('departure'))) {
          acts.push(`Local shopping and departure from ${dest.name}`);
        }
        return { day: idx + 1, title: dayObj.title, activities: acts };
      });
    }

    const attractions = dest.attractions?.length
      ? dest.attractions
      : [`${dest.name} Landmark`, 'Scenic Viewpoint', 'Old Quarter', 'Local Market'];

    const plan = [];
    for (let i = 0; i < numDays; i++) {
      const dayNum = i + 1;
      if (dayNum === 1) {
        plan.push({
          day: 1,
          title: `Arrival in ${dest.name} & First Impressions`,
          activities: [
            `${groupType} arrival in ${dest.name} and hotel check-in`,
            `Orientation visit to ${attractions[0]}`,
            `Welcome group dinner sampling ${dest.state || dest.country} cuisine`,
          ],
        });
      } else if (dayNum === numDays && numDays > 1) {
        plan.push({
          day: dayNum,
          title: `${dest.name} — Local Shopping & Departure`,
          activities: [
            `Leisurely breakfast and final scenic stop in ${dest.name}`,
            `Local crafts and souvenir pickup`,
            `Check-out and onward departure`,
          ],
        });
      } else {
        const a1 = attractions[(i * 2 - 1) % attractions.length];
        const a2 = attractions[(i * 2) % attractions.length];
        const pref = preferences[(i - 1) % Math.max(1, preferences.length)];
        const acts = [`Morning visit to ${a1}`];
        if (a2 && a2 !== a1) acts.push(`Afternoon exploration of ${a2}`);
        acts.push(
          pref && PREFERENCE_ACTIVITIES[pref]
            ? `${pref}: ${PREFERENCE_ACTIVITIES[pref]}`
            : `Group evening walk and regional dining in ${dest.name}`
        );
        plan.push({ day: dayNum, title: `${dest.name} — ${a1}`, activities: acts });
      }
    }
    return plan;
  }

  // 3. Multi-Destination / Any Full-State Circuit Generator (2 to 8 stops across N days)
  const effectiveStops = selectedDests.slice(0, numDays);
  const allocation = allocateDaysAcrossStops(effectiveStops, numDays);
  const plan = [];
  let dayCursor = 1;

  allocation.forEach((segment, sIdx) => {
    const dest = segment.stop;
    const prevDest = sIdx > 0 ? allocation[sIdx - 1].stop : null;
    const attractions = dest.attractions?.length
      ? dest.attractions
      : [`${dest.name} Highlight`, 'Scenic Viewpoint', 'Local Market'];

    for (let localDay = 0; localDay < segment.allocated; localDay++) {
      const isFirstDayOverall = dayCursor === 1;
      const isLastDayOverall = dayCursor === numDays;
      const isTransferDay = sIdx > 0 && localDay === 0;
      const pref = preferences[(dayCursor - 1) % Math.max(1, preferences.length)];

      const acts = [];
      let title = '';

      if (isFirstDayOverall) {
        title = `${dest.name} — Group Arrival & Local Kickoff`;
        acts.push(`${groupType} arrival in ${dest.name} and group check-in`);
        acts.push(`First stop at ${attractions[0]}`);
        acts.push(
          attractions[1]
            ? `Evening stroll around ${attractions[1]} & group welcome dinner`
            : `Evening welcome dinner tasting ${dest.state || dest.country} specialties`
        );
      } else if (isTransferDay) {
        title = `Transfer: ${prevDest.name} → ${dest.name}`;
        acts.push(`Morning group road/rail transfer from ${prevDest.name} to ${dest.name}`);
        acts.push(`Check-in at ${dest.name} and afternoon visit to ${attractions[0]}`);
        if (isLastDayOverall) {
          acts.push(`Local shopping and onward group departure from ${dest.name}`);
        } else {
          acts.push(
            attractions[1]
              ? `Sunset exploration at ${attractions[1]} and group dinner`
              : `Relaxed evening dining and route recap with the group`
          );
        }
      } else if (isLastDayOverall) {
        title = `${dest.name} — Final Highlights & Departure`;
        const lastSpot = attractions[(localDay + 1) % attractions.length];
        acts.push(`Morning group visit to ${lastSpot}`);
        acts.push(`Local craft & souvenir shopping in ${dest.name}`);
        acts.push(`Check-out and onward departure — end of ${numDays}-day circuit`);
      } else {
        const a1 = attractions[(localDay * 2) % attractions.length];
        const a2 = attractions[(localDay * 2 + 1) % attractions.length];
        title = `${dest.name} — ${a1} & Sightseeing`;
        acts.push(`Morning exploration of ${a1}`);
        if (a2 && a2 !== a1) acts.push(`Afternoon group outing to ${a2}`);
        acts.push(
          pref && PREFERENCE_ACTIVITIES[pref]
            ? `${pref} focus: ${PREFERENCE_ACTIVITIES[pref]}`
            : `Evening group leisure and local culinary tasting in ${dest.name}`
        );
      }

      plan.push({ day: dayCursor, title, activities: acts });
      dayCursor += 1;
    }
  });

  return plan;
}

function renderRouteStops() {
  const listEl = document.getElementById('route-stops-list');
  const countEl = document.getElementById('route-stop-count');
  if (!listEl) return;

  const stops = selectedRouteIds
    .map((id) => destinations.find((d) => d._id === id))
    .filter(Boolean);

  if (countEl) countEl.textContent = String(stops.length);

  if (!stops.length) {
    listEl.innerHTML = `<div style="font-size:0.86rem;color:var(--muted);padding:10px 0;">No destinations selected yet. Add 2 or more stops below to build your group route.</div>`;
    return;
  }

  listEl.innerHTML = stops
    .map(
      (d, idx) => `
      <div class="route-stop-row">
        <div class="route-stop-main">
          <span class="route-stop-index tabular">${idx + 1}</span>
          <div>
            <div style="font-weight:600;font-size:0.92rem;color:var(--navy);">${escapeHtml(d.name)}</div>
            <div style="font-size:0.78rem;color:var(--muted);">${escapeHtml(
              d.country === 'India' ? `${d.state}, India` : d.country
            )} &middot; ${escapeHtml(d.category)} &middot; Est. ${formatINR(d.estimatedCost)}</div>
          </div>
        </div>
        <div class="route-stop-actions">
          <button type="button" class="btn btn-ghost btn-sm" data-move-stop="${idx}:-1" ${idx === 0 ? 'disabled' : ''} title="Move earlier">&uarr;</button>
          <button type="button" class="btn btn-ghost btn-sm" data-move-stop="${idx}:1" ${idx === stops.length - 1 ? 'disabled' : ''} title="Move later">&darr;</button>
          <button type="button" class="btn btn-ghost btn-sm" style="color:var(--danger);" data-remove-stop="${escapeHtml(d._id)}" ${
        stops.length <= 1 ? 'disabled' : ''
      }>Remove</button>
        </div>
      </div>
    `
    )
    .join('');

  listEl.querySelectorAll('[data-move-stop]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [idx, dir] = btn.dataset.moveStop.split(':').map(Number);
      const target = idx + dir;
      if (target < 0 || target >= selectedRouteIds.length) return;
      [selectedRouteIds[idx], selectedRouteIds[target]] = [
        selectedRouteIds[target],
        selectedRouteIds[idx],
      ];
      renderRouteStops();
      syncTitleBudgetAndItinerary(false);
    });
  });

  listEl.querySelectorAll('[data-remove-stop]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (selectedRouteIds.length <= 1) return;
      selectedRouteIds = selectedRouteIds.filter((id) => id !== btn.dataset.removeStop);
      renderRouteStops();
      syncTitleBudgetAndItinerary(false);
    });
  });
}

function updateModeVisibility() {
  const statePanel = document.getElementById('state-circuit-panel');
  const singlePanel = document.getElementById('single-dest-panel');
  const multiPanel = document.getElementById('multi-route-panel');

  if (statePanel) statePanel.style.display = currentMode === 'state-circuit' ? 'flex' : 'none';
  if (singlePanel) singlePanel.style.display = currentMode === 'single' ? 'flex' : 'none';
  if (multiPanel) multiPanel.style.display = currentMode === 'single' ? 'none' : 'block';

  document.querySelectorAll('#planner-mode-tabs .seg-btn').forEach((btn) => {
    const active = btn.dataset.planMode === currentMode;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  });
}

function loadStateCircuit(stateName) {
  let matching = [];
  if (stateName === 'REGION:Europe') {
    matching = destinations
      .filter((d) => d.region === 'Europe')
      .sort((a, b) => (b.popularity || 80) - (a.popularity || 80))
      .slice(0, 3);
  } else if (stateName === 'REGION:Asia') {
    matching = destinations
      .filter((d) => d.region === 'Asia')
      .sort((a, b) => (b.popularity || 80) - (a.popularity || 80))
      .slice(0, 3);
  } else {
    const order = STATE_CIRCUIT_ORDER[stateName];
    const inState = destinations.filter((d) => d.state === stateName);
    if (order) {
      matching = order
        .map((n) => inState.find((d) => d.name === n))
        .filter(Boolean);
      for (const d of inState) {
        if (!matching.some((m) => m._id === d._id)) matching.push(d);
      }
    } else {
      matching = inState;
    }
  }

  selectedRouteIds = matching.slice(0, 8).map((d) => d._id);
  renderRouteStops();
}

function renderStayAndTransportStudio(syncToBudgetInputs = true) {
  const stops = getSelectedDestinations();
  if (!stops.length) return;

  const days = Math.max(1, Math.min(30, Number(document.getElementById('plan-days')?.value) || 10));
  const travellers = Math.max(1, Number(document.getElementById('plan-travellers')?.value) || 4);
  const stateSelect = document.getElementById('plan-state-select');
  const rawState = currentMode === 'state-circuit' ? stateSelect?.value || '' : '';
  const stateRegion = rawState.startsWith('REGION:') ? '' : rawState;

  // 1. Accommodation & Best Hotels
  latestStaySummary = calculateStaySummary({
    stops,
    days,
    travellers,
    tier: currentStayTier,
    roomSharing: currentRoomSharing,
    selectedHotelOverrides,
  });

  const stripEl = document.getElementById('stay-summary-strip');
  if (stripEl) {
    stripEl.innerHTML = `
      <div class="stay-summary-metric">
        <span class="spec-label">Total Nights</span>
        <span class="stay-summary-val">${latestStaySummary.totalNights} Nights</span>
      </div>
      <div class="stay-summary-metric">
        <span class="spec-label">${escapeHtml(latestStaySummary.unitLabel)}s Needed</span>
        <span class="stay-summary-val">${latestStaySummary.roomsNeeded} × ${escapeHtml(latestStaySummary.unitLabel)}</span>
      </div>
      <div class="stay-summary-metric">
        <span class="spec-label">Total Group Stay</span>
        <span class="stay-summary-val">${formatINR(latestStaySummary.estimatedStayCost)}</span>
      </div>
      <div class="stay-summary-metric">
        <span class="spec-label">Stay / Person</span>
        <span class="stay-summary-val" style="color:var(--ocean);">${formatINR(latestStaySummary.perPersonStay)}</span>
      </div>
    `;
  }

  const hotelsContainer = document.getElementById('stay-hotels-container');
  if (hotelsContainer) {
    hotelsContainer.innerHTML = latestStaySummary.selectedHotels
      .map(
        (stopStay) => `
        <div class="stop-hotel-group">
          <div class="stop-hotel-head">
            <div>
              <strong style="color:var(--navy);font-size:0.96rem;">${escapeHtml(stopStay.destinationName)}</strong>
              <span style="margin-left:8px;font-size:0.8rem;color:var(--ocean);font-weight:600;">${escapeHtml(stopStay.nightRange)} (${stopStay.nights} ${stopStay.nights === 1 ? 'night' : 'nights'})</span>
            </div>
            <span class="tabular" style="font-size:0.84rem;color:var(--muted);">
              Selected Subtotal: <strong style="color:var(--navy);">${formatINR(stopStay.stopSubtotal)}</strong>
            </span>
          </div>
          <div class="hotel-tier-grid">
            ${stopStay.options
              .map((opt) => {
                const isSelected = opt.name === stopStay.hotelName;
                return `
                  <button
                    type="button"
                    class="hotel-option-card ${isSelected ? 'is-selected' : ''}"
                    data-pick-hotel-dest="${escapeHtml(stopStay.destinationId)}"
                    data-pick-hotel-name="${escapeHtml(opt.name)}"
                  >
                    <div>
                      <div class="hotel-card-meta">
                        <span>${escapeHtml(opt.tier)}${isSelected ? ' · Selected' : ''}</span>
                        <span class="tabular">★ ${escapeHtml(opt.rating)}</span>
                      </div>
                      <h4 class="hotel-card-name" style="margin-top:6px;">${escapeHtml(opt.name)}</h4>
                      <div class="hotel-card-area" style="margin-top:3px;">${escapeHtml(opt.area)}</div>
                      <div class="hotel-card-amenities" style="margin-top:8px;">${escapeHtml(opt.amenities)}</div>
                    </div>
                    <div class="hotel-card-price-row">
                      <span class="tabular" style="font-weight:600;color:var(--navy);">${formatINR(opt.nightlyRate)} / night</span>
                      <span style="font-size:0.75rem;color:${isSelected ? 'var(--ocean)' : 'var(--muted)'};font-weight:600;">${isSelected ? 'Included' : 'Select Stay'}</span>
                    </div>
                  </button>
                `;
              })
              .join('')}
          </div>
        </div>
      `
      )
      .join('');

    hotelsContainer.querySelectorAll('[data-pick-hotel-dest]').forEach((cardBtn) => {
      cardBtn.addEventListener('click', () => {
        const destId = cardBtn.dataset.pickHotelDest;
        const hotelName = cardBtn.dataset.pickHotelName;
        if (!destId || !hotelName) return;
        selectedHotelOverrides[destId] = hotelName;
        renderStayAndTransportStudio(true);
      });
    });
  }

  // 2. Tempo Traveller & Group Vehicle Estimator
  if (!userOverrodeVehicle) {
    currentVehicleType = recommendVehicleType(travellers);
  }
  const vehicleSelect = document.getElementById('transport-vehicle-select');
  const pickupInput = document.getElementById('transport-pickup-hub');
  const kmInput = document.getElementById('transport-km-input');

  if (vehicleSelect && vehicleSelect.value !== currentVehicleType) {
    vehicleSelect.value = currentVehicleType;
  }
  const effectivePickup = customPickupHub || getDefaultPickupHub(stops, stateRegion);
  if (pickupInput && document.activeElement !== pickupInput) {
    pickupInput.value = effectivePickup;
  }
  const autoKm = estimateCircuitKm(stops, days);
  const effectiveKm = customCircuitKm > 0 ? customCircuitKm : autoKm;
  if (kmInput && document.activeElement !== kmInput) {
    kmInput.value = String(effectiveKm);
  }

  latestTransportEstimate = calculateTransportEstimate({
    stops,
    days,
    travellers,
    vehicleType: currentVehicleType,
    customKm: effectiveKm,
    pickupHub: effectivePickup,
    stateRegion,
  });

  const warnEl = document.getElementById('transport-capacity-warning');
  if (warnEl) {
    if (latestTransportEstimate.capacityWarning) {
      warnEl.style.display = 'block';
      warnEl.textContent = `Group size (${travellers}) exceeds ${latestTransportEstimate.shortLabel} seating (${latestTransportEstimate.seats} seats). Click "Auto-Match to Group Size" to switch to a larger Tempo Traveller.`;
    } else {
      warnEl.style.display = 'none';
    }
  }

  const transportBox = document.getElementById('transport-breakdown-box');
  if (transportBox) {
    transportBox.innerHTML = `
      <div style="display:flex;align-items:baseline;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:10px;">
        <div>
          <strong style="color:var(--navy);font-size:1rem;">${escapeHtml(latestTransportEstimate.vehicleLabel)}</strong>
          <div style="font-size:0.8rem;color:var(--muted);margin-top:2px;">
            ${escapeHtml(latestTransportEstimate.bestFor)} &middot; ${escapeHtml(latestTransportEstimate.features.join(' · '))}
          </div>
        </div>
        <span style="font-size:0.8rem;color:var(--ocean);font-weight:600;">Pickup: ${escapeHtml(latestTransportEstimate.pickupHub)}</span>
      </div>
      <div class="transport-line">
        <span>Distance Tariff (<span class="tabular">${latestTransportEstimate.billableKm.toLocaleString('en-IN')} km</span> × <span class="tabular">${formatINR(latestTransportEstimate.ratePerKm)}/km</span>)</span>
        <strong class="tabular">${formatINR(latestTransportEstimate.distanceCost)}</strong>
      </div>
      <div class="transport-line">
        <span>Driver Allowance / Bhatta (<span class="tabular">${days} days</span> × <span class="tabular">${formatINR(latestTransportEstimate.driverPerDay)}/day</span>)</span>
        <strong class="tabular">${formatINR(latestTransportEstimate.driverAllowance)}</strong>
      </div>
      <div class="transport-line">
        <span>${latestTransportEstimate.isHill ? 'Hill State Permits, Green Tax, Tolls & Parking' : 'Inter-State Permits, Highway Tolls & Parking'}</span>
        <strong class="tabular">${formatINR(latestTransportEstimate.tollPermit)}</strong>
      </div>
      <div class="transport-line transport-line--total">
        <strong>Total Vehicle Estimate (${travellers} travellers)</strong>
        <span class="tabular"><strong>${formatINR(latestTransportEstimate.estimatedTransportCost)}</strong> <span style="font-size:0.84rem;color:var(--ocean);font-weight:600;">(${formatINR(latestTransportEstimate.perPersonTransport)} / person)</span></span>
      </div>
    `;
  }

  // 3. Sync live accommodation & transport figures into Budget Calculator inputs
  if (syncToBudgetInputs) {
    const accInput = document.getElementById('exp-accommodation');
    const trInput = document.getElementById('exp-transportation');
    if (accInput) accInput.value = String(latestStaySummary.estimatedStayCost);
    if (trInput) trInput.value = String(latestTransportEstimate.estimatedTransportCost);
    if (!editingTripId) {
      const exps = getExpensesFromInputs();
      const newTotal = Object.values(exps).reduce((a, b) => a + b, 0);
      const budgetInput = document.getElementById('plan-budget');
      if (budgetInput) budgetInput.value = String(newTotal);
    }
    recalculateBudget();
  }
}

function syncTitleBudgetAndItinerary(preserveExistingItinerary = false) {
  const stops = getSelectedDestinations();
  if (!stops.length) return;

  const days = Math.max(1, Math.min(30, Number(document.getElementById('plan-days')?.value) || 10));
  const travellers = Math.max(1, Number(document.getElementById('plan-travellers')?.value) || 4);
  const groupType = document.getElementById('plan-group-type')?.value || 'Friends Group';
  const stateSelect = document.getElementById('plan-state-select');
  const titleInput = document.getElementById('plan-title');
  const budgetInput = document.getElementById('plan-budget');

  const rawState = currentMode === 'state-circuit' ? stateSelect?.value || '' : '';
  const stateLabel = rawState.startsWith('REGION:') ? `${rawState.slice(7)} Highlights` : rawState;

  if (titleInput && !editingTripId) {
    if (currentMode === 'state-circuit' && stateLabel) {
      titleInput.value = `${stateLabel} ${days}-Day Circuit (${stops.map((s) => s.name.replace(/\s*\(.*?\)/g, '')).join(' → ')})`;
    } else if (stops.length > 1) {
      titleInput.value = `${stops.map((s) => s.name.replace(/\s*\(.*?\)/g, '')).join(' → ')} (${days}-Day Group Trip)`;
    } else {
      titleInput.value = `${stops[0].name} (${days}-Day Trip)`;
    }
  }

  if (!editingTripId) {
    autoFillMultiDestinationExpenses(stops, days, travellers);
  }

  renderStayAndTransportStudio(!editingTripId);

  if (!preserveExistingItinerary) {
    currentItinerary = generateRouteItinerary(
      stops,
      days,
      getSelectedPreferences(),
      rawState.startsWith('REGION:') ? '' : rawState,
      groupType
    );
    renderItineraryEditor();
  }
}

function renderItineraryEditor() {
  const container = document.getElementById('itinerary-container');
  const heading = document.getElementById('itinerary-heading');
  if (!container) return;

  const stops = getSelectedDestinations();
  if (heading) {
    heading.textContent =
      stops.length > 1
        ? `Day-Wise Route: ${stops.map((s) => s.name.replace(/\s*\(.*?\)/g, '')).join(' → ')}`
        : `Day-Wise Itinerary${stops[0] ? `: ${stops[0].name}` : ''}`;
  }

  if (!currentItinerary.length) {
    container.innerHTML = `
      <div class="empty-state">
        <h3>Ready to build your 10-day itinerary</h3>
        <p>Select a state circuit or add multiple destinations above, then click <strong>Generate 10-Day Itinerary</strong>.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = `
    <div class="status-banner status-banner--info" style="margin-bottom:18px;">
      Planning Suggestion Only: Generated day-wise itineraries and transfer windows are customizable suggestions, not confirmed transport or hotel reservations.
    </div>
    ${currentItinerary
      .map(
        (dayObj, dIdx) => `
      <div class="itinerary-day" data-day-index="${dIdx}">
        <div class="itinerary-day-head">
          <h3 class="itinerary-day-title">Day ${dayObj.day}: ${escapeHtml(dayObj.title || `Day ${dayObj.day}`)}</h3>
          <div style="display:flex;gap:8px;">
            <button type="button" class="btn btn-outline btn-sm" data-add-activity="${dIdx}">+ Add Activity</button>
          </div>
        </div>
        <ul class="activity-list">
          ${dayObj.activities
            .map(
              (act, aIdx) => `
            <li class="activity-row">
              <input
                type="text"
                class="input"
                value="${escapeHtml(act)}"
                data-edit-act="${dIdx}:${aIdx}"
                aria-label="Day ${dayObj.day} activity ${aIdx + 1}"
              />
              <button
                type="button"
                class="btn btn-ghost btn-sm"
                data-remove-act="${dIdx}:${aIdx}"
                aria-label="Remove activity"
              >Remove</button>
            </li>
          `
            )
            .join('')}
        </ul>
      </div>
    `
      )
      .join('')}
    <div style="display:flex;gap:10px;flex-wrap:wrap;padding-top:16px;">
      <button type="button" class="btn btn-outline btn-sm" id="add-day-btn">+ Add Day</button>
      ${
        currentItinerary.length > 1
          ? '<button type="button" class="btn btn-ghost btn-sm" id="remove-day-btn">Remove Last Day</button>'
          : ''
      }
    </div>
  `;

  container.querySelectorAll('[data-edit-act]').forEach((input) => {
    input.addEventListener('input', () => {
      const [dIdx, aIdx] = input.dataset.editAct.split(':').map(Number);
      if (currentItinerary[dIdx]) currentItinerary[dIdx].activities[aIdx] = input.value;
    });
  });

  container.querySelectorAll('[data-remove-act]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [dIdx, aIdx] = btn.dataset.removeAct.split(':').map(Number);
      if (currentItinerary[dIdx]) {
        currentItinerary[dIdx].activities.splice(aIdx, 1);
        renderItineraryEditor();
      }
    });
  });

  container.querySelectorAll('[data-add-activity]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const dIdx = Number(btn.dataset.addActivity);
      if (currentItinerary[dIdx]) {
        currentItinerary[dIdx].activities.push('Custom group activity — click to edit');
        renderItineraryEditor();
      }
    });
  });

  document.getElementById('add-day-btn')?.addEventListener('click', () => {
    const nextDay = currentItinerary.length + 1;
    currentItinerary.push({
      day: nextDay,
      title: `Flexible Group Exploration Day ${nextDay}`,
      activities: ['Morning leisure activity', 'Local sightseeing or cafe stop'],
    });
    const daysInput = document.getElementById('plan-days');
    if (daysInput) daysInput.value = String(currentItinerary.length);
    renderItineraryEditor();
  });

  document.getElementById('remove-day-btn')?.addEventListener('click', () => {
    if (currentItinerary.length > 1) {
      currentItinerary.pop();
      const daysInput = document.getElementById('plan-days');
      if (daysInput) daysInput.value = String(currentItinerary.length);
      renderItineraryEditor();
    }
  });
}

function buildDestinationOptionsHtml(india, world) {
  return `
    <optgroup label="India (${india.length})">
      ${india
        .map(
          (d) =>
            `<option value="${escapeHtml(d._id)}">${escapeHtml(d.name)} — ${escapeHtml(d.state)} (Est. ${formatINR(
              d.estimatedCost
            )})</option>`
        )
        .join('')}
    </optgroup>
    <optgroup label="International (${world.length})">
      ${world
        .map(
          (d) =>
            `<option value="${escapeHtml(d._id)}">${escapeHtml(d.name)}, ${escapeHtml(d.country)} (Est. ${formatINR(
              d.estimatedCost
            )})</option>`
        )
        .join('')}
    </optgroup>
  `;
}

async function initPlannerPage() {
  await initShell('planner');
  await initBudgetCalculator();

  const stateSelect = document.getElementById('plan-state-select');
  const destSelect = document.getElementById('plan-destination');
  const addStopSelect = document.getElementById('add-stop-select');
  const titleInput = document.getElementById('plan-title');
  const groupTypeSelect = document.getElementById('plan-group-type');
  const startDateInput = document.getElementById('plan-start-date');
  const daysInput = document.getElementById('plan-days');
  const travellersInput = document.getElementById('plan-travellers');
  const budgetInput = document.getElementById('plan-budget');
  const notesInput = document.getElementById('plan-notes');
  const saveBtn = document.getElementById('save-trip-btn');
  const exportPdfBtn = document.getElementById('export-trip-pdf-btn');
  const deleteBtn = document.getElementById('delete-trip-btn');
  const editNotice = document.getElementById('edit-mode-notice');

  function buildCurrentTripPayload(stops) {
    const rawState = currentMode === 'state-circuit' ? stateSelect?.value || '' : '';
    const stayPlanPayload = latestStaySummary
      ? {
          tier: latestStaySummary.tier,
          roomSharing: latestStaySummary.roomSharing,
          roomsNeeded: latestStaySummary.roomsNeeded,
          totalNights: latestStaySummary.totalNights,
          estimatedStayCost: latestStaySummary.estimatedStayCost,
          selectedHotels: latestStaySummary.selectedHotels.map((h) => ({
            destinationName: h.destinationName,
            hotelName: h.hotelName,
            tier: h.tier,
            area: h.area,
            nightlyRate: h.nightlyRate,
            nights: h.nights,
          })),
        }
      : undefined;

    const transportPlanPayload = latestTransportEstimate
      ? {
          vehicleType: latestTransportEstimate.vehicleType,
          vehicleLabel: latestTransportEstimate.vehicleLabel,
          seats: latestTransportEstimate.seats,
          pickupHub: latestTransportEstimate.pickupHub,
          estimatedKm: latestTransportEstimate.estimatedKm,
          ratePerKm: latestTransportEstimate.ratePerKm,
          driverAllowance: latestTransportEstimate.driverAllowance,
          tollPermit: latestTransportEstimate.tollPermit,
          estimatedTransportCost: latestTransportEstimate.estimatedTransportCost,
          perPersonTransport: latestTransportEstimate.perPersonTransport,
        }
      : undefined;

    return {
      tripMode: currentMode,
      tripTitle: titleInput?.value.trim() || stops.map((s) => s.name).join(' → '),
      stateRegion: rawState.startsWith('REGION:') ? rawState.slice(7) : rawState,
      groupType: groupTypeSelect?.value || 'Friends Group',
      destinationId: stops[0]._id,
      destinationIds: stops.map((s) => s._id),
      destinationNames: stops.map((s) => s.name),
      startDate: startDateInput.value,
      days: Number(daysInput.value) || 10,
      travellers: Number(travellersInput.value) || 4,
      budget: Number(budgetInput.value) || 0,
      preferences: getSelectedPreferences(),
      itinerary: currentItinerary.map((d, i) => ({
        day: i + 1,
        title: d.title || `Day ${i + 1}`,
        activities: (d.activities || []).map((a) => a.trim()).filter(Boolean),
      })),
      expenses: getExpensesFromInputs(),
      stayPlan: stayPlanPayload,
      transportPlan: transportPlanPayload,
      notes: notesInput?.value.trim() || '',
    };
  }

  async function triggerTripPdfExport(tripId, btnEl) {
    const origLabel = btnEl ? btnEl.textContent : '';
    if (btnEl) {
      btnEl.disabled = true;
      btnEl.textContent = 'Generating PDF...';
    }
    try {
      if (tripId) {
        const refCode = 'TS-' + String(tripId).slice(-6).toUpperCase();
        const file = await downloadPdfBlob(
          `/api/trips/${encodeURIComponent(tripId)}/pdf`,
          `TRiPSPHERE_Trip_${refCode}.pdf`
        );
        showToast(`Exported ${file}`, 'success');
      } else {
        const stops = getSelectedDestinations();
        if (!stops.length) {
          showToast('Please select at least one destination before exporting.', 'error');
          return;
        }
        const draftPayload = buildCurrentTripPayload(stops);
        const file = await downloadPdfBlob(
          '/api/trips/preview-pdf',
          'TRiPSPHERE_Draft_Trip_Plan.pdf',
          { method: 'POST', body: draftPayload }
        );
        showToast(`Exported ${file} (Draft Preview)`, 'success');
      }
    } catch (err) {
      showToast(err.message || 'Could not export trip PDF.', 'error');
    } finally {
      if (btnEl) {
        btnEl.disabled = false;
        btnEl.textContent = origLabel;
      }
    }
  }

  function openTripConfirmedModal(savedTrip, stops, isUpdate) {
    const tripId = savedTrip?._id || editingTripId;
    const refCode = 'TS-' + String(tripId).slice(-6).toUpperCase();
    const routeNames = stops.map((s) => s.name.replace(/\s*\(.*?\)/g, ''));
    const travellers = Math.max(1, Number(savedTrip?.travellers) || 1);
    const budget = Number(savedTrip?.budget) || 0;
    const perPerson = Math.round(budget / travellers);
    const stayInfo = savedTrip?.stayPlan
      ? `${savedTrip.stayPlan.tier} · ${savedTrip.stayPlan.roomsNeeded} room(s) × ${savedTrip.stayPlan.totalNights} nights (${formatINR(savedTrip.stayPlan.estimatedStayCost)})`
      : 'Custom stay budget';
    const vehicleInfo = savedTrip?.transportPlan?.vehicleLabel
      ? `${savedTrip.transportPlan.vehicleLabel} (${formatINR(savedTrip.transportPlan.estimatedTransportCost)})`
      : 'Custom transport budget';

    openInfoModal(
      isUpdate ? `Trip Updated & Confirmed (${refCode})` : `Trip Confirmed! (${refCode})`,
      `
        <div class="status-banner status-banner--ok" style="margin-bottom:16px;">
          Your trip details are confirmed and saved to <strong>My Trips</strong>. You can now export the complete trip summary as a printable PDF.
        </div>
        <div style="background:var(--cream);border:1px solid var(--border);border-radius:var(--radius-sm);padding:16px;margin-bottom:18px;font-size:0.9rem;display:grid;gap:8px;">
          <div><strong>Trip Name:</strong> ${escapeHtml(savedTrip?.tripTitle || routeNames.join(' → '))}</div>
          <div><strong>Route (${routeNames.length} ${routeNames.length === 1 ? 'stop' : 'stops'}):</strong> ${escapeHtml(routeNames.join(' → '))}</div>
          <div><strong>Schedule:</strong> <span class="tabular">${escapeHtml(savedTrip?.startDate || '')}</span> &middot; ${escapeHtml(savedTrip?.days || 10)} Days &middot; ${escapeHtml(travellers)} Travellers (${escapeHtml(savedTrip?.groupType || 'Group')})</div>
          <div><strong>Group Budget:</strong> <strong class="tabular" style="color:var(--navy);">${formatINR(budget)}</strong> (<span class="tabular">${formatINR(perPerson)}</span> / person)</div>
          <div><strong>Accommodation:</strong> ${escapeHtml(stayInfo)}</div>
          <div><strong>Transport:</strong> ${escapeHtml(vehicleInfo)}</div>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:flex-end;">
          <button type="button" class="btn btn-outline btn-sm" id="confirmed-keep-editing-btn">Keep Editing</button>
          <a href="/my-trips.html" class="btn btn-navy btn-sm">View in My Trips</a>
          <button type="button" class="btn btn-primary btn-sm" id="confirmed-export-pdf-btn">Export Confirmed Trip (PDF)</button>
        </div>
      `
    );

    document.getElementById('confirmed-keep-editing-btn')?.addEventListener('click', closeGlobalModal);
    const modalPdfBtn = document.getElementById('confirmed-export-pdf-btn');
    modalPdfBtn?.addEventListener('click', () => triggerTripPdfExport(tripId, modalPdfBtn));
  }

  exportPdfBtn?.addEventListener('click', () => triggerTripPdfExport(editingTripId, exportPdfBtn));

  const defaultDate = new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10);
  if (startDateInput && !startDateInput.value) startDateInput.value = defaultDate;

  try {
    const res = await apiRequest('/api/destinations');
    destinations = res.destinations || [];
    const india = destinations.filter((d) => d.country === 'India').sort((a, b) => a.name.localeCompare(b.name));
    const world = destinations.filter((d) => d.country !== 'India').sort((a, b) => a.name.localeCompare(b.name));

    const optsHtml = buildDestinationOptionsHtml(india, world);
    if (destSelect) destSelect.innerHTML = optsHtml;
    if (addStopSelect) addStopSelect.innerHTML = optsHtml;

    // Populate Full State / Region Circuit dropdown
    const stateCounts = new Map();
    for (const d of india) {
      stateCounts.set(d.state, (stateCounts.get(d.state) || 0) + 1);
    }
    const multiStates = [...stateCounts.entries()]
      .filter(([, count]) => count >= 2)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    const singleStates = [...stateCounts.entries()]
      .filter(([, count]) => count === 1)
      .sort((a, b) => a[0].localeCompare(b[0]));

    if (stateSelect) {
      stateSelect.innerHTML = `
        <optgroup label="Multi-Destination Indian State Circuits (10 Days)">
          ${multiStates
            .map(
              ([st, c]) =>
                `<option value="${escapeHtml(st)}">${escapeHtml(st)} (${c} destinations)</option>`
            )
            .join('')}
        </optgroup>
        <optgroup label="Single-Hub Indian States &amp; UTs">
          ${singleStates
            .map(([st]) => `<option value="${escapeHtml(st)}">${escapeHtml(st)} (1 destination)</option>`)
            .join('')}
        </optgroup>
        <optgroup label="International Multi-Country Circuits">
          <option value="REGION:Europe">Europe Top 3 Circuit (Switzerland → Paris → Italy)</option>
          <option value="REGION:Asia">Asia Top 3 Circuit (Bali → Tokyo → Maldives)</option>
        </optgroup>
      `;
    }

    // Populate Vehicle Fleet select
    const vehicleSelect = document.getElementById('transport-vehicle-select');
    if (vehicleSelect) {
      vehicleSelect.innerHTML = VEHICLE_FLEET.map(
        (v) =>
          `<option value="${escapeHtml(v.key)}">${escapeHtml(v.label)} — ₹${v.ratePerKm}/km</option>`
      ).join('');
    }

    const params = new URLSearchParams(window.location.search);
    const paramTripId = params.get('tripId');
    const paramDestId = params.get('destination');
    const paramState = params.get('state');
    const paramMode = params.get('mode');
    const paramTier = params.get('tier');
    const paramHotel = params.get('hotel');

    if (paramTier && ['Budget', 'Mid-Range', 'Luxury'].includes(paramTier)) {
      currentStayTier = paramTier;
      document.querySelectorAll('#stay-tier-tabs .seg-btn').forEach((b) => {
        const active = b.dataset.stayTier === currentStayTier;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
    }

    if (paramTripId) {
      if (!state.user) {
        showToast('Please log in to edit your saved trip.', 'error');
        window.location.href = `/login.html?next=${encodeURIComponent(window.location.pathname + window.location.search)}`;
        return;
      }
      const { trip } = await apiRequest(`/api/trips/${encodeURIComponent(paramTripId)}`);
      editingTripId = trip._id;
      currentMode =
        trip.tripMode || ((trip.destinationIds || []).length > 1 ? 'multi' : 'single');
      if (trip.stateRegion && stateSelect) stateSelect.value = trip.stateRegion;
      selectedRouteIds =
        Array.isArray(trip.destinationIds) && trip.destinationIds.length
          ? [...trip.destinationIds]
          : [trip.destinationId];
      if (destSelect) destSelect.value = trip.destinationId;
      if (titleInput) titleInput.value = trip.tripTitle || trip.destinationName || '';
      if (groupTypeSelect && trip.groupType) groupTypeSelect.value = trip.groupType;
      startDateInput.value = trip.startDate;
      daysInput.value = String(trip.days || 10);
      travellersInput.value = String(trip.travellers || 4);
      budgetInput.value = String(trip.budget || 0);
      if (notesInput) notesInput.value = trip.notes || '';

      // Restore saved Stay & Tempo Traveller selections
      if (trip.stayPlan) {
        currentStayTier = trip.stayPlan.tier || 'Mid-Range';
        currentRoomSharing = trip.stayPlan.roomSharing || 'double';
        const shareSelect = document.getElementById('stay-room-sharing');
        if (shareSelect) shareSelect.value = currentRoomSharing;
        document.querySelectorAll('#stay-tier-tabs .seg-btn').forEach((b) => {
          const active = b.dataset.stayTier === currentStayTier;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-selected', String(active));
        });
        selectedHotelOverrides = {};
        for (const h of trip.stayPlan.selectedHotels || []) {
          const matchDest = destinations.find((d) => d.name === h.destinationName);
          if (matchDest && h.hotelName) selectedHotelOverrides[matchDest._id] = h.hotelName;
        }
      }
      if (trip.transportPlan) {
        currentVehicleType = trip.transportPlan.vehicleType || recommendVehicleType(trip.travellers);
        userOverrodeVehicle = true;
        customCircuitKm = Number(trip.transportPlan.estimatedKm) || 0;
        customPickupHub = trip.transportPlan.pickupHub || '';
      }

      const prefs = new Set(trip.preferences || []);
      document.querySelectorAll('input[name="trip-pref"]').forEach((cb) => {
        cb.checked = prefs.has(cb.value);
      });

      updateModeVisibility();
      renderRouteStops();
      renderStayAndTransportStudio(false);
      currentItinerary = Array.isArray(trip.itinerary) ? trip.itinerary : [];
      renderItineraryEditor();
      if (trip.expenses) setExpensesToInputs(trip.expenses);

      if (saveBtn) saveBtn.textContent = 'Update & Confirm Trip';
      if (exportPdfBtn) exportPdfBtn.textContent = 'Export Confirmed PDF';
      if (deleteBtn) deleteBtn.style.display = 'inline-flex';
      if (editNotice) {
        editNotice.style.display = 'block';
        editNotice.textContent = `Editing confirmed trip: ${trip.tripTitle || trip.destinationName}. Update below or export your trip details as PDF.`;
      }
    } else if (paramDestId && destinations.some((d) => d._id === paramDestId)) {
      currentMode = 'single';
      destSelect.value = paramDestId;
      selectedRouteIds = [paramDestId];
      if (paramHotel) selectedHotelOverrides[paramDestId] = paramHotel;
      updateModeVisibility();
      renderRouteStops();
      syncTitleBudgetAndItinerary(false);
    } else if (paramMode === 'multi') {
      currentMode = 'multi';
      loadStateCircuit('Himachal Pradesh');
      updateModeVisibility();
      syncTitleBudgetAndItinerary(false);
    } else {
      // Default: Full State 10-Day Circuit (Requested state or Himachal Pradesh)
      currentMode = 'state-circuit';
      const targetState =
        paramState && [...stateCounts.keys()].includes(paramState)
          ? paramState
          : 'Himachal Pradesh';
      if (stateSelect) stateSelect.value = targetState;
      loadStateCircuit(targetState);
      updateModeVisibility();
      syncTitleBudgetAndItinerary(false);
    }
  } catch (err) {
    showToast(err.message || 'Unable to load destinations for planner.', 'error');
  }

  // Mode Tabs
  document.querySelectorAll('#planner-mode-tabs .seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextMode = btn.dataset.planMode;
      if (!nextMode || nextMode === currentMode) return;
      currentMode = nextMode;
      if (currentMode === 'state-circuit' && stateSelect) {
        loadStateCircuit(stateSelect.value || 'Himachal Pradesh');
      } else if (currentMode === 'multi' && selectedRouteIds.length < 2) {
        loadStateCircuit('Himachal Pradesh');
      } else if (currentMode === 'single' && destSelect && selectedRouteIds[0]) {
        destSelect.value = selectedRouteIds[0];
      }
      updateModeVisibility();
      renderRouteStops();
      syncTitleBudgetAndItinerary(false);
    });
  });

  // State Circuit selector change
  stateSelect?.addEventListener('change', () => {
    customCircuitKm = 0;
    customPickupHub = '';
    selectedHotelOverrides = {};
    loadStateCircuit(stateSelect.value);
    syncTitleBudgetAndItinerary(false);
    const label = stateSelect.value.replace('REGION:', '');
    showToast(`Loaded full ${label} route (${selectedRouteIds.length} stops) for ${daysInput.value} days.`, 'success');
  });

  // Stay Tier segmented tabs
  document.querySelectorAll('#stay-tier-tabs .seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextTier = btn.dataset.stayTier;
      if (!nextTier || nextTier === currentStayTier) return;
      currentStayTier = nextTier;
      selectedHotelOverrides = {};
      document.querySelectorAll('#stay-tier-tabs .seg-btn').forEach((b) => {
        const active = b.dataset.stayTier === currentStayTier;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
      renderStayAndTransportStudio(true);
    });
  });

  // Room-Sharing selector
  document.getElementById('stay-room-sharing')?.addEventListener('change', (e) => {
    currentRoomSharing = e.target.value || 'double';
    renderStayAndTransportStudio(true);
  });

  // Vehicle / Tempo Traveller controls
  document.getElementById('transport-vehicle-select')?.addEventListener('change', (e) => {
    currentVehicleType = e.target.value;
    userOverrodeVehicle = true;
    renderStayAndTransportStudio(true);
  });

  document.getElementById('transport-auto-match-btn')?.addEventListener('click', () => {
    userOverrodeVehicle = false;
    customCircuitKm = 0;
    renderStayAndTransportStudio(true);
    if (latestTransportEstimate) {
      showToast(`Matched ${latestTransportEstimate.shortLabel} for ${travellersInput.value} travellers.`, 'success');
    }
  });

  document.getElementById('transport-pickup-hub')?.addEventListener('input', (e) => {
    customPickupHub = e.target.value;
    renderStayAndTransportStudio(false);
  });

  document.getElementById('transport-km-input')?.addEventListener('input', (e) => {
    const val = Number(e.target.value);
    customCircuitKm = Number.isFinite(val) && val > 0 ? Math.round(val) : 0;
    renderStayAndTransportStudio(true);
  });

  // Live recalculation when group size or days change
  travellersInput?.addEventListener('input', () => {
    renderStayAndTransportStudio(true);
  });

  daysInput?.addEventListener('change', () => {
    customCircuitKm = 0;
    renderStayAndTransportStudio(true);
  });

  // Add Stop button
  document.getElementById('add-stop-btn')?.addEventListener('click', () => {
    const id = addStopSelect?.value;
    if (!id) return;
    if (selectedRouteIds.includes(id)) {
      showToast('That destination is already in your route.');
      return;
    }
    if (selectedRouteIds.length >= 8) {
      showToast('A route can include up to 8 destinations.', 'error');
      return;
    }
    selectedRouteIds.push(id);
    customCircuitKm = 0;
    if (currentMode === 'state-circuit') {
      currentMode = 'multi';
      updateModeVisibility();
    }
    renderRouteStops();
    syncTitleBudgetAndItinerary(false);
  });

  // Single destination change
  destSelect?.addEventListener('change', () => {
    selectedRouteIds = [destSelect.value];
    customCircuitKm = 0;
    customPickupHub = '';
    syncTitleBudgetAndItinerary(false);
  });

  // Generate Itinerary button
  document.getElementById('generate-itinerary-btn')?.addEventListener('click', () => {
    const stops = getSelectedDestinations();
    if (!stops.length) {
      showToast('Please select at least one destination.', 'error');
      return;
    }
    const days = Math.max(1, Math.min(30, Number(daysInput.value) || 10));
    daysInput.value = String(days);
    const rawState = currentMode === 'state-circuit' ? stateSelect?.value || '' : '';
    currentItinerary = generateRouteItinerary(
      stops,
      days,
      getSelectedPreferences(),
      rawState.startsWith('REGION:') ? '' : rawState,
      groupTypeSelect?.value || 'Friends Group'
    );
    renderItineraryEditor();
    renderStayAndTransportStudio(true);
    showToast(
      `Generated ${days}-day itinerary covering ${stops.length} destination${stops.length > 1 ? 's' : ''}.`,
      'success'
    );
  });

  // Auto-Estimate Budget button
  document.getElementById('auto-estimate-budget-btn')?.addEventListener('click', () => {
    const stops = getSelectedDestinations();
    if (!stops.length) return;
    const days = Number(daysInput.value) || 10;
    const travellers = Number(travellersInput.value) || 4;
    autoFillMultiDestinationExpenses(stops, days, travellers);
    renderStayAndTransportStudio(true);
    const exps = getExpensesFromInputs();
    const total = Object.values(exps).reduce((a, b) => a + b, 0);
    if (budgetInput) budgetInput.value = String(total);
    recalculateBudget();
    showToast(
      `Estimated ${formatINR(total)} total (${formatINR(Math.round(total / travellers))} / person) including selected hotels & vehicle.`
    );
  });

  // Save / Update Trip
  saveBtn?.addEventListener('click', async () => {
    if (!state.user) {
      showToast('Please log in to save your trip itinerary.', 'error');
      setTimeout(() => {
        window.location.href = `/login.html?next=${encodeURIComponent('/planner.html')}`;
      }, 700);
      return;
    }

    const stops = getSelectedDestinations();
    if (!stops.length) {
      showToast('Please select at least one destination.', 'error');
      return;
    }

    const payload = buildCurrentTripPayload(stops);

    saveBtn.disabled = true;
    saveBtn.textContent = editingTripId ? 'Updating...' : 'Confirming...';
    try {
      const wasEditing = Boolean(editingTripId);
      let savedTrip = null;
      if (wasEditing) {
        const res = await apiRequest(`/api/trips/${encodeURIComponent(editingTripId)}`, {
          method: 'PUT',
          body: payload,
        });
        savedTrip = res.trip || { ...payload, _id: editingTripId };
        showToast('Trip updated and confirmed!', 'success');
      } else {
        const res = await apiRequest('/api/trips', {
          method: 'POST',
          body: payload,
        });
        savedTrip = res.trip;
        editingTripId = savedTrip._id;
        showToast('Trip confirmed and saved! Ready to export PDF.', 'success');
      }
      if (exportPdfBtn) exportPdfBtn.textContent = 'Export Confirmed PDF';
      if (deleteBtn) deleteBtn.style.display = 'inline-flex';
      openTripConfirmedModal(savedTrip, stops, wasEditing);
    } catch (err) {
      showToast(err.message || 'Could not confirm trip.', 'error');
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = editingTripId ? 'Update & Confirm Trip' : 'Confirm & Save Trip';
    }
  });

  deleteBtn?.addEventListener('click', async () => {
    if (!editingTripId) return;
    try {
      await apiRequest(`/api/trips/${encodeURIComponent(editingTripId)}`, { method: 'DELETE' });
      showToast('Trip deleted.', 'success');
      window.location.href = '/my-trips.html';
    } catch (err) {
      showToast(err.message || 'Could not delete trip.', 'error');
    }
  });
}

initPlannerPage();
