/* eslint-disable prettier/prettier */
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Campaign, CampaignDocument } from '../../campaign/schemas/campaign.schema';
import { SmsMessage, SmsMessageDocument } from '../../sms-message/schemas/sms-message.schema';
import { SmsDeliveryLog, SmsDeliveryLogDocument } from '../../sms-delivery-log/schemas/sms-delivery-log.schema';
import { FeedbackResponse, FeedbackResponseDocument } from '../../feedback-response/schemas/feedback-response.schema';
import { AutoReplyRule, AutoReplyRuleDocument } from '../../auto-reply-rule/schemas/auto-reply-rule.schema';

@Injectable()
export class SmsDashboardService {
    constructor(
        @InjectModel(Campaign.name)
        private campaignModel: Model<CampaignDocument>,
        @InjectModel(SmsMessage.name)
        private smsMessageModel: Model<SmsMessageDocument>,
        @InjectModel(SmsDeliveryLog.name)
        private smsDeliveryLogModel: Model<SmsDeliveryLogDocument>,
        @InjectModel(FeedbackResponse.name)
        private feedbackResponseModel: Model<FeedbackResponseDocument>,
        @InjectModel(AutoReplyRule.name)
        private autoReplyRuleModel: Model<AutoReplyRuleDocument>,
    ) { }

    /**
     * SMS Status Overview - Key metrics for campaigns and messages
     */
    async getSmsStatus(user: any) {
        const [
            totalCampaigns,
            activeCampaigns,
            totalMessages,
            sentMessages,
            pendingMessages,
            totalLogs,
            deliveredLogs,
            failedLogs,
            totalFeedbacks,
            totalAutoReplies,
        ] = await Promise.all([
            this.campaignModel.countDocuments(),
            this.campaignModel.countDocuments({ status: 'active' }),
            this.smsMessageModel.countDocuments(),
            this.smsDeliveryLogModel.countDocuments({ deliveryStatus: { $in: ['sent', 'delivered'] } }),
            this.smsDeliveryLogModel.countDocuments({ deliveryStatus: { $in: ['pending', 'processing'] } }),
            this.smsDeliveryLogModel.countDocuments(),
            this.smsDeliveryLogModel.countDocuments({ deliveryStatus: 'delivered' }),
            this.smsDeliveryLogModel.countDocuments({ deliveryStatus: 'failed' }),
            this.feedbackResponseModel.countDocuments(),
            this.autoReplyRuleModel.countDocuments(),
        ]);

        const deliveryRate = totalLogs > 0 ? (deliveredLogs / totalLogs) * 100 : 0;
        const responseRate = sentMessages > 0 ? (totalFeedbacks / sentMessages) * 100 : 0;

        return {
            campaigns: {
                total: totalCampaigns,
                active: activeCampaigns,
            },
            messages: {
                total: totalMessages,
                sent: sentMessages,
                pending: pendingMessages,
            },
            delivery: {
                total: totalLogs,
                delivered: deliveredLogs,
                failed: failedLogs,
                rate: parseFloat(deliveryRate.toFixed(2)),
            },
            feedback: {
                total: totalFeedbacks,
                rate: parseFloat(responseRate.toFixed(2)),
                autoReplies: totalAutoReplies,
            },
        };
    }

    /**
     * Campaign Trends - Monthly campaign creation trends
     */
    async getCampaignTrends(user: any) {
        return this.getMonthlyTrendFiltered(this.campaignModel, 'createdAt', {}, 12);
    }

    /**
     * Message Trends - Monthly message trends
     */
    async getMessageTrends(user: any) {
        return this.getMonthlyTrendFiltered(this.smsMessageModel, 'createdAt', {}, 12);
    }

    /**
     * Feedback Distribution by Type
     */
    async getFeedbackDistribution(user: any) {
        const distribution = await this.feedbackResponseModel.aggregate([
            {
                $group: {
                    _id: '$responseType',
                    count: { $sum: 1 },
                },
            },
            {
                $sort: { count: -1 },
            },
        ]);

        return {
            labels: distribution.map((d) => d._id || 'Unknown'),
            data: distribution.map((d) => d.count),
        };
    }

    /**
     * Recent Campaigns
     */
    async getRecentCampaigns(user: any) {
        return this.campaignModel
            .find()
            .sort({ createdAt: -1 })
            .limit(5)
            .lean()
            .exec();
    }

    /**
     * Recent Feedback Responses
     */
    async getRecentFeedback(user: any) {
        return this.feedbackResponseModel
            .find()
            .populate('recipient', 'phoneNumber')
            .populate('campaign', 'name')
            .sort({ receivedAt: -1 })
            .limit(10)
            .lean()
            .exec();
    }

    /**
     * Feedback Trends - Monthly feedback trends
     */
    async getFeedbackTrends(user: any) {
        return this.getMonthlyTrendFiltered(this.feedbackResponseModel, 'receivedAt', {}, 12);
    }

    /**
     * Delivery Trends - Monthly delivered vs failed trends
     */
    async getDeliveryTrends(user: any) {
        const now = new Date();
        const startDate = new Date(now);
        startDate.setMonth(now.getMonth() - 11);
        startDate.setDate(1);
        startDate.setHours(0, 0, 0, 0);

        const [deliveredData, failedData] = await Promise.all([
            this.getMonthlyTrendFiltered(this.smsDeliveryLogModel, 'createdAt', { deliveryStatus: 'delivered' }, 12),
            this.getMonthlyTrendFiltered(this.smsDeliveryLogModel, 'createdAt', { deliveryStatus: 'failed' }, 12),
        ]);

        return {
            labels: deliveredData.labels,
            delivered: deliveredData.data,
            failed: failedData.data,
        };
    }

    /**
     * Delivery Status Distribution
     */
    async getDeliveryDistribution(user: any) {
        const distribution = await this.smsDeliveryLogModel.aggregate([
            {
                $group: {
                    _id: '$deliveryStatus',
                    count: { $sum: 1 },
                },
            },
            {
                $sort: { count: -1 },
            },
        ]);

        return {
            labels: distribution.map((d) => d._id || 'Unknown'),
            data: distribution.map((d) => d.count),
        };
    }

    /**
     * Private helper for monthly trends with filters
     */
    private async getMonthlyTrendFiltered(
        model: any,
        dateField: string,
        filter: any = {},
        months: number = 12,
    ) {
        const now = new Date();
        const startDate = new Date(now);
        startDate.setMonth(now.getMonth() - (months - 1));
        startDate.setDate(1);
        startDate.setHours(0, 0, 0, 0);

        const result = await model.aggregate([
            {
                $match: {
                    ...filter,
                    [dateField]: { $gte: startDate },
                },
            },
            {
                $group: {
                    _id: {
                        year: { $year: `$${dateField}` },
                        month: { $month: `$${dateField}` },
                    },
                    count: { $sum: 1 },
                },
            },
            {
                $sort: { '_id.year': 1, '_id.month': 1 },
            },
        ]);

        const labels: string[] = [];
        const data: number[] = [];

        for (let i = months - 1; i >= 0; i--) {
            const date = new Date(now);
            date.setMonth(now.getMonth() - i);

            const monthNames = [
                'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
                'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
            ];
            const label = `${monthNames[date.getMonth()]} ${date.getFullYear()}`;
            labels.push(label);

            const monthData = result.find(
                (r) =>
                    r._id.year === date.getFullYear() &&
                    r._id.month === date.getMonth() + 1,
            );
            data.push(monthData ? monthData.count : 0);
        }

        return { labels, data };
    }
}
