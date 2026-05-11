import moment from 'moment';
import momentTimeZone from 'moment-timezone';
import logger from '../../config/logger.js';
import messages from '../../config/messages.js';
import { sendToSocketWebhook } from '../../helpers/webhook.js';
import { handleError, handleResponse } from '../../helpers/requestHandler.js';
import {
  createProposalService,
  editProposalService,
  proposalsList,
  propertyHoldings,
  getProposalDetails,
  propertyBalance,
  getPropertyDetails,
  approveProposalService,
  getProposalData,
} from './service.js';
import { createProposalRequest, updateProposalRequest } from './validator.js';
import { S3ExtractMeta } from '../../helpers/s3.js';
import dateFormats from '../../helpers/date.js';

export const getProposalsList = async (req, res) => {
  try {
    logger.info('Inside get all proposal API controller');
    const user = req.user;
    const {
      approvalStatus,
      status,
      startDate,
      endDate,
      page,
      limit,
      search,
      admin,
    } = req.query;
    const propertyIds = [];
    if (user?.userType === 'investor') {
      const propertyHold = await propertyHoldings(user._id);
      propertyHold.forEach((el) => propertyIds.push(el._property));
    }
    const dataObj = {
      userId: user._id,
      userType: user?.userType,
      propertyIds,
      approvalStatus,
      status,
      startDate,
      endDate,
      page,
      limit,
      search,
      admin,
    };
    const proposals = await proposalsList(dataObj);
    if (proposals?.error) {
      return handleError({ res, err: proposals.error });
    }
    if (!proposals) {
      return handleError({
        res,
        err: messages.PROPOSAL_NOT_FOUND,
        statusCode: 400,
      });
    }

    return handleResponse({
      res,
      result: proposals.length,
      data: proposals,
      msg: messages.PROPERTY_LIST,
    });
  } catch (err) {
    logger.error(err);
    return handleError({ res, err: err.message });
  }
};

export const createProposal = async (req, res) => {
  try {
    logger.info('Inside create proposal API controller');
    const validation = await createProposalRequest(req.body);
    if (validation?.error) {
      return handleError({ res, err: validation.message });
    }
    const user = req.user;
    req.body._createdBy = user._id;
    req.body._updatedBy = user._id;
    req.body.votingStartDate = new Date(req.body.votingStartDate);
    req.body.votingEndDate = new Date(req.body.votingEndDate);
    if (user.userType === 'admin') {
      req.body.approvalStatus = 'Approved';
      req.body.admin = true;
      req.body.status = 'Not started';
    } else {
      req.body.approvalStatus = 'Pending';
    }
    const proposal = await createProposalService(req.body);
    if (proposal?.error) {
      return handleError({ res, err: proposal.error });
    }
    return handleResponse({
      res,
      data: proposal,
      msg: messages.PROPOSAL_CREATE_SUCCESS,
    });
  } catch (err) {
    logger.error(err);
    return handleError({ res, err: err.message });
  }
};

export const updateProposal = async (req, res) => {
  try {
    logger.info('Inside edit proposal API controller');
    const validation = await updateProposalRequest(req.body);
    if (validation?.error) {
      return handleError({ res, err: validation.message, statusCode: 422 });
    }
    const proposalId = req.params.id;
    const user = req.user;
    const proposal = await getProposalDetails(
      user._id,
      proposalId,
      user.userType
    );

    if (!proposal?.admin && user.userType === 'admin') {
      return handleError({
        res,
        err: 'Please request property manager to update proposal',
        statusCode: 400,
      });
    }

    if (proposal?.error) {
      return handleError({ res, err: proposal.error });
    }
    if (!proposal) {
      return handleError({
        res,
        err: messages.PROPOSAL_NOT_FOUND,
        statusCode: 400,
      });
    }
    if (proposal.approvalStatus === 'Approved' && !proposal.admin) {
      return handleError({
        res,
        err: messages.PROPOSAL_NOT_AVAILABLE_FOR_UPDATE,
        statusCode: 400,
      });
    }
    const proposalUpdate = await editProposalService(proposal, req.body);
    if (proposalUpdate?.error) {
      return handleError({ res, err: proposalUpdate.error });
    }
    return handleResponse({
      res,
      data: proposalUpdate,
      msg: messages.PROPOSAL_UPDATE_SUCCESS,
    });
  } catch (err) {
    logger.error(err);
    return handleError({ res, err: err.message });
  }
};

export const approveProposal = async (req, res) => {
  try {
    logger.info('Inside approve proposal controller');
    const user = req.user;
    if (user.userType !== 'admin') {
      return handleError({
        res,
        err: messages.UNAUTHORIZED_TOKEN,
        statusCode: 401,
      });
    }
    const { approvalStatus } = req.body;
    const proposalId = req.params.id;

    const proposalData = await getProposalDetails(
      user._id,
      proposalId,
      user.userType
    );
    if (proposalData.status !== 'Pending') {
      return handleError({
        res,
        err: 'Proposal is not available for approval',
        statusCode: 400,
      });
    }
    const proposal = await approveProposalService(proposalId, approvalStatus);
    return handleResponse({
      res,
      data: proposal,
      msg: messages.PROPOSAL_UPDATE_SUCCESS,
    });
  } catch (err) {
    logger.error(err);
    return handleError({ res, err: err.message });
  }
};

