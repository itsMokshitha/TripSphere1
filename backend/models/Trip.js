import mongoose from 'mongoose';

const itineraryDaySchema = new mongoose.Schema(
  {
    day: { type: Number, required: true, min: 1 },
    title: { type: String, trim: true, default: '' },
    activities: [{ type: String, trim: true }],
  },
  { _id: false }
);

const expenseBreakdownSchema = new mongoose.Schema(
  {
    accommodation: { type: Number, default: 0, min: 0 },
    food: { type: Number, default: 0, min: 0 },
    transportation: { type: Number, default: 0, min: 0 },
    activities: { type: Number, default: 0, min: 0 },
    shopping: { type: Number, default: 0, min: 0 },
    other: { type: Number, default: 0, min: 0 },
  },
  { _id: false }
);

const selectedHotelSchema = new mongoose.Schema(
  {
    destinationName: { type: String, trim: true, maxlength: 120, default: '' },
    hotelName: { type: String, trim: true, maxlength: 140, default: '' },
    tier: { type: String, enum: ['Budget', 'Mid-Range', 'Luxury'], default: 'Mid-Range' },
    area: { type: String, trim: true, maxlength: 120, default: '' },
    nightlyRate: { type: Number, default: 0, min: 0 },
    nights: { type: Number, default: 1, min: 1 },
  },
  { _id: false }
);

const stayPlanSchema = new mongoose.Schema(
  {
    tier: { type: String, enum: ['Budget', 'Mid-Range', 'Luxury'], default: 'Mid-Range' },
    roomSharing: { type: String, enum: ['double', 'triple', 'villa'], default: 'double' },
    roomsNeeded: { type: Number, default: 2, min: 1 },
    totalNights: { type: Number, default: 9, min: 1 },
    estimatedStayCost: { type: Number, default: 0, min: 0 },
    selectedHotels: [selectedHotelSchema],
  },
  { _id: false }
);

const transportPlanSchema = new mongoose.Schema(
  {
    vehicleType: { type: String, trim: true, maxlength: 60, default: 'suv' },
    vehicleLabel: { type: String, trim: true, maxlength: 120, default: '' },
    seats: { type: Number, default: 7, min: 1 },
    pickupHub: { type: String, trim: true, maxlength: 120, default: '' },
    estimatedKm: { type: Number, default: 0, min: 0 },
    ratePerKm: { type: Number, default: 0, min: 0 },
    driverAllowance: { type: Number, default: 0, min: 0 },
    tollPermit: { type: Number, default: 0, min: 0 },
    estimatedTransportCost: { type: Number, default: 0, min: 0 },
    perPersonTransport: { type: Number, default: 0, min: 0 },
  },
  { _id: false }
);

const tripSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    tripMode: {
      type: String,
      enum: ['single', 'multi', 'state-circuit'],
      default: 'single',
    },
    tripTitle: { type: String, trim: true, maxlength: 160, default: '' },
    stateRegion: { type: String, trim: true, maxlength: 100, default: '' },
    groupType: { type: String, trim: true, maxlength: 60, default: 'Friends Group' },
    destinationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Destination',
      required: true,
    },
    destinationIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Destination',
      },
    ],
    destinationName: { type: String, trim: true, default: '' },
    destinationNames: [{ type: String, trim: true }],
    startDate: { type: String, required: true },
    days: { type: Number, required: true, min: 1, max: 30 },
    travellers: { type: Number, required: true, min: 1, max: 30 },
    budget: { type: Number, required: true, min: 0 },
    preferences: [{ type: String, trim: true }],
    itinerary: [itineraryDaySchema],
    expenses: { type: expenseBreakdownSchema, default: () => ({}) },
    stayPlan: { type: stayPlanSchema, default: undefined },
    transportPlan: { type: transportPlanSchema, default: undefined },
    notes: { type: String, trim: true, maxlength: 2000, default: '' },
  },
  { timestamps: true }
);

const Trip = mongoose.models.Trip || mongoose.model('Trip', tripSchema);
export default Trip;
