import db from '../connections/dbMaster.js';
import moment from 'moment';
import logger from '../config/logger.js';
import Proposals from '../components/proposals/model.js';
import Property from '../components/proposals/propertyModel.js';
import {
  propertyBalance,
  editProposalService,
} from '../components/proposals/service.js';
const User = db.collection('user');
const Admin = db.collection('admin');

const processScheduledToOngoing = async (proposalDetails) => {
  try {
    await Proposals.updateOne(
      { _id: proposalDetails._id },
      { status: 'In progress' }
    );
    // If proposal is created by Admin, Add Admin vote 'in favour' directly.
    if (proposalDetails.admin) {
      const superAdmin = await Admin.findOne({ isSuperAdmin: true });
      let voted = false;
      proposalDetails.votes.forEach((el) => {
        if (el.userId.toString() === superAdmin._id.toString()) {
          voted = true;
        }
      });
      if (!voted) {
        const tokens = await propertyBalance(
          superAdmin._id,
          proposalDetails.propertyId
        );
        if (tokens?.error) {
          return handleError({ res, err: tokens.error });
        }
        await editProposalService(proposalDetails, {
          $push: {
            votes: {
              userId: superAdmin._id,
              admin: true,
              tokenCount: tokens,
              vote: proposalDetails.voteOptions[0].label,
              date: new Date(),
            },
          },
        });
      }
    }
    return { hasError: false };
  } catch (err) {
    return { hasError: true, error: err.message, id: proposalDetails._id };
  }
};

const processResult = async (proposalDetails) => {
  try {
    const property = await Property.findOne({
      _id: proposalDetails.propertyId,
    });
    const propertyManager = await User.findOne({
      _id: property.otherInfo._manager,
    });
    let votedFor = 0;
    let votedAgainst = 0;
    let result;
    proposalDetails.votes.forEach((el) => {
      if (el.vote === proposalDetails.voteOptions[0].label) {
        votedFor += el.tokenCount;
      } else {
        votedAgainst += el.tokenCount;
      }
    });
    if (
      votedFor >= votedAgainst ||
      property?.crowdSale?.numberOfTokens - votedAgainst > votedAgainst
    )
      result = 'Executed';
    else result = 'Defeated';

    await Proposals.updateOne(
      { _id: proposalDetails._id },
      { result, status: 'Completed' }
    );

    return { hasError: false };
  } catch (err) {
    return { hasError: true, error: err.message, id: proposalDetails._id };
  }
};

export const checkAndUpdteProposals = async () => {
  try {
    logger.info('Inside check and update proposals cron scheduler');
    const promiseResHandler = (resultArr) => {
      for (const result of resultArr) {
        if (result.status === 'rejected') {
          console.error(
            `Failed to process transaction id: ${result.value.id?.toString()}`
          );
          console.error('Reason:', result.value.error);
        }
      }
    };
    let promise = [];
    for await (const proposalsData of Proposals.find({
      $and: [
        { votingStartDate: { $lte: new Date() } },
        { votingEndDate: { $gte: new Date() } },
        { approvalStatus: 'Approved' },
        { status: 'Not started' },
      ],
    })) {
      promise.push(processScheduledToOngoing(proposalsData));
      if (promise.length >= 20) {
        await Promise.allSettled(promise).then(promiseResHandler);
        promise = [];
      }
    }
    await Promise.allSettled(promise).then(promiseResHandler);
    promise = [];

    for await (const proposalsData of Proposals.find({
      $and: [
        { votingEndDate: { $lte: new Date() } },
        { status: { $eq: 'In progress' } },
      ],
    })) {
      promise.push(processResult(proposalsData));
      if (promise.length >= 20) {
        await Promise.allSettled(promise).then(promiseResHandler);
        promise = [];
      }
    }
    await Promise.allSettled(promise).then(promiseResHandler);
    return { hasError: false };
  } catch (err) {
    return { hasError: true };
  }
};
