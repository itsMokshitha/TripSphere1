// TRiPSPHERE — Curated Best Hotels, Group Room-Sharing Calculator & Tempo Traveller Estimator
// All tariffs and hotel rates are realistic planning estimates in Indian Rupees (INR).

export const STAY_TIERS = ['Budget', 'Mid-Range', 'Luxury'];

export const ROOM_SHARING_MODES = {
  double: {
    key: 'double',
    label: 'Double Sharing (2 per room)',
    capacity: 2,
    rateMultiplier: 1.0,
    unitLabel: 'Room',
  },
  triple: {
    key: 'triple',
    label: 'Triple Sharing (3 per room)',
    capacity: 3,
    rateMultiplier: 1.18,
    unitLabel: 'Triple Room',
  },
  villa: {
    key: 'villa',
    label: 'Group Villa / Homestay (5 per unit)',
    capacity: 5,
    rateMultiplier: 1.85,
    unitLabel: 'Villa / Cottage',
  },
};

export const VEHICLE_FLEET = [
  {
    key: 'sedan',
    label: 'AC Sedan (Dzire / Etios — 4 Seater)',
    shortLabel: 'AC Sedan (4-Seater)',
    seats: 4,
    ratePerKm: 14,
    minKmPerDay: 220,
    driverPerDay: 400,
    bestFor: 'Ideal for 2–4 travellers & couples',
    features: ['AC Cabin', 'Carrier Rack', '2–3 Suitcases'],
  },
  {
    key: 'suv',
    label: 'Innova Crysta / Ertiga SUV (6–7 Seater)',
    shortLabel: 'Innova Crysta SUV (7-Seater)',
    seats: 7,
    ratePerKm: 20,
    minKmPerDay: 250,
    driverPerDay: 500,
    bestFor: 'Best for 5–7 friends or family hill drives',
    features: ['Captain Seats', 'Dual AC', 'Mountain Torque'],
  },
  {
    key: 'tempo12',
    label: '12-Seater AC Tempo Traveller (Standard Pushback)',
    shortLabel: '12-Seater Tempo Traveller',
    seats: 12,
    ratePerKm: 26,
    minKmPerDay: 250,
    driverPerDay: 650,
    bestFor: 'Most popular for 8–12 friends & family state circuits',
    features: ['Pushback Seats', 'Music System', 'Roof Luggage Carrier'],
  },
  {
    key: 'tempo12lux',
    label: '12-Seater Maharaja / Urbania Luxury Tempo Traveller',
    shortLabel: '12-Seater Maharaja Tempo',
    seats: 12,
    ratePerKm: 32,
    minKmPerDay: 250,
    driverPerDay: 750,
    bestFor: 'Extra legroom & sofa-bed comfort for 10-day group tours',
    features: ['1x1 Maharaja Recliners', 'USB Charging', 'Ambient Cabin'],
  },
  {
    key: 'tempo17',
    label: '17-Seater AC Tempo Traveller (Group Edition)',
    shortLabel: '17-Seater Tempo Traveller',
    seats: 17,
    ratePerKm: 33,
    minKmPerDay: 250,
    driverPerDay: 800,
    bestFor: 'Great for 13–17 college groups & joint families',
    features: ['Wide Aisle', 'Dual Roof AC', 'Large Boot + Carrier'],
  },
  {
    key: 'tempo20',
    label: '20–26 Seater AC Tempo Traveller / Mini Coach',
    shortLabel: '20-Seater Mini Coach',
    seats: 24,
    ratePerKm: 39,
    minKmPerDay: 260,
    driverPerDay: 950,
    bestFor: 'Built for 18–24 travellers & team tours',
    features: ['2x1 Pushback Seating', 'PA Mic & Audio', 'Dedicated Luggage Bay'],
  },
];

export const HILL_STATES = new Set([
  'Himachal Pradesh',
  'Jammu and Kashmir',
  'Uttarakhand',
  'Ladakh',
  'Meghalaya',
  'West Bengal',
]);

