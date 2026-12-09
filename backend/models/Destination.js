import mongoose from 'mongoose';

const destinationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    country: { type: String, required: true, trim: true, maxlength: 80 },
    state: { type: String, required: true, trim: true, maxlength: 80 },
    region: { type: String, default: 'India', trim: true },
    description: { type: String, required: true, trim: true, maxlength: 1200 },
    image: { type: String, required: true, trim: true },
    visualTheme: { type: String, default: 'alpine-snow' },
    estimatedCost: { type: Number, required: true, min: 0 },
    duration: { type: String, required: true, trim: true },
    bestSeason: { type: String, required: true, trim: true },
    category: {
      type: String,
      required: true,
      enum: [
        'Beaches',
        'Mountains',
        'Adventure',
        'Heritage',
        'Nature',
        'Spiritual',
        'Shopping',
        'Food and Culture',
      ],
    },
    attractions: [{ type: String, trim: true }],
    featured: { type: Boolean, default: false },
    highlight: { type: Boolean, default: false },
    highlightTag: { type: String, default: '' },
    popularity: { type: Number, default: 80, min: 0, max: 100 },
  },
  { timestamps: true }
);

destinationSchema.index({ name: 'text', state: 'text', country: 'text', description: 'text' });

const Destination =
  mongoose.models.Destination || mongoose.model('Destination', destinationSchema);
export default Destination;
