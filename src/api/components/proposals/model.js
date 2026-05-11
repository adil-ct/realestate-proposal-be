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
  createdAt: { type: Date, default: () => new Date() },
};

const ProposalSchema = new Schema(
  {
    title: { type: String, required: true },
    type: {
      type: String,
      required: false,
      enum: ['Maintenance Reserve', 'Vacancy Reserve'],
    },
    propertyId: { type: ObjectId, ref: 'property', required: true },
    amount: Number,
    votingStartDate: { type: Date, required: true },
    approvalStatus: {
      type: String,
      enum: ['Approved', 'Rejected', 'Pending'],
      default: 'Pending',
    },
    admin: { type: Boolean, default: false },
    votingEndDate: { type: Date, required: true },
    voteOptions: [
      {
        label: String,
      },
    ],
    votes: [
      {
        userId: { type: ObjectId, ref: 'user' },
        tokenCount: Number,
        vote: String,
        date: Date,
        admin: { type: Boolean, default: false },
      },
    ],
    summary: String,
    description: String,
    documents: {
      type: [fileType],
      default: [],
    },
    status: {
      type: String,
      default: 'Pending',
      enum: ['Pending', 'Rejected', 'Not started', 'In progress', 'Completed'],
    },
    result: {
      type: String,
      enum: ['Executed', 'Defeated'],
    },
    fundsTransferred: Boolean,
    transactionId: { type: ObjectId, ref: 'transacation' },
    _createdBy: { type: ObjectId, select: false },
    _updatedBy: { type: ObjectId, select: false },
  },
  {
    versionKey: false,
    timestamps: true,
    collection: 'proposals',
  }
);

export default db.model('proposals', ProposalSchema);
