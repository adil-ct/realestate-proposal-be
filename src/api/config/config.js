import dotenv from 'dotenv';

/**
 * Need to add following fields to env:
 * PORT, AWS_REGION, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY,
 * AWS_SECRETS_MANAGER_ID
 */
dotenv.config();

import AWS from '@aws-sdk/client-secrets-manager';
import moment from 'moment';
const SecretsManager = new AWS.SecretsManager({ region: 'us-west-1' });

const config = {
  db: {
    str: 'DB_STRING',
  },
  authBaseUrl: 'AUTH_BASE_URL',
  proposalBucket: 'PROPOSAL_BUCKET',
  circleBaseUrl: 'CIRCLE_BASE_URL',
  circle: {
    apiKey: 'CIRCLE_API_KEY',
  },
  socketWebhook: {
    secret: 'SOCKET_WEBHOOK_SECRET',
    url: 'SOCKET_WEBHOOK_URL',
  },
};

let staleAfter = moment.utc();
const cachedConfig = {};
const updateObjProps = (obj, newObj, secretValues) => {
  for (const key in newObj) {
    if (newObj[key]?.constructor?.name === {}.constructor.name) {
      obj[key] = obj[key] ?? {};
      updateObjProps(obj[key], newObj[key], secretValues);
      continue;
    }
    obj[key] = secretValues[newObj[key]];
  }
};

const proxyConfig = new Proxy(config, {
  async get(target, prop, _originalObj) {
    try {
      if (staleAfter.unix() > moment.utc().unix()) return cachedConfig[prop];
      let values = {};
      if (process.env.AWS_SECRETS_MANAGER_ID) {
        const result = await SecretsManager.getSecretValue({
          SecretId: process.env.AWS_SECRETS_MANAGER_ID,
        });
        values = JSON.parse(result.SecretString);
      } else {
        values = {
          DB_STRING: process.env.DB_STRING,
          AUTH_BASE_URL: process.env.AUTH_BASE_URL,
          PROPOSAL_BUCKET: process.env.PROPOSAL_BUCKET,
          CIRCLE_BASE_URL: process.env.CIRCLE_BASE_URL,
          CIRCLE_API_KEY: process.env.CIRCLE_API_KEY,
          SOCKET_WEBHOOK_SECRET: process.env.SOCKET_WEBHOOK_SECRET,
          SOCKET_WEBHOOK_URL: process.env.SOCKET_WEBHOOK_URL
        };
      }
      updateObjProps(cachedConfig, target, values);
      staleAfter = moment.utc().add(60, 'seconds');

      return cachedConfig[prop];
    } catch (err) {
      throw err;
    }
  },
});

export default proxyConfig;
