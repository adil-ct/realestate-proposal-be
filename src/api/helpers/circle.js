import axios from 'axios';
import logger from '../config/logger.js';
import config from '../config/config.js';

export const createTransfer = async (data) => {
  try {
    logger.info('Inside create transfer circle API request');
    const response = await axios.post(
      `${await config.circleBaseUrl}/transfers`,
      data,
      {
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: 'Bearer' + (await config.circle).apiKey,
        },
      }
    );
    response.data.status = response.status;
    return response.data;
  } catch (err) {
    logger.error(err.message);
    return { error: err?.response?.data?.message ?? err?.message };
  }
};

export const getBalance = async (walletId) => {
  try {
    logger.info('Inside list of bank accounts circle API request');
    const response = await axios.get(
      `${await config.circleBaseUrl}/wallets/${walletId}`,
      {
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: 'Bearer' + (await config.circle).apiKey,
        },
      }
    );
    response.data.status = response.status;
    return response.data.data.balances;
  } catch (err) {
    logger.error(err.message);
    return { error: err?.response?.data?.message ?? err?.message };
  }
};