export const DEFAULT_PICKUP_HUBS = {
  'Himachal Pradesh': 'Chandigarh Airport / Delhi ISBT',
  'Jammu and Kashmir': 'Srinagar Airport / Jammu Tawi',
  Kerala: 'Kochi Airport / Ernakulam Junction',
  Rajasthan: 'Jaipur Junction / Jaipur Airport',
  Karnataka: 'Bengaluru Airport / Majestic Hub',
  'Andhra Pradesh': 'Visakhapatnam Railway Station / Airport',
  'Tamil Nadu': 'Chennai / Coimbatore Hub',
  Goa: 'Mopa / Dabolim Airport & Madgaon',
  Uttarakhand: 'Dehradun / Haridwar / Delhi NCR',
  'West Bengal': 'Bagdogra Airport / NJP / Kolkata',
  Meghalaya: 'Guwahati Airport / Kamakhya Station',
  'Uttar Pradesh': 'Delhi NCR / Lucknow Airport',
  Telangana: 'Hyderabad RGIA / Secunderabad',
  Gujarat: 'Ahmedabad Airport / Vadodara',
  Punjab: 'Chandigarh / Amritsar Junction',
  Ladakh: 'Leh Kushok Bakula Airport',
  'Andaman and Nicobar Islands': 'Port Blair Veer Savarkar Airport',
};

