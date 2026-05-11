import mongoose from 'mongoose';
import moment from 'moment';
import logger from '../../config/logger.js';
import db from '../../connections/dbMaster.js';
import proposalModel from './model.js';
import config from '../../config/config.js';
import { S3DeleteFiles } from '../../helpers/s3.js';

const propertyBalanceModel = db.collection('property-balance');
import Property from './propertyModel.js';
import dateFormats from '../../helpers/date.js';
const ObjectId = mongoose.Types.ObjectId;

export const createProposalService = async (data) => {
  try {
    logger.info('Inside create proposal service');
    const proposal = await proposalModel.create(data);
    return proposal;
  } catch (err) {
    logger.error(err.message);
    return { error: err.message };
  }
};

export const editProposalService = async (proposal, data) => {
  try {
    logger.info('Inside edit proposal service');
    let deletedDocs = [];
    if (data?.documents) {
      proposal.documents = proposal.documents.filter((item) => {
        if (data.documents.some((it) => it.key === item.key)) {
          return true;
        } else {
          deletedDocs.push(item);
          return false;
        }
      });
    }
    if (deletedDocs.length > 0) {
      await S3DeleteFiles({
        bucketName: await config.proposalBucket,
        files: deletedDocs,
      });
    }
    if (data?.votingStartDate) {
      data.votingStartDate = new Date(data.votingStartDate);
    }
    if (data?.votingEndDate) {
      data.votingEndDate = new Date(data.votingEndDate);
    }
    const proposalUpdate = await proposalModel.findByIdAndUpdate(
      proposal._id,
      data,
      { new: true }
    );
    return proposalUpdate;
  } catch (err) {
    logger.error(err.message);
    return { error: err.message };
  }
};

export const approveProposalService = async (proposalId, approvalStatus) => {
  try {
    logger.info('Inside approve proposal service');
    let status = 'Pending';
    if (approvalStatus === 'Approved') {
      status = 'Not started';
    }
    if (approvalStatus === 'Rejected') {
      status = 'Rejected';
    }
    const proposalUpdate = await proposalModel.findByIdAndUpdate(
      proposalId,
      { approvalStatus, status },
      { new: true }
    );
    return proposalUpdate;
  } catch (err) {
    logger.error(err.message);
    return { error: err.message };
  }
};

export const proposalsList = async (data) => {
  try {
    logger.info('Inside proposals list service');
    const {
      userId,
      userType,
      propertyIds = [],
      approvalStatus,
      status,
      startDate,
      endDate,
      page,
      limit,
      search,
      admin,
    } = data;
    let list;
    const perPage = limit > 0 ? Number(limit) : 20;
    const startIndex = page > 0 ? Number(page) - 1 : 0;
    let filterObj = {};
    let orArr = { $or: [] };
    if (status) {
      let statusArr = status.split(',');
      statusArr.map((el) => {
        orArr.$or.push({ status: el });
      });
      filterObj = { ...orArr };
    }
    if (approvalStatus) {
      let approvalStatusArray = approvalStatus.split(',');
      approvalStatusArray.map((el) => {
        orArr.$or.push({ approvalStatus: el });
      });
      filterObj = { ...orArr };
    }

    if (startDate && endDate) {
      let begin = dateFormats.dateToUtcStartDate(startDate);
      let end = dateFormats.dateToUtcEndDate(endDate);
      filterObj.votingStartDate = { $gte: new Date(begin) };
      filterObj.votingEndDate = { $lte: new Date(end) };
    }

    if (userType === 'investor') {
      filterObj.approvalStatus = 'Approved';
      filterObj = { propertyId: { $in: propertyIds }, ...filterObj };
    } else if (userType === 'admin') {
      if (admin && admin === 'true') {
        filterObj = { admin: true, ...filterObj };
      } else {
        filterObj = { admin: false, ...filterObj };
      }
    } else {
      filterObj = { _createdBy: userId, ...filterObj };
    }

    list = await proposalModel
      .find(filterObj)
      .populate('propertyId', {
        numberOfTokens: '$crowdSale.numberOfTokens',
        name: '$otherInfo.title',
      })
      .sort({ updatedAt: -1 })
      .lean();

    if (search) {
      let searchEl = search.replace(/[^a-zA-Z0-9. ]/gi, '');
      searchEl = new RegExp(`${search}`, 'i');
      list = list
        .map((el) => {
          if (el.propertyId?.name?.match(searchEl)) return el;
          if (el.title?.match(searchEl)) return el;
        })
        .filter((el) => el);
    }

    let votedFor = 0;
    let votedAgainst = 0;
    let voted = false;
    list.forEach((item) => {
      item.votes.forEach((el) => {
        if (el.vote == item.voteOptions[0].label) votedFor += el.tokenCount;
        else votedAgainst += el.tokenCount;
        if (el.userId.toString() === userId.toString()) voted = true;
      });
      item.votedFor = votedFor;
      item.votedAgainst = votedAgainst;
      item.voted = voted;
      votedFor = 0;
      votedAgainst = 0;
      voted = false;
      delete item.votes;
    });
    const totalCount = list.length;
    list = list.slice(startIndex * perPage, startIndex * perPage + perPage);

    if (list?.error) {
      return { error: list.error };
    }
    return { totalCount, list };
  } catch (err) {
    logger.error(err.message);
    return { error: err.message };
  }
};

