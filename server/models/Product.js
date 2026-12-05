import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      maxlength: 140,
    },
    slug: {
      type: String,
      required: [true, 'Product slug is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Product description is required'],
      trim: true,
      maxlength: 2000,
    },
    origin: {
      type: String,
      trim: true,
      default: 'Small-Lot Roastery Selection',
    },
    brewStyle: {
      type: String,
      trim: true,
      default: '',
    },
    price: {
      type: Number,
      required: [true, 'Product price is required'],
      min: [0, 'Price must be non-negative'],
    },
    images: {
      type: [String],
      default: ['/images/products/espresso-blend.png'],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'At least one product image is required',
      },
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Category is required'],
      index: true,
    },
    roastLevel: {
      type: String,
      enum: ['Light', 'Medium', 'Dark', 'Equipment'],
      required: [true, 'Roast level is required'],
    },
    tastingNotes: {
      type: [String],
      default: [],
    },
    variants: {
      grindTypes: {
        type: [String],
        default: ['Whole Bean', 'Pour-Over', 'Espresso', 'French Press'],
      },
      bagSizes: {
        type: [String],
        default: ['250g', '500g', '1kg'],
      },
    },
    stock: {
      type: Number,
      required: [true, 'Stock count is required'],
      min: [0, 'Stock cannot be negative'],
      default: 0,
    },
    status: {
      type: String,
      enum: ['active', 'draft'],
      default: 'active',
    },
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    reviewCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

productSchema.index({ name: 'text', description: 'text', origin: 'text', tastingNotes: 'text' });

export const Product = mongoose.model('Product', productSchema);
