import { handleError } from '../helpers/requestHandler.js';
import logger from '../config/logger.js';
import messages from '../config/messages.js';

export const isPropertyManager = async (req, res, next) => {
  logger.info('Inside Property Manager middleware');
  try {
    const user = req.user;
    if (user.userType !== 'property_manager')
      return handleError({
        res,
        statusCode: 403,
        err: messages.UNAUTHORIZED_ACCESS,
      });
    return next();
  } catch (error) {
    logger.error(error);
    return handleError({ res, err: error.message });
  }
};
