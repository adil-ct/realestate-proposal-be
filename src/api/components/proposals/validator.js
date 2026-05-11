import Joi from 'joi';
import logger from '../../config/logger.js';

export const createProposalRequest = async (data) => {
  logger.info('Inside create proposal request validator');
  const fileSchema = Joi.object({
    contentType: Joi.string().required(),
    key: Joi.string().required(),
    url: Joi.string().required(),
    size: Joi.number().required(),
    createdAt: Joi.date(),
  });
  const service = Joi.object().keys({
    label: Joi.string().required(),
  });
  const Schema = Joi.object({
    title: Joi.string().required(),
    propertyId: Joi.string().required(),
    votingStartDate: Joi.date().required(),
    votingEndDate: Joi.date().required(),
    voteOptions: Joi.array().items(service.required()),
    summary: Joi.string().required(),
    description: Joi.string().required(),
    documents: Joi.array().items(fileSchema.optional()),
    type: Joi.string()
      .valid('Maintenance Reserve', 'Vacancy Reserve')
      .optional(),
    amount: Joi.number().optional(),
  });
  const validate = Schema.validate(data);
  let error = false;
  let message = '';

  if (validate.error) {
    message = validate.error.details[0].message;
    message = message.replace(/"/g, '');
    error = true;
  }
  return { error, message };
};

export const updateProposalRequest = async (data) => {
  logger.info('Inside update proposal request validator');
  const fileSchema = Joi.object({
    contentType: Joi.string().required(),
    key: Joi.string().required(),
    url: Joi.string().required(),
    size: Joi.number().optional(),
    _id: Joi.string().optional(),
    createdAt: Joi.date(),
  });
  const service = Joi.object().keys({
    label: Joi.string(),
  });
  const Schema = Joi.object({
    title: Joi.string(),
    propertyId: Joi.string(),
    votingStartDate: Joi.date(),
    votingEndDate: Joi.date(),
    voteOptions: Joi.array().items(service),
    summary: Joi.string(),
    description: Joi.string(),
    documents: Joi.array().items(fileSchema),
  });
  const validate = Schema.validate(data);
  let error = false;
  let message = '';

  if (validate.error) {
    message = validate.error.details[0].message;
    message = message.replace(/"/g, '');
    error = true;
  }
  return { error, message };
};

export const removeDocumentsRequest = async (data) => {
  logger.info('Inside update proposal request validator');
  const fileSchema = Joi.object({
    contentType: Joi.string().required(),
    key: Joi.string().required(),
    url: Joi.string().required(),
    sizeInMegaByte: Joi.number().required(),
    createdAt: Joi.date(),
  });
  const Schema = Joi.object({
    proposalId: Joi.string().required(),
    documents: Joi.array().items(fileSchema),
  });
  const validate = Schema.validate(data);
  let error = false;
  let message = '';

  if (validate.error) {
    message = validate.error.details[0].message;
    message = message.replace(/"/g, '');
    error = true;
  }
  return { error, message };
};