// Curated authentic hotel & stay recommendations for popular destinations
const CURATED_HOTELS = {
  Shimla: [
    { tier: 'Budget', name: 'Zostel / Cedar Ridge Lodge', area: 'Near Mall Road & Lakkar Bazaar', nightlyRate: 2100, rating: '4.5', amenities: 'Mountain terrace · Group dorms & rooms · Free Wi-Fi' },
    { tier: 'Mid-Range', name: 'Clarkes Heritage Ridge Hotel', area: 'The Mall Promenade', nightlyRate: 4800, rating: '4.7', amenities: 'Colonial suites · Breakfast buffet · Tempo parking nearby' },
    { tier: 'Luxury', name: 'Wildflower Hall Mountain Resort', area: 'Chharabra Cedar Forest', nightlyRate: 14500, rating: '4.9', amenities: 'Heated infinity pool · Pine spa · Valley dining' },
  ],
  Manali: [
    { tier: 'Budget', name: 'Old Manali Riverside Cedar Stay', area: 'Old Manali Bridge', nightlyRate: 2200, rating: '4.6', amenities: 'Bonfire lawn · Acoustic cafe · Group parking' },
    { tier: 'Mid-Range', name: 'Snow Valley Pine Resort', area: 'Log Huts Area, Manali', nightlyRate: 4900, rating: '4.7', amenities: 'Snow-peak balconies · Breakfast & dinner · Heated rooms' },
    { tier: 'Luxury', name: 'The Himalayan Castle Resort', area: 'Hadimba Road', nightlyRate: 12800, rating: '4.9', amenities: 'Gothic stone cottages · Orchard views · Heated pool' },
  ],
  'Kasol & Parvati Valley': [
    { tier: 'Budget', name: 'Parvati Riverfront Camps & Hostel', area: 'Chalal Bridge Trail', nightlyRate: 1800, rating: '4.5', amenities: 'Riverside bonfire · Cafe lounge · Trek desk' },
    { tier: 'Mid-Range', name: 'The Himalayan Village Timber Cottages', area: 'Kailash Nagar, Kasol', nightlyRate: 5200, rating: '4.8', amenities: 'Kath-Kuni wooden villas · Sauna · Group dining' },
    { tier: 'Luxury', name: 'Parvati Woods Boutique Resort', area: 'Katagla Pine Valley', nightlyRate: 9600, rating: '4.8', amenities: 'Private deck chalets · River views · Curated Himachali meals' },
  ],
  'Bir Billing': [
    { tier: 'Budget', name: 'Landing Site Backpacker Homestay', area: 'Bir Tibetan Colony', nightlyRate: 1700, rating: '4.6', amenities: 'Sunset lawn · Cafe workspace · Paragliding pickup' },
    { tier: 'Mid-Range', name: 'Colonel’s Dhauladhar Retreat', area: 'Bir Tea Gardens', nightlyRate: 4200, rating: '4.7', amenities: 'Garden cottages · Free parking · Breakfast included' },
    { tier: 'Luxury', name: 'Araiya Kangra Boutique Villa', area: 'Upper Bir Ridge', nightlyRate: 9800, rating: '4.8', amenities: 'Panoramic ridge suites · Bonfire deck · Spa' },
  ],
  Dharamshala: [
    { tier: 'Budget', name: 'McLeod Ganj Pine View Guest House', area: 'Bhagsu / Upper McLeod', nightlyRate: 1900, rating: '4.5', amenities: 'Valley terrace · Triund guide desk · Wi-Fi' },
    { tier: 'Mid-Range', name: 'Fortune Park Moksha Hills', area: 'Strawberry Hills, McLeod Ganj', nightlyRate: 5100, rating: '4.7', amenities: 'Dhauladhar views · Group parking · Multi-cuisine dining' },
    { tier: 'Luxury', name: 'Hyatt Regency Dharamshala Resort', area: 'Dharamkot Cedar Forest', nightlyRate: 13200, rating: '4.9', amenities: 'Heated indoor pool · Forest wellness · Luxury suites' },
  ],
  'Dalhousie & Khajjiar': [
    { tier: 'Budget', name: 'Panchpula Pine Cottage Stay', area: 'Subhash Chowk, Dalhousie', nightlyRate: 2000, rating: '4.5', amenities: 'Valley balcony · Home-style food · Tempo parking' },
    { tier: 'Mid-Range', name: 'Grand View Heritage Hotel', area: 'The Mall, Dalhousie', nightlyRate: 4700, rating: '4.7', amenities: 'Pir Panjal panorama · Lawn bonfire · Breakfast' },
    { tier: 'Luxury', name: 'Brij Villa Heritage Estate', area: 'Upper Bakrota Hills', nightlyRate: 11200, rating: '4.9', amenities: '1939 colonial manor · Private lawns · Chef tasting' },
  ],
  'Spiti Valley': [
    { tier: 'Budget', name: 'Kaza Traditional Mud-Brick Homestay', area: 'Old Kaza Market', nightlyRate: 1800, rating: '4.6', amenities: 'Warm bukhari lounge · Local Thukpa meals · Oxygen kit' },
    { tier: 'Mid-Range', name: 'Spiti Sarai Mountain Lodge', area: 'Rangrik, Kaza', nightlyRate: 4400, rating: '4.7', amenities: 'Solar-heated rooms · Stargazing deck · SUV/Tempo parking' },
    { tier: 'Luxury', name: 'Chandratal & Kaza Glamping Retreat', area: 'Kaza Valley Rim', nightlyRate: 8800, rating: '4.8', amenities: 'Insulated luxury tents · Bonfire · Guided monastery drives' },
  ],
  'Srinagar (Kashmir)': [
    { tier: 'Budget', name: 'Classic Cedar Dal Lake Houseboat', area: 'Dal Lake Gate 7', nightlyRate: 2800, rating: '4.6', amenities: 'Shikara transfer · Carved walnut interiors · Kahwa welcome' },
    { tier: 'Mid-Range', name: 'Nigeen Heritage Lakefront Houseboat', area: 'Quiet Nigeen Lake', nightlyRate: 5800, rating: '4.8', amenities: 'Lakeside sundeck · Wazwan dinner · Family rooms' },
    { tier: 'Luxury', name: 'The Lalit Grand Palace Srinagar', area: 'Gupkar Road', nightlyRate: 15500, rating: '4.9', amenities: 'Royal Chinar gardens · Dal Lake views · Heated pool' },
  ],
  Gulmarg: [
    { tier: 'Budget', name: 'Pine Meadow Ski Lodge', area: 'Near Gondola Base', nightlyRate: 2900, rating: '4.5', amenities: 'Heated blankets · Ski gear rental · Walking distance to lift' },
    { tier: 'Mid-Range', name: 'Highlands Park Heritage Resort', area: 'Gulmarg Ridge', nightlyRate: 6400, rating: '4.7', amenities: 'Snow meadow views · Fireplace lounge · Breakfast' },
    { tier: 'Luxury', name: 'The Khyber Himalayan Resort & Spa', area: 'Apharwat Slope', nightlyRate: 18500, rating: '4.9', amenities: 'Heated glass pool · Snow vistas · Luxury spa' },
  ],
  Pahalgam: [
    { tier: 'Budget', name: 'Lidder Stream Pine Guest House', area: 'Chandanwari Road', nightlyRate: 2400, rating: '4.5', amenities: 'Riverfront lawn · Bonfire · Tempo parking' },
    { tier: 'Mid-Range', name: 'Pine N Peak Lidder Retreat', area: 'Aru Valley Approach', nightlyRate: 6200, rating: '4.8', amenities: 'Valley balconies · Kashmiri dining · Family suites' },
    { tier: 'Luxury', name: 'Welcomhotel Pine & River Resort', area: 'Rajwas Plateau', nightlyRate: 13800, rating: '4.9', amenities: 'Panoramic pine terraces · Spa · Guided valley excursions' },
  ],
  Munnar: [
    { tier: 'Budget', name: 'Chithirapuram Tea Valley Homestay', area: 'Anachal / Chithirapuram', nightlyRate: 2000, rating: '4.6', amenities: 'Tea-garden walks · Kerala breakfast · Group parking' },
    { tier: 'Mid-Range', name: 'Tea County Mist Resort', area: 'Munnar Hilltop', nightlyRate: 4800, rating: '4.7', amenities: 'Cloud-view rooms · Campfire · Spice shop' },
    { tier: 'Luxury', name: 'Fragrant Nature Tea Estate Resort', area: 'Pothamedu Viewpoint', nightlyRate: 12200, rating: '4.9', amenities: 'Fireplace suites · Valley deck · Ayurveda spa' },
  ],
  Alleppey: [
    { tier: 'Budget', name: 'Canal View Backwater Homestay', area: 'Punnamada Jetty', nightlyRate: 2200, rating: '4.5', amenities: 'Canoe ride access · Home-cooked fish curry · Wi-Fi' },
    { tier: 'Mid-Range', name: 'Deluxe 3-Bedroom Timber Houseboat', area: 'Vembanad Lake Cruise', nightlyRate: 7200, rating: '4.8', amenities: 'All meals included · AC bedrooms · Sunset deck' },
    { tier: 'Luxury', name: 'Marari & Backwater Pool Villa', area: 'Mararikulam / Punnamada', nightlyRate: 14500, rating: '4.9', amenities: 'Private plunge pool · Lagoon jetty · Ayurvedic wellness' },
  ],
  Jaipur: [
    { tier: 'Budget', name: 'Bani Park Courtyard Hostel & Stay', area: 'Bani Park', nightlyRate: 1900, rating: '4.6', amenities: 'Rooftop café · Group rooms · Tempo parking' },
    { tier: 'Mid-Range', name: 'Samode Haveli Heritage Suites', area: 'Gangapole Old City', nightlyRate: 5600, rating: '4.8', amenities: 'Painted courtyards · Pool · Folk evening' },
    { tier: 'Luxury', name: 'Rambagh Royal Palace Retreat', area: 'Bhawani Singh Road', nightlyRate: 16800, rating: '4.9', amenities: 'Peacock gardens · Heritage butler · Royal dining' },
  ],
  Udaipur: [
    { tier: 'Budget', name: 'Lal Ghat Lakeside Rooftop Stay', area: 'Lake Pichola Promenade', nightlyRate: 2200, rating: '4.6', amenities: 'Palace sunset views · Group rooms · Old City walk' },
    { tier: 'Mid-Range', name: 'Jagat Niwas Heritage Haveli', area: 'Lal Ghat, Lake Pichola', nightlyRate: 5900, rating: '4.8', amenities: 'Jharokha alcoves · Lakefront dining · Cultural evenings' },
    { tier: 'Luxury', name: 'Taj Lake Palace / Oberoi Udaivilas', area: 'Pichola Lakefront', nightlyRate: 19500, rating: '4.9', amenities: 'Private boat jetty · Marble courtyards · Royal spa' },
  ],
  Coorg: [
    { tier: 'Budget', name: 'Madikeri Coffee Estate Homestay', area: 'Abbey Falls Road', nightlyRate: 2300, rating: '4.7', amenities: 'Kodava meals · Coffee trail walk · Group bonfire' },
    { tier: 'Mid-Range', name: 'Club Mahindra Madikeri Estate', area: 'Galibeedu Hills', nightlyRate: 5800, rating: '4.7', amenities: 'Estate cottages · Pool · Tempo Traveller parking' },
    { tier: 'Luxury', name: 'Evolve Back Chikkana Halli Estate', area: 'Siddapur Coffee Plantation', nightlyRate: 16500, rating: '4.9', amenities: 'Private pool villas · Plantation tour · Fine dining' },
  ],
  'Araku Valley': [
    { tier: 'Budget', name: 'Haritha Valley Coffee Cottages', area: 'Padmapuram Road', nightlyRate: 1900, rating: '4.5', amenities: 'Garden huts · Bamboo chicken grill · Group parking' },
    { tier: 'Mid-Range', name: 'Casa Holiday Misty Valley Resort', area: 'Araku Coffee Belt', nightlyRate: 4100, rating: '4.6', amenities: 'Hill-view rooms · Bonfire lawn · Breakfast' },
    { tier: 'Luxury', name: 'Eastern Ghats Estate Boutique Villas', area: 'Ananthagiri–Araku Ridge', nightlyRate: 8400, rating: '4.8', amenities: 'Private decks · Organic coffee tasting · Nature walks' },
  ],
  Rishikesh: [
    { tier: 'Budget', name: 'Tapovan Riverside Yoga & Group Stay', area: 'Tapovan / Lakshman Jhula', nightlyRate: 1900, rating: '4.6', amenities: 'Ganges cafe terrace · Rafting desk · Group dorms & rooms' },
    { tier: 'Mid-Range', name: 'Aloha on the Ganges Resort', area: 'Tapovan Riverbank', nightlyRate: 5500, rating: '4.8', amenities: 'Riverfront infinity pool · Evening yoga · Tempo parking' },
    { tier: 'Luxury', name: 'Taj Rishikesh Himalayan Sanctuary', area: 'Singthali Gorge', nightlyRate: 16200, rating: '4.9', amenities: 'Private Ganges beach · Mountain villas · Wellness spa' },
  ],
  Darjeeling: [
    { tier: 'Budget', name: 'Chowrasta Ridge Heritage Lodge', area: 'Mall Road, Darjeeling', nightlyRate: 2100, rating: '4.5', amenities: 'Kanchenjunga terrace · First-flush tea · Central walk' },
    { tier: 'Mid-Range', name: 'Mayfair Hill Heritage Resort', area: 'The Mall Opposite Raj Bhavan', nightlyRate: 6200, rating: '4.8', amenities: 'Victorian fireplaces · Tea lounge · Spa' },
    { tier: 'Luxury', name: 'Glenburn Tea Estate Bungalow', area: 'Singla Tea Valley', nightlyRate: 14800, rating: '4.9', amenities: 'Colonial planter suites · Guided estate walks · All meals' },
  ],
  'North Goa': [
    { tier: 'Budget', name: 'Anjuna Palm Boutique Stay', area: 'Anjuna / Vagator', nightlyRate: 2400, rating: '4.5', amenities: 'Pool courtyard · Scooter rental · Group suites' },
    { tier: 'Mid-Range', name: 'Candolim Coastal Resort & Pool', area: 'Candolim Beach Road', nightlyRate: 5400, rating: '4.7', amenities: 'Beach walk · Poolside bar · Tempo parking' },
    { tier: 'Luxury', name: 'Taj Fort Aguada Beach Resort', area: 'Sinquerim Headland', nightlyRate: 15800, rating: '4.9', amenities: 'Sea-facing villas · Infinity pool · Heritage ramparts' },
  ],
  Shillong: [
    { tier: 'Budget', name: 'Laitumkhrah Pine Homestay', area: 'Laitumkhrah Cafe District', nightlyRate: 2100, rating: '4.6', amenities: 'Music cafes nearby · Cozy rooms · Free parking' },
    { tier: 'Mid-Range', name: 'Ri Kynjai Lakefront Resort', area: 'Umiam Lake Shore', nightlyRate: 6400, rating: '4.8', amenities: 'Khasi thatched cottages · Lake deck · Local dining' },
    { tier: 'Luxury', name: 'Vivanta Meghalaya Heritage Hotel', area: 'Police Bazar Ridge', nightlyRate: 12500, rating: '4.9', amenities: 'Heated dining deck · Spa · Concierge' },
  ],
  Leh: [
    { tier: 'Budget', name: 'Changspa Apricot Orchard Homestay', area: 'Changspa Road, Leh', nightlyRate: 2200, rating: '4.6', amenities: 'Ladakhi garden · Acclimatization lounge · Oxygen support' },
    { tier: 'Mid-Range', name: 'The Grand Dragon Ladakh', area: 'Old Road, Leh', nightlyRate: 6800, rating: '4.8', amenities: 'Radiant floor heating · Stok Kangri views · Group parking' },
    { tier: 'Luxury', name: 'Stok Palace / Chamba Luxury Camp', area: 'Thiksey–Stok Valley', nightlyRate: 15200, rating: '4.9', amenities: 'Heritage suites · Glacier vistas · Private excursions' },
  ],
};

