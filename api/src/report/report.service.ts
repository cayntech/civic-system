import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';

import { User, UserDocument } from '../user/schemas/user.schema';
import { Campaign, CampaignDocument } from '../campaign/schemas/campaign.schema';
import { Recipient, RecipientDocument } from '../recipient/schemas/recipient.schema';
import { SmsMessage, SmsMessageDocument } from '../sms-message/schemas/sms-message.schema';
import { SmsDeliveryLog, SmsDeliveryLogDocument } from '../sms-delivery-log/schemas/sms-delivery-log.schema';
import { FeedbackResponse, FeedbackResponseDocument } from '../feedback-response/schemas/feedback-response.schema';
import { Location, LocationDocument } from '../location/schemas/location.schema';

import {
  UserReportFilterDto,
  UserReportResponseDto,
  CampaignReportFilterDto,
  CampaignReportResponseDto,
  SmsReportFilterDto,
  SmsReportResponseDto,
  FeedbackReportFilterDto,
  FeedbackReportResponseDto,
  RecipientReportFilterDto,
  RecipientReportResponseDto,
} from './dto';

@Injectable()
export class ReportService {
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @InjectModel(Campaign.name) private campaignModel: Model<CampaignDocument>,
    @InjectModel(Recipient.name) private recipientModel: Model<RecipientDocument>,
    @InjectModel(SmsMessage.name) private smsMessageModel: Model<SmsMessageDocument>,
    @InjectModel(SmsDeliveryLog.name) private deliveryLogModel: Model<SmsDeliveryLogDocument>,
    @InjectModel(FeedbackResponse.name) private feedbackModel: Model<FeedbackResponseDocument>,
    @InjectModel(Location.name) private locationModel: Model<LocationDocument>,
  ) { }

  /**
   * Generate user report
   */
  async getUserReport(filterDto: UserReportFilterDto): Promise<UserReportResponseDto> {
    const {
      role = [],
      status = [],
      curriculum = [],
      level = [],
      isVerified,
      startDate,
      endDate,
      page = 1,
      limit = 10
    } = filterDto;

    const query: any = {};

    if (role.length > 0) {
      query.role = { $in: role.map((id) => new Types.ObjectId(id)) };
    }
    if (status.length > 0) {
      query.status = { $in: status };
    }
    if (curriculum.length > 0) {
      query.curriculum = { $in: curriculum.map((id) => new Types.ObjectId(id)) };
    }
    if (level.length > 0) {
      query.level = { $in: level.map((id) => new Types.ObjectId(id)) };
    }
    if (isVerified !== undefined) {
      query.isVerified = isVerified === 'true';
    }
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    const skip = (page - 1) * limit;

    const [users, totalCount] = await Promise.all([
      this.userModel
        .find(query)
        .populate('role', 'name')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean()
        .exec(),
      this.userModel.countDocuments(query).exec(),
    ]);

    const summary = await this.generateUserSummary(query);

    return {
      totalCount,
      page,
      limit,
      totalPages: Math.ceil(totalCount / limit),
      data: users as any,
      summary,
    };
  }

  private async generateUserSummary(query: any) {
    const totalUsers = await this.userModel.countDocuments(query);

    const [statusCounts, roleCounts] = await Promise.all([
      this.userModel.aggregate([
        { $match: query },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      this.userModel.aggregate([
        { $match: query },
        { $group: { _id: '$role', count: { $sum: 1 } } },
        {
          $lookup: {
            from: 'roles',
            localField: '_id',
            foreignField: '_id',
            as: 'roleInfo',
          },
        },
        { $unwind: { path: '$roleInfo', preserveNullAndEmptyArrays: true } },
        {
          $project: {
            roleId: { $toString: '$_id' },
            roleName: { $ifNull: ['$roleInfo.name', 'Unknown Role'] },
            count: 1,
          },
        },
      ]),
    ]);

    const statusMap = statusCounts.reduce((acc, item) => {
      acc[item._id] = item.count;
      return acc;
    }, {});

    const byStatus = statusCounts.map(item => ({
      status: item._id,
      count: item.count,
      percentage: totalUsers > 0 ? (item.count / totalUsers) * 100 : 0,
    }));

    return {
      totalUsers,
      activeUsers: statusMap['active'] || 0,
      inactiveUsers: statusMap['inactive'] || 0,
      suspendedUsers: statusMap['suspended'] || 0,
      verifiedUsers: await this.userModel.countDocuments({ ...query, isVerified: true }),
      unverifiedUsers: await this.userModel.countDocuments({ ...query, isVerified: false }),
      byRole: roleCounts,
      byStatus,
      byCurriculum: [],
      byLevel: [],
    };
  }

  /**
   * Generate campaign report
   */
  async getCampaignReport(filterDto: CampaignReportFilterDto): Promise<CampaignReportResponseDto> {
    const {
      status = [],
      startDate,
      endDate,
      page = 1,
      limit = 10
    } = filterDto;

    const query: any = {};

    if (status.length > 0) {
      query.status = { $in: status };
    }
    if (startDate || endDate) {
      query.startDate = {};
      if (startDate) query.startDate.$gte = new Date(startDate);
      if (endDate) query.startDate.$lte = new Date(endDate);
    }

    const skip = (page - 1) * limit;

    const [campaigns, totalCount] = await Promise.all([
      this.campaignModel
        .find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean()
        .exec(),
      this.campaignModel.countDocuments(query),
    ]);

    const summary = await this.generateCampaignSummary(query);

    return {
      totalCount,
      page,
      limit,
      totalPages: Math.ceil(totalCount / limit),
      data: campaigns,
      summary,
    };
  }

  private async generateCampaignSummary(query: any) {
    const [totalCampaigns, statusCounts] = await Promise.all([
      this.campaignModel.countDocuments(query),
      this.campaignModel.aggregate([
        { $match: query },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
    ]);

    const statusMap = statusCounts.reduce((acc, item) => {
      acc[item._id] = item.count;
      return acc;
    }, {});

    const byStatus = statusCounts.map(item => ({
      status: item._id,
      count: item.count,
      percentage: totalCampaigns > 0 ? (item.count / totalCampaigns) * 100 : 0,
    }));

    return {
      totalCampaigns,
      activeCampaigns: statusMap['active'] || 0,
      completedCampaigns: statusMap['completed'] || 0,
      draftCampaigns: statusMap['inactive'] || 0,
      byStatus,
    };
  }

  /**
   * Generate SMS report
   */
  async getSmsReport(filterDto: SmsReportFilterDto): Promise<SmsReportResponseDto> {
    const {
      campaigns = [],
      status = [],
      startDate,
      endDate,
      page = 1,
      limit = 10
    } = filterDto;

    const query: any = {};

    if (campaigns.length > 0) {
      const messages = await this.smsMessageModel.find({
        campaign: { $in: campaigns.map(id => new Types.ObjectId(id)) }
      }).select('_id');
      query.smsMessage = { $in: messages.map(m => m._id) };
    }

    if (status.length > 0) {
      query.deliveryStatus = { $in: status };
    }

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    const skip = (page - 1) * limit;

    const [logs, totalCount] = await Promise.all([
      this.deliveryLogModel
        .find(query)
        .populate({ path: 'smsMessage', populate: { path: 'campaign', select: 'name' } })
        .populate('recipient', 'phoneNumber firstName lastName')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean()
        .exec(),
      this.deliveryLogModel.countDocuments(query),
    ]);

    const summary = await this.generateSmsSummary(query);

    return {
      totalCount,
      page,
      limit,
      totalPages: Math.ceil(totalCount / limit),
      data: logs,
      summary,
    };
  }

  private async generateSmsSummary(query: any) {
    const [totalMessages, statusCounts, campaignStats] = await Promise.all([
      this.deliveryLogModel.countDocuments(query),
      this.deliveryLogModel.aggregate([
        { $match: query },
        { $group: { _id: '$deliveryStatus', count: { $sum: 1 } } },
      ]),
      this.deliveryLogModel.aggregate([
        { $match: query },
        {
          $lookup: {
            from: 'sms_messages',
            localField: 'smsMessage',
            foreignField: '_id',
            as: 'msg',
          }
        },
        { $unwind: '$msg' },
        {
          $group: {
            _id: '$msg.campaign',
            count: { $sum: 1 },
            delivered: {
              $sum: { $cond: [{ $eq: ['$deliveryStatus', 'delivered'] }, 1, 0] }
            }
          }
        },
        {
          $lookup: {
            from: 'campaigns',
            localField: '_id',
            foreignField: '_id',
            as: 'camp',
          }
        },
        { $unwind: '$camp' },
        {
          $project: {
            campaignId: { $toString: '$_id' },
            campaignName: '$camp.name',
            count: 1,
            deliveryRate: {
              $multiply: [{ $divide: ['$delivered', '$count'] }, 100]
            }
          }
        }
      ])
    ]);

    const statusMap = statusCounts.reduce((acc, item) => {
      acc[item._id] = item.count;
      return acc;
    }, {});

    const delivered = statusMap['delivered'] || 0;

    return {
      totalMessages,
      deliveredCount: delivered,
      failedCount: statusMap['failed'] || 0,
      pendingCount: (statusMap['pending'] || 0) + (statusMap['sent'] || 0),
      deliveryRate: totalMessages > 0 ? (delivered / totalMessages) * 100 : 0,
      byCampaign: campaignStats,
    };
  }

  /**
   * Generate feedback report
   */
  async getFeedbackReport(filterDto: FeedbackReportFilterDto): Promise<FeedbackReportResponseDto> {
    const {
      campaigns = [],
      riskLevels = [],
      startDate,
      endDate,
      page = 1,
      limit = 10
    } = filterDto;

    const query: any = {};

    if (campaigns.length > 0) {
      query.campaign = { $in: campaigns.map(id => new Types.ObjectId(id)) };
    }
    if (riskLevels.length > 0) {
      query.riskLevel = { $in: riskLevels };
    }
    if (startDate || endDate) {
      query.receivedAt = {};
      if (startDate) query.receivedAt.$gte = new Date(startDate);
      if (endDate) query.receivedAt.$lte = new Date(endDate);
    }

    const skip = (page - 1) * limit;

    const [feedbacks, totalCount] = await Promise.all([
      this.feedbackModel
        .find(query)
        .populate('campaign', 'name')
        .populate('recipient', 'phoneNumber firstName lastName')
        .sort({ receivedAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean()
        .exec(),
      this.feedbackModel.countDocuments(query),
    ]);

    const summary = await this.generateFeedbackSummary(query);

    return {
      totalCount,
      page,
      limit,
      totalPages: Math.ceil(totalCount / limit),
      data: feedbacks,
      summary,
    };
  }

  private async generateFeedbackSummary(query: any) {
    const [totalFeedback, riskCounts, campaignStats] = await Promise.all([
      this.feedbackModel.countDocuments(query),
      this.feedbackModel.aggregate([
        { $match: query },
        { $group: { _id: '$riskLevel', count: { $sum: 1 } } },
      ]),
      this.feedbackModel.aggregate([
        { $match: query },
        {
          $group: {
            _id: '$campaign',
            feedbackCount: { $sum: 1 },
            highRiskCount: {
              $sum: { $cond: [{ $eq: ['$riskLevel', 'high'] }, 1, 0] }
            }
          }
        },
        {
          $lookup: {
            from: 'campaigns',
            localField: '_id',
            foreignField: '_id',
            as: 'camp',
          }
        },
        { $unwind: '$camp' },
        {
          $project: {
            campaignId: { $toString: '$_id' },
            campaignName: '$camp.name',
            feedbackCount: 1,
            highRiskCount: 1,
          }
        }
      ])
    ]);

    const riskMap = riskCounts.reduce((acc, item) => {
      acc[item._id] = item.count;
      return acc;
    }, {});

    return {
      totalFeedback,
      highRiskCount: riskMap['high'] || 0,
      mediumRiskCount: riskMap['flagged'] || 0,
      lowRiskCount: riskMap['normal'] || 0,
      byCampaign: campaignStats,
    };
  }

  /**
   * Generate recipient report
   */
  async getRecipientReport(filterDto: RecipientReportFilterDto): Promise<RecipientReportResponseDto> {
    const {
      locations = [],
      genders = [],
      isActive,
      startDate,
      endDate,
      page = 1,
      limit = 10
    } = filterDto;

    const query: any = {};

    if (locations.length > 0) {
      query.location = { $in: locations.map(id => new Types.ObjectId(id)) };
    }
    if (genders.length > 0) {
      query.gender = { $in: genders };
    }
    if (isActive !== undefined) {
      query.isActive = isActive === true;
    }
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    const skip = (page - 1) * limit;

    const [recipients, totalCount] = await Promise.all([
      this.recipientModel
        .find(query)
        .populate('location', 'country region district')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean()
        .exec(),
      this.recipientModel.countDocuments(query),
    ]);

    const summary = await this.generateRecipientSummary(query);

    return {
      totalCount,
      page,
      limit,
      totalPages: Math.ceil(totalCount / limit),
      data: recipients,
      summary,
    };
  }

  private async generateRecipientSummary(query: any) {
    const totalRecipients = await this.recipientModel.countDocuments(query);
    const [activeCount, genderCounts, locationStats] = await Promise.all([
      this.recipientModel.countDocuments({ ...query, isActive: true }),
      this.recipientModel.aggregate([
        { $match: query },
        { $group: { _id: '$gender', count: { $sum: 1 } } },
      ]),
      this.recipientModel.aggregate([
        { $match: { ...query, location: { $exists: true } } },
        { $group: { _id: '$location', count: { $sum: 1 } } },
        {
          $lookup: {
            from: 'locations',
            localField: '_id',
            foreignField: '_id',
            as: 'loc',
          }
        },
        { $unwind: '$loc' },
        {
          $project: {
            locationId: { $toString: '$_id' },
            locationName: { $concat: ['$loc.district', ', ', '$loc.region'] },
            count: 1,
          }
        }
      ])
    ]);

    const byGender = genderCounts.map(item => ({
      gender: item._id || 'unknown',
      count: item.count,
      percentage: totalRecipients > 0 ? (item.count / totalRecipients) * 100 : 0,
    }));

    return {
      totalRecipients,
      activeRecipients: activeCount,
      optedOutCount: totalRecipients - activeCount,
      byLocation: locationStats,
      byGender,
    };
  }
}
