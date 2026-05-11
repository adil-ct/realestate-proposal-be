import mongoose from 'mongoose';
import db from '../../connections/dbMaster.js';

const Schema = mongoose.Schema;
const ObjectId = Schema.Types.ObjectId;

const fileType = {
  contentType: {
    type: String,
  },
  key: { type: String },
  path: { type: String },
  url: { type: String },
  sizeInMegaByte: Number,
  createdAt: { type: Date, default: () => new Date() },
};

const propertySchema = new Schema(
  {
    /* Start: Fields to be derived from Attom, Comment represents the api response path */
    attom: {
      attomId: { type: Number, required: true, unique: true }, // identifier.attomId
      apn: String, // identifier.apn
      lotsize1: Number, // lot.lotsize1
      lotsize2: Number, // lot.lotsize2
      area: Number, // building.size.universalsize
      lotnum: String, // lot.lotnum
      blockNumber: String, // area.blockNum
      locationType: String, // area.loctype
      country: String, // address.country
      state: String, // address.countrySubd
      city: String, // address.locality
      areaTaxCode: String, // area.taxcodearea
      line1: String, // address.line1
      line2: String, // address.line2
      zipCode: String, // address.postal1
      latitude: String, // location.latitude
      longitude: String, // location.longitude
      propertyClass: String, // summary.propclass
      propertyType: String, // summary.proptype
      yearBuilt: Number, // summary.yearbuilt
      bathTotal: Number, // building.rooms.bathstotal
      bedrooms: Number, // building.rooms.beds
      levels: Number, // building.summary.levels
      avmlastmonthvalue: Number, // avm.AVMChange.avmlastmonthvalue
      avmamountchange: Number, // avm.AVMChange.avmamountchange
      avmpercentchange: Number, // avm.AVMChange.avmpercentchange
    },
    /* End: Fields to be derived from Attom */

    otherInfo: {
      title: String,
      estateId: String,
      _market: { type: ObjectId, ref: 'market' },
      _manager: { type: ObjectId, ref: 'user' },
      _owner: { type: ObjectId, ref: 'user' },
      isOccupied: { type: Boolean, default: false },
      tags: {
        type: [String],
        default: [],
      },
      description: String,
      descriptionHeading: String,
      descriptionSubHeading: String,
      pool: { type: Boolean, default: false },
      fireplace: { type: Boolean, default: false },
      garage: { type: Boolean, default: false },
      quote: String,
      isTrending: { type: Boolean, default: false },
      isHidden: { type: Boolean, default: true },
      interestRate: Number,
      loanTerm: Number,
    },

    financials: {
      assetValue: { type: Number },
      closingCost: { type: Number },
      maintenanceReserve: { type: Number },
      maintenanceReserveBal: { type: Number },
      vacancyReserve: { type: Number },
      vacancyReserveBal: { type: Number },
      mogulBuyerFee: { type: Number },
      mogulSellerFee: { type: Number },
      contingencyVar1: {
        type: { name: String, value: Number, applicable: Boolean },
        default: { name: '', value: 0, applicable: false },
      },
      contingencyVar2: {
        type: { name: String, value: Number, applicable: Boolean },
        default: { name: '', value: 0, applicable: false },
      },
      contingencyVar3: {
        type: { name: String, value: Number, applicable: Boolean },
        default: { name: '', value: 0, applicable: false },
      },
      contingencyVar4: {
        type: { name: String, value: Number, applicable: Boolean },
        default: { name: '', value: 0, applicable: false },
      },
      currentEquity: { type: Number }, //  for update after minting currenteq += new asset value -  old asset value
      currentDebt: { type: Number },
      sellerEquity: { type: Number },
      mogulEquityToBuy: { type: Number },
      mogulEquityToSell: { type: Number },
      platformResaleFee: { type: Number },
      yearlyInvReturn: { type: String },
      projectedInvGain: { type: String },
      defaultRentGrowth: { type: Number },
      defaultAnnualAppreciation: { type: Number },
      defaultTokensPurchased: { type: Number },
      propertyValues: {
        type: [
          {
            updatedAt: { type: Date, required: true },
            value: { type: Number, required: true }, // to be calculated by BE: totalInvestmentValue = sum(assetValue, closingCost, maintenanceReserve, vacancyReserve, mogulBuyerFee, contingencyVar1, contingencyVar2, contingencyVar3, contingencyVar4)
          },
        ],
      },
      leveragedCashflowMargin: { type: Number },
      defaultMonthlyRent: { type: Number },
    },

    documents: {
      main: {
        type: fileType,
      },
      others: {
        type: [fileType],
        default: [],
      },
    },

    images: {
      list: {
        type: [fileType],
        default: [],
      },
      mainImage: Number, // Integer index in array of images, viz. `images.list`.
    },

    video: {
      type: fileType,
    },

    cashflow: {
      monthlyRent: {
        type: [
          {
            updatedAt: { type: Date, required: true },
            value: { type: Number, required: true },
          },
        ],
      },
      rentBal: { type: Number },
      rentalDocuments: {
        type: [
          {
            updatedAt: { type: Date, required: true },
            value: {
              type: fileType,
              required: true,
            },
          },
        ],
      },
      principal: Number,
      interest: Number,
      taxes: Number,
      mortgage: { type: Number }, // to be calculated by BE: mortgage = sum(principal, interest, taxes)
      insurance: Number,
      propertyMgtFee: {
        type: { value: Number, isEnabled: Boolean },
        default: { isEnabled: false },
      },
      LLCAdministrationFee: {
        type: { value: Number, isEnabled: Boolean },
        default: { isEnabled: false },
      },
      HOAFee: {
        type: { value: Number, isEnabled: Boolean },
        default: { isEnabled: false },
      },
      annualRentGrowth: Number,
      maxMaintenanceFee: Number,
      maxVacancyFee: Number,
      _monthlyRent: { type: ObjectId, ref: 'monthlyRent' },
      _rentalPeriod: { type: ObjectId, ref: 'rentalPeriod' },
    },

    buyProcess: {
      type: [
        {
          name: String,
          description: String,
          date: Date,
          status: { type: String, enum: ['Completed', 'Pending'] },
        },
      ],
    },

    crowdSale: {
      numberOfTokens: { type: Number }, // Integer
      tokensForSale: Number,
      tokensSold: Number,
      startDate: Date,
      stopDate: Date,
      isMogulEquityBought: { type: Boolean, default: false },
    },

    circle: {
      walletId: String,
    },

    status: {
      type: String,
      enum: ['Draft', 'Minted', 'OnSale'],
      default: 'Draft',
    },

    _createdBy: { type: ObjectId, ref: 'admin', select: false },
    _updatedBy: { type: ObjectId, ref: 'admin', select: false },
  },
  {
    versionKey: false,
    timestamps: true,
    collection: 'property',
  }
);

export default db.model('property', propertySchema);