export const proposalDetails = async (req, res) => {
  try {
    logger.info('Inside proposal details API controller');
    const user = req.user;
    const proposalId = req.params.id;
    const proposal = await getProposalDetails(
      user._id,
      proposalId,
      user?.userType
    );
    if (proposal?.error) {
      return handleError({ res, err: proposal.error });
    }
    if (!proposal) {
      return handleError({
        res,
        err: messages.PROPOSAL_NOT_FOUND,
        statusCode: 400,
      });
    }

    if (user.userType === 'investor' || user.userType === 'admin') {
      let voted = false;
      let yourVote;
      proposal.votes.forEach((el) => {
        if (el.userId.toString() == user._id.toString()) {
          voted = true;
          yourVote = el.vote;
        }
      });
      proposal.voted = voted;
      proposal.yourVote = yourVote;
    }
    delete proposal.votes;
    const userTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const dateInUserTimezone = moment
      .utc(proposal.votingStartDate)
      .tz(userTimeZone);
    proposal.votingStartDate = dateInUserTimezone.format('YYYY-MM-DDTHH:mm:ss');

    return handleResponse({
      res,
      msg: messages.PROPOSAL_DETAILS,
      data: proposal,
    });
  } catch (err) {
    logger.error(err.message);
    return handleError({ res, err: err.message });
  }
};

export const proposalVote = async (req, res) => {
  try {
    logger.info('Inside proposal vote API controller');
    const user = req.user;
    const proposalId = req.params.id;
    const proposal = await getProposalDetails(
      user._id,
      proposalId,
      user?.userType
    );
    if (proposal?.error) {
      return handleError({ res, err: proposal.error });
    }
    if (!proposal)
      return handleError({
        res,
        err: messages.PROPOSAL_NOT_FOUND,
        statusCode: 400,
      });

    if (proposal.endDate < dateFormats.getCurrentDateTime()) {
      return handleError({ res, err: messages.VOTING_ENDED, statusCode: 400 });
    }
    if (proposal.approvalStatus === 'Rejected') {
      return handleError({
        res,
        err: messages.PROPOSAL_REJECTED,
        statusCode: 400,
      });
    }
    if (proposal.approvalStatus === 'Pending') {
      return handleError({
        res,
        err: messages.PROPOSAL_PENDING,
        statusCode: 400,
      });
    }

    if (proposal.status === 'Not started') {
      return handleError({
        res,
        err: messages.PROPOSAL_NOT_STARTED,
        statusCode: 400,
      });
    }
    let voted = false;
    proposal.votes.forEach((el) => {
      if (el.userId.toString() === user._id.toString()) {
        voted = true;
      }
    });
    if (voted) {
      return handleError({
        res,
        err: messages.VOTED_ALREADY_CASTED,
        statusCode: 400,
      });
    }
    const tokens = await propertyBalance(user._id, proposal.propertyId._id);
    if (tokens?.error) {
      return handleError({ res, err: tokens.error });
    }
    if (!tokens || tokens === 0)
      return handleError({
        res,
        err: messages.NOT_ELIGIBLE_FOR_VOTING,
        statusCode: 400,
      });
    const addVote = await editProposalService(proposal, {
      $push: {
        votes: {
          userId: user._id,
          tokenCount: tokens,
          vote: req.body.label,
          date: dateFormats.getCurrentDateTime(),
        },
      },
    });
    if (addVote?.error) {
      return handleError({ res, err: addVote.error });
    }
    await sendToSocketWebhook('votes', {
      _proposal: proposalId,
      votes: proposal.votes,
    });
    return handleResponse({ res, msg: messages.VOTED });
  } catch (err) {
    logger.error(err.message);
    return handleError({ res, err: err.message });
  }
};

export const uploadFiles = async (req, res) => {
  try {
    logger.info('Inside Upload Files API controller');
    const result = S3ExtractMeta(req.files);
    return handleResponse({
      res,
      data: result,
      msg: messages.FILE_UPLOAD_SUCCESS,
    });
  } catch (err) {
    logger.error(err.message);
    return handleError({ res, err: err.message });
  }
};

export const propertyProposalData = async (req, res) => {
  try {
    logger.info('Inside property proposal data API controller');
    const user = req.user;
    const propertyId = req.params.id;
    const property = await getPropertyDetails(propertyId);
    if (property?.error) {
      return handleError({ res, err: property.error });
    }
    if (!property) {
      return handleError({
        res,
        err: messages.PROPOSAL_NOT_FOUND,
        statusCode: 400,
      });
    }
    const data = await getProposalData(property, req.query, user);
    if (data?.error) {
      return handleError({ res, err: data.error });
    }
    return handleResponse({
      res,
      msg: messages.PROPOSAL_DATA,
      data,
      result: data.data.length,
    });
  } catch (err) {
    logger.error(err.message);
    return handleError({ res, err: err.message });
  }
};