function roundToHundred(n) {
  return Math.max(1200, Math.round(n / 100) * 100);
}

/**
 * Returns 3 stay tiers (Budget, Mid-Range, Luxury) for any destination in the 104-place catalog.
 */
export function getHotelsForDestination(dest) {
  if (!dest) return [];
  const exact = CURATED_HOTELS[dest.name];
  if (exact) return exact.map((h) => ({ ...h }));

  const isInternational = dest.country && dest.country.toLowerCase() !== 'india';
  const baseCost = Number(dest.estimatedCost) || 15000;
  const cleanName = String(dest.name || 'Destination').replace(/\s*\(.*?\)/g, '');
  const primaryAttraction =
    Array.isArray(dest.attractions) && dest.attractions[0]
      ? dest.attractions[0]
      : `${cleanName} Centre`;

  const budgetRate = isInternational
    ? roundToHundred(Math.max(4200, baseCost * 0.042))
    : roundToHundred(Math.max(1600, baseCost * 0.13));
  const midRate = isInternational
    ? roundToHundred(Math.max(9200, baseCost * 0.088))
    : roundToHundred(Math.max(3800, baseCost * 0.3));
  const luxRate = isInternational
    ? roundToHundred(Math.max(19500, baseCost * 0.17))
    : roundToHundred(Math.max(8800, baseCost * 0.65));

  const styleMap = {
    Beaches: ['Shoreline Guest House', 'Coastal Palms Boutique Resort', 'Oceanfront Pool Sanctuary'],
    Mountains: ['Pine View Lodge & Homestay', 'Himalayan Ridge Resort', 'Alpine Panorama Luxury Retreat'],
    Heritage: ['Old Quarter Heritage Stay', 'Royal Courtyard Boutique Haveli', 'Grand Heritage Palace Hotel'],
    Nature: ['Eco-Valley Homestay', 'Forest Mist Nature Resort', 'Wilderness Private Pool Villas'],
    Spiritual: ['Ghat & Temple Walk Inn', 'Serenity Heritage Residency', 'Riverfront Wellness Sanctuary'],
    Adventure: ['Basecamp Hostel & Cottages', 'Expedition Valley Lodge', 'Luxury Glamping & Mountain Resort'],
    Shopping: ['Central Boulevard Inn', 'Signature City Boutique Hotel', 'Grand Metropolitan Suites'],
    'Food and Culture': ['Heritage Quarter B&B', 'Artisan Courtyard Hotel', 'Iconic Luxury Residency'],
  };

  const titles = styleMap[dest.category] || styleMap.Nature;
  return [
    {
      tier: 'Budget',
      name: `${cleanName} ${titles[0]}`,
      area: `Near ${primaryAttraction}`,
      nightlyRate: budgetRate,
      rating: '4.5',
      amenities: 'Clean group rooms · Local host tips · Parking & Wi-Fi',
    },
    {
      tier: 'Mid-Range',
      name: `${cleanName} ${titles[1]}`,
      area: `${cleanName} Prime Quarter`,
      nightlyRate: midRate,
      rating: '4.7',
      amenities: 'Breakfast buffet · Family & group suites · Tempo/SUV parking',
    },
    {
      tier: 'Luxury',
      name: `${cleanName} ${titles[2]}`,
      area: `Scenic ${cleanName} Viewpoint`,
      nightlyRate: luxRate,
      rating: '4.9',
      amenities: 'Signature suites · Spa & pool · Curated regional dining',
    },
  ];
}

