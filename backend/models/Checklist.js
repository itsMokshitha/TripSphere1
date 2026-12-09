import mongoose from 'mongoose';

const checklistItemSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    category: {
      type: String,
      required: true,
      enum: [
        'Clothes',
        'Travel documents',
        'Electronics',
        'Medicines',
        'Toiletries',
        'Accessories',
        'Custom items',
      ],
    },
    text: { type: String, required: true, trim: true, maxlength: 200 },
    completed: { type: Boolean, default: false },
  },
  { _id: false }
);

const checklistSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    tripId: { type: mongoose.Schema.Types.ObjectId, ref: 'Trip', required: true, index: true },
    items: [checklistItemSchema],
  },
  { timestamps: true }
);

checklistSchema.index({ userId: 1, tripId: 1 }, { unique: true });

const Checklist = mongoose.models.Checklist || mongoose.model('Checklist', checklistSchema);
export default Checklist;