export const propertyHoldings = async (userId) => {
  try {
    logger.info('Inside property balance service');
    let holdings = propertyBalanceModel.find({ _user: userId });
    holdings = await holdings.toArray();
    if (holdings?.error) {
      return { error: holdings.error };
    }
    return holdings;
  } catch (err) {
    logger.error(err.message);
    return { error: err.message };
  }
};

export const getProposalDetails = async (
  userId,
  proposalId,
  userType = 'property_manager'
) => {
  try {
    logger.info('Inside get proposal details service');
    let details = await proposalModel
      .findOne({ _id: proposalId })
      .populate('propertyId', {
        numberOfTokens: '$crowdSale.numberOfTokens',
        name: '$otherInfo.title',
        description: '$otherInfo.description',
      })
      .lean();

    if (details?.error) {
      return { error: details.error };
    }
    if (!details) return null;
    let votedFor = 0;
    let votedAgainst = 0;
    details.votes.forEach((el) => {
      if (el.vote == details.voteOptions[0].label) votedFor += el.tokenCount;
      else votedAgainst += el.tokenCount;
    });
    details.votedFor = votedFor;
    details.votedAgainst = votedAgainst;
    details.votingStartDate = moment(details.votingStartDate).format();
    details.votingEndDate = moment(details.votingEndDate).format();
    return details;
  } catch (err) {
    logger.error(err.message);
    return { error: err.message };
  }
};

export const propertyBalance = async (userId, propertyId) => {
  try {
    logger.info('Inside property balance service');
    const tokens = await propertyBalanceModel.findOne({
      _user: userId,
      _property: propertyId,
    });
    if (tokens?.error) {
      return { error: tokens.error };
    }
    if (!tokens) return 0;
    return tokens.tokens;
  } catch (err) {
    logger.error(err.message);
    return { error: err.message };
  }
};

export const getPropertyDetails = async (id) => {
  try {
    logger.info('Inside get property details service');
    const property = await Property.findOne({ _id: ObjectId(id) });
    if (property?.error) return { error: err.message };
    return property;
  } catch (err) {
    logger.error(err.message);
    return { error: err.message };
  }
};

export const getProposalData = async (property, filters, user) => {
  try {
    logger.info('Inside get proposal data service');
    let { page, limit, search } = filters;
    page = page ? Number(page) : 1;
    limit = limit ? Number(limit) : 10;
    const requestQuery = {
      $match: {
        propertyId: property._id,
      },
    };
    if (user.userType === 'investor') {
      requestQuery.$match.status = {
        $in: ['Not started', 'In progress', 'Completed'],
      };
    }
    let data = await proposalModel.aggregate([
      requestQuery,
      {
        $sort: { votingStartDate: -1 },
      },
      {
        $lookup: {
          from: 'property',
          foreignField: '_id',
          localField: 'propertyId',
          as: 'propertyDetails',
        },
      },
      {
        $unwind: {
          path: '$propertyDetails',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $project: {
          title: 1,
          votes: 1,
          voteOptions: 1,
          status: 1,
          result: 1,
          votingEndDate: 1,
          createdAt: 1,
          propertyId: {
            numberOfTokens: '$propertyDetails.crowdSale.numberOfTokens',
            name: '$propertyDetails.otherInfo.title',
            _id: '$propertyDetails._id',
          },
          admin: 1,
        },
      },
    ]);
    const liveProposals = [];
    const successfullProposals = [];
    data.forEach((el) => {
      if (el.status === 'In progress') {
        liveProposals.push(el);
      }
      if (el?.result === 'Executed') {
        successfullProposals.push(el);
      }
      let votedFor = 0;
      let votedAgainst = 0;
      let voted = false;
      el.votes.forEach((votes) => {
        if (votes.vote === el.voteOptions[0].label) {
          votedFor += votes.tokenCount;
        } else {
          votedAgainst += votes.tokenCount;
        }
        if (votes.userId.toString() === user._id.toString()) {
          voted = true;
        }
      });
      el.votedFor = votedFor;
      el.votedAgainst = votedAgainst;
      el.voted = voted;
      voted = false;
      delete el.votes;
    });
    if (search) {
      search = search.replace(/[^a-zA-Z0-9. ]/gi, '');
      search = new RegExp(`${search}`, 'i');
      data = data
        .map((el) => {
          if (el.status.match(search)) return el;
          if (el.title.match(search)) return el;
        })
        .filter((item) => item);
    }
    const totalCount = data.length;
    data = data.slice((page - 1) * limit, (page - 1) * limit + limit);
    const result = {
      proposals: totalCount,
      liveProposals: liveProposals.length,
      successfullProposals: successfullProposals.length,
      lastProposalDate:
        data.length > 0 ? data[data.length - 1]?.votingEndDate : 'N/A',
      propertyName: property.otherInfo.title,
      city: property.attom.city,
      state: property.attom.state,
      country: property.attom.country,
      mainImage: property.images.list[property.images.mainImage],
      data,
      totalCount,
    };
    return result;
  } catch (err) {
    logger.error(err.message);
    return { error: err.message };
  }
};