/**
 * Distributes total nights (days - 1, minimum 1) across the selected route stops.
 */
export function allocateNightsAcrossStops(stops, days) {
  if (!Array.isArray(stops) || stops.length === 0) return [];
  const totalNights = Math.max(1, (Number(days) || 10) - 1);
  const effectiveStops = stops.slice(0, Math.min(stops.length, totalNights));
  const base = Math.floor(totalNights / effectiveStops.length);
  let remainder = totalNights % effectiveStops.length;

  let nightCursor = 1;
  return effectiveStops.map((stop) => {
    const nights = base + (remainder > 0 ? 1 : 0);
    if (remainder > 0) remainder -= 1;
    const startNight = nightCursor;
    const endNight = nightCursor + nights - 1;
    nightCursor += nights;
    return {
      stop,
      nights,
      nightRange: nights === 1 ? `Night ${startNight}` : `Nights ${startNight}–${endNight}`,
    };
  });
}

/**
 * Calculates rooms needed, total stay cost, and per-person split for a route & selected stays.
 */
export function calculateStaySummary({
  stops,
  days,
  travellers,
  tier = 'Mid-Range',
  roomSharing = 'double',
  selectedHotelOverrides = {},
}) {
  const sharing = ROOM_SHARING_MODES[roomSharing] || ROOM_SHARING_MODES.double;
  const people = Math.max(1, Number(travellers) || 4);
  const roomsNeeded = Math.max(1, Math.ceil(people / sharing.capacity));
  const nightPlan = allocateNightsAcrossStops(stops, days);
  const totalNights = nightPlan.reduce((s, item) => s + item.nights, 0) || Math.max(1, (Number(days) || 10) - 1);

  const selectedHotels = nightPlan.map(({ stop, nights, nightRange }) => {
    const options = getHotelsForDestination(stop);
    const chosenName = selectedHotelOverrides[stop._id];
    const picked =
      options.find((o) => o.name === chosenName) ||
      options.find((o) => o.tier === tier) ||
      options[1] ||
      options[0];
    const adjustedUnitRate = Math.round(picked.nightlyRate * sharing.rateMultiplier);
    const stopSubtotal = adjustedUnitRate * roomsNeeded * nights;
    return {
      destinationId: stop._id,
      destinationName: stop.name,
      hotelName: picked.name,
      tier: picked.tier,
      area: picked.area,
      rating: picked.rating,
      amenities: picked.amenities,
      nightlyRate: adjustedUnitRate,
      baseNightlyRate: picked.nightlyRate,
      nights,
      nightRange,
      stopSubtotal,
      options,
    };
  });

  const estimatedStayCost = selectedHotels.reduce((s, h) => s + h.stopSubtotal, 0);
  const perPersonStay = Math.round(estimatedStayCost / people);

  return {
    tier,
    roomSharing: sharing.key,
    sharingLabel: sharing.label,
    unitLabel: sharing.unitLabel,
    roomsNeeded,
    totalNights,
    estimatedStayCost,
    perPersonStay,
    selectedHotels,
  };
}

