import express from 'express';
import cookieParser from 'cookie-parser';
import apiLog from 'morgan';
import cron from 'node-cron';
import indexRouter from './components/indexRoute.js';
import logger from './config/logger.js';
import { checkAndUpdteProposals } from './helpers/cron.js';
import cors from 'cors'
const app = express();

app.use(apiLog('dev'));
app.use(express.json());
app.use(cors())
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());

cron.schedule('*/15 * * * *', async () => {
  await checkAndUpdteProposals();
});

app.use('/api/v2', indexRouter);

// error handler
app.use((err, req, res, next) => {
  logger.info('Inside Error handling');
  res.status(err.status).send({
    error: {
      status: err.status || 500,
      msg: err.message || 'Internal Server Error',
      data: err.stack,
    },
  });
});

export default app;
