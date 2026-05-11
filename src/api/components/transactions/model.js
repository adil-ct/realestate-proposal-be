import mongoose from 'mongoose';
import db from '../../connections/dbMaster.js';

const Schema = mongoose.Schema;
const ObjectId = Schema.Types.ObjectId;

const fileType = {
  contentType: {
    type: String,
  },
  key: { type: String },
  url: { type: String },
  sizeInMegaByte: Number,
};

const TransactionSchema = new Schema(
  {
    id: String,
    title: { type: String, required: false },
    propertyId: { type: ObjectId, ref: 'property' },
    amount: { type: Number, required: true },
    type: { type: String, enum: ['Maintenance Reserve', 'Vacancy Reserve'] },
    description: String,
    documents: {
      type: [fileType],
      default: [],
    },
    proposalId: { type: ObjectId, ref: 'proposals' },
    _createdBy: { type: ObjectId, ref: 'user', select: false },
    _updatedBy: { type: ObjectId, ref: 'user', select: false },
  },
  {
    versionKey: false,
    timestamps: true,
    collection: 'transaction',
  }
);

export default db.model('transaction', TransactionSchema);