/**
 * Recommends optimal vehicle key for group size.
 */
export function recommendVehicleType(travellers) {
  const n = Math.max(1, Number(travellers) || 4);
  if (n <= 4) return 'sedan';
  if (n <= 7) return 'suv';
  if (n <= 12) return 'tempo12';
  if (n <= 17) return 'tempo17';
  return 'tempo20';
}

export function getDefaultPickupHub(stops, stateRegion = '') {
  const key = stateRegion || (stops?.[0]?.state ?? '');
  if (DEFAULT_PICKUP_HUBS[key]) return DEFAULT_PICKUP_HUBS[key];
  if (stops?.[0]?.country && stops[0].country !== 'India') {
    return `${stops[0].name} International Airport`;
  }
  return 'Nearest Major Airport / Railway Hub';
}

/**
 * Estimates realistic circuit driving kilometers across selected stops and trip days.
 */
export function estimateCircuitKm(stops, days) {
  const numDays = Math.max(1, Number(days) || 10);
  const stopCount = Math.max(1, (stops || []).length);
  const isHill = (stops || []).some((s) => HILL_STATES.has(s.state));
  // Inter-city road legs + local sightseeing loops
  const interCityKm = stopCount > 1 ? (stopCount - 1) * (isHill ? 165 : 220) + (isHill ? 280 : 320) : 180;
  const localKm = numDays * (isHill ? 55 : 70);
  return Math.round((interCityKm + localKm) / 50) * 50;
}

