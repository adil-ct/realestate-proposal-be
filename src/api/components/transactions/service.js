import logger from '../../config/logger.js';
import db from '../../connections/dbMaster.js';
const propertyModel = db.collection('property');
import transactionModel from './model.js';
import mongoose from 'mongoose';
import { createTransfer } from '../../helpers/circle.js';
import { generateuuid } from '../../helpers/helper.js';
const Transfers = db.collection('transfers');
const ObjectId = mongoose.Types.ObjectId;

export const listTransactions = async (propertyId) => {
  try {
    logger.info('Inside list all transactions API');
    let list;

    list = await transactionModel.find({ propertyId: propertyId });

    if (list?.error) {
      return { error: list.error };
    }
    return list;
  } catch (err) {
    logger.error(err);
    return { error: err.message };
  }
};

export const createTransactionService = async (data, property, user) => {
  try {
    logger.info('Inside create transaction API');
    const propertyId = data.propertyId;
    var property = await propertyModel.findOne({ _id: ObjectId(propertyId) });
    if (data.type === 'Vacancy Reserve') {
      property.financials.vacancyReserveBal -= data.amount;
    } else if (data.type === 'Maintenance Reserve') {
      property.financials.maintenanceReserveBal -= data.amount;
    }
    await propertyModel.updateOne(
      { _id: ObjectId(propertyId) },
      { $set: property }
    );
    data._createdBy = user._id;
    data._updatedBy = user._id;
    const transaction = transactionModel.create(data);
    const idempotencyKey = await generateuuid();
    const request = {
      idempotencyKey: idempotencyKey,
      source: {
        type: 'wallet',
        id: property.circle.walletId,
      },
      destination: {
        type: 'wallet',
        id: user.circle.walletId,
      },
      amount: {
        amount: data.amount,
        currency: 'USD',
      },
    };
    await createTransfer(request);
    return transaction;
  } catch (err) {
    logger.error(err);
    return { error: err.message };
  }
};

export const updateTransactionService = async (transactionId, data) => {
  try {
    logger.info('Inside update transaction API');
    const transaction = transactionModel.findOneAndUpdate(
      { _id: transactionId },
      data,
      { new: true }
    );
    return transaction;
  } catch (err) {
    logger.error(err);
    return { error: err.message };
  }
};
