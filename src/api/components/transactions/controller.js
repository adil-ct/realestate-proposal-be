import logger from '../../config/logger.js';
import messages from '../../config/messages.js';
import { handleError, handleResponse } from '../../helpers/requestHandler.js';
import {
  createTransactionService,
  listTransactions,
  updateTransactionService,
} from './service.js';
import { getPropertyDetails } from '../proposals/service.js';
import dateFormats from '../../helpers/date.js';

export const getTransactionsList = async (req, res) => {
  try {
    logger.info('Inside get all transaction API controller');
    const { propertyId } = req.params;
    const transactions = await listTransactions(propertyId);
    if (transactions?.error) {
      return handleError({ res, err: transactions.error });
    }
    if (!transactions) {
      return handleError({
        res,
        err: messages.TRANSACTION_NOT_FOUND,
        statusCode: 400,
      });
    }

    return handleResponse({
      res,
      result: transactions.length,
      data: transactions,
      msg: messages.TRANSACTION_LIST,
    });
  } catch (err) {
    logger.error(err);
    return handleError({ res, err: err.message });
  }
};

export const createTransaction = async (req, res) => {
  try {
    logger.info('Inside create transaction API controller');
    const user = req.user;
    const property = await getPropertyDetails(req.body.propertyId);
    if (property?.error) {
      return handleError({ res, err: property.error });
    }
    if (!property) {
      return handleError({
        res,
        err: messages.PROPERTY_NOT_FOUND,
        statusCode: 400,
      });
    }
    if (property.otherInfo._manager.toString() !== user._id.toString()) {
      return handleError({
        res,
        err: messages.UNAUTHORIZED_ACCESS,
        statusCode: 400,
      });
    }
    if (
      req.body.type === 'Vacancy Reserve' &&
      property.financials.vacancyReserveBal < parseInt(req.body.amount)
    ) {
      return handleError({
        res,
        err: messages.INSUFFICIENT_RESERVE_BALANCE,
        statusCode: 400,
      });
    }

    if (
      req.body.type === 'Maintenance Reserve' &&
      property.financials.maintenanceReserveBal < parseInt(req.body.amount)
    ) {
      return handleError({
        res,
        err: messages.INSUFFICIENT_RESERVE_BALANCE,
        statusCode: 400,
      });
    }
    const transaction = await createTransactionService(
      req.body,
      property,
      user
    );
    return handleResponse({
      res,
      data: transaction,
      msg: messages.TRANSACTION_CREATE_SUCCESS,
    });
  } catch (err) {
    logger.error(err);
    return handleError({ res, err: err.message });
  }
};

export const updateTransaction = async (req, res) => {
  try {
    logger.info('Inside update transaction API controller');
    const transactionId = req.params.id;
    const transaction = await updateTransactionService(transactionId, req.body);
    return handleResponse({
      res,
      data: transaction,
      msg: messages.TRANSACTION_UPDATE_SUCCESS,
    });
  } catch (err) {
    logger.error(err);
    return handleError({ res, err: err.message });
  }
};