/**
 * Computes transparent Tempo Traveller / group vehicle tariff breakdown in INR.
 */
export function calculateTransportEstimate({
  stops,
  days,
  travellers,
  vehicleType,
  customKm,
  pickupHub,
  stateRegion = '',
}) {
  const people = Math.max(1, Number(travellers) || 4);
  const numDays = Math.max(1, Number(days) || 10);
  const vehicle = VEHICLE_FLEET.find((v) => v.key === vehicleType) || VEHICLE_FLEET[1];
  const isHill = (stops || []).some((s) => HILL_STATES.has(s.state));
  const stopCount = Math.max(1, (stops || []).length);

  const autoKm = estimateCircuitKm(stops, numDays);
  const actualKm = Number(customKm) > 0 ? Math.round(Number(customKm)) : autoKm;
  // Indian outstation Tempo Traveller rentals apply a standard minimum daily km billing floor
  const minBillableKm = Math.round(numDays * vehicle.minKmPerDay * 0.72);
  const billableKm = Math.max(actualKm, minBillableKm);

  const distanceCost = Math.round(billableKm * vehicle.ratePerKm);
  const driverAllowance = Math.round(numDays * vehicle.driverPerDay);
  // Inter-state road permit, green tax (e.g., Himachal/Rohtang/Kashmir), highway tolls & parking
  const tollPermit = Math.round(
    (isHill ? 950 : 650) * numDays + (stopCount > 1 ? (stopCount - 1) * 450 : 300)
  );
  const estimatedTransportCost = distanceCost + driverAllowance + tollPermit;
  const perPersonTransport = Math.round(estimatedTransportCost / people);

  return {
    vehicleType: vehicle.key,
    vehicleLabel: vehicle.label,
    shortLabel: vehicle.shortLabel,
    seats: vehicle.seats,
    bestFor: vehicle.bestFor,
    features: vehicle.features,
    pickupHub: pickupHub || getDefaultPickupHub(stops, stateRegion),
    estimatedKm: actualKm,
    billableKm,
    ratePerKm: vehicle.ratePerKm,
    distanceCost,
    driverAllowance,
    driverPerDay: vehicle.driverPerDay,
    tollPermit,
    isHill,
    estimatedTransportCost,
    perPersonTransport,
    capacityWarning: people > vehicle.seats,
  };
}
