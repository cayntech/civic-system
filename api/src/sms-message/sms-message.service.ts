import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, PaginateModel, Types } from 'mongoose';
import { BaseService } from '../common/services/base.service';
import { SmsMessage, SmsMessageDocument } from './schemas/sms-message.schema';
import { MessageTarget, MessageTargetDocument } from './schemas/message-target.schema';
import { Recipient, RecipientDocument } from '../recipient/schemas/recipient.schema';
import { RecipientService } from '../recipient/recipient.service';
import { LocationService } from '../location/location.service';
import { RecipientGroupService } from '../recipient-group/recipient-group.service';
import { SmsDeliveryLogService } from '../sms-delivery-log/sms-delivery-log.service';
import { FeedbackResponseService } from '../feedback-response/feedback-response.service';
import { AutoReplyRuleService } from '../auto-reply-rule/auto-reply-rule.service';
import { SmsService } from '../sms/sms.service';

@Injectable()
export class SmsMessageService extends BaseService<SmsMessageDocument> {
    constructor(
        @InjectModel(SmsMessage.name)
        private smsMessageModel: Model<SmsMessageDocument> & PaginateModel<SmsMessageDocument>,
        @InjectModel(MessageTarget.name)
        private messageTargetModel: Model<MessageTargetDocument> & PaginateModel<MessageTargetDocument>,
        @InjectModel(Recipient.name)
        private recipientModel: Model<RecipientDocument> & PaginateModel<RecipientDocument>,
        private readonly recipientService: RecipientService,
        private readonly locationService: LocationService,
        private readonly recipientGroupService: RecipientGroupService,
        private readonly smsDeliveryLogService: SmsDeliveryLogService,
        private readonly feedbackResponseService: FeedbackResponseService,
        private readonly autoReplyRuleService: AutoReplyRuleService,
        private readonly smsService: SmsService,
    ) {
        super(smsMessageModel, SmsMessage.name);
    }

    override async create(createDto: any, user: any): Promise<SmsMessageDocument> {
        if (!createDto.scheduledAt) {
            createDto.scheduledAt = new Date(Date.now() + 60000); // 60 seconds from now
        }
        return super.create(createDto, user);
    }

    // Target Management
    async addTarget(createTargetDto: any): Promise<MessageTargetDocument> {
        const { locations, groups, recipients, targetAll } = createTargetDto;

        // Validate message exists
        const message = await this.findOne(createTargetDto.smsMessage);
        if (!message) {
            throw new NotFoundException(`SmsMessage with ID ${createTargetDto.smsMessage} not found`);
        }

        // For this UI flow, we treat the new target as THE target for the message.
        // To prevent duplication, we clear existing targets first.
        await this.messageTargetModel.deleteMany({ smsMessage: createTargetDto.smsMessage });

        // If targeting all, we just return after creating the new Record
        if (targetAll) {
            return this.messageTargetModel.create({
                smsMessage: createTargetDto.smsMessage,
                targetAll: true,
                onlyOptedIn: createTargetDto.onlyOptedIn ?? true,
                onlyActive: createTargetDto.onlyActive ?? true,
            });
        }

        // Original validation for specific targeting
        if (
            (!locations || locations.length === 0) &&
            (!groups || groups.length === 0) &&
            (!recipients || recipients.length === 0)
        ) {
            throw new BadRequestException('At least one targeting criteria (locations, groups, or recipients) must be provided.');
        }

        // Validate existence of all IDs
        if (locations && locations.length > 0) {
            for (const id of locations) {
                const exists = await this.locationService.exists({ _id: id });
                if (!exists) throw new BadRequestException(`Location with ID ${id} not found`);
            }
        }

        if (groups && groups.length > 0) {
            for (const id of groups) {
                const exists = await this.recipientGroupService.exists({ _id: id });
                if (!exists) throw new BadRequestException(`RecipientGroup with ID ${id} not found`);
            }
        }

        if (recipients && recipients.length > 0) {
            for (const id of recipients) {
                const exists = await this.recipientService.exists({ _id: id });
                if (!exists) throw new BadRequestException(`Recipient with ID ${id} not found`);
            }
        }

        return this.messageTargetModel.create(createTargetDto);
    }

    async getTargets(messageId: string): Promise<MessageTargetDocument[]> {
        return this.messageTargetModel
            .find({ smsMessage: messageId })
            .populate('locations')
            .populate('groups')
            .populate('recipients')
            .exec();
    }

    async removeTarget(targetId: string): Promise<MessageTargetDocument> {
        const result = await this.messageTargetModel.findByIdAndDelete(targetId).exec();
        if (!result) {
            throw new NotFoundException(`MessageTarget with ID ${targetId} not found`);
        }
        return result;
    }

    // Recipient Resolution
    /**
     * Builds a MongoDB query for recipients based on message targets.
     * Handles both raw ObjectIds and populated documents.
     */
    private async buildRecipientQuery(targets: any[]): Promise<any> {
        // Check if any target has targetAll = true
        const allTarget = targets.find(t => t.targetAll);
        if (allTarget) {
            // Build query for all recipients with opt-in/active filters
            const query: any = {};
            if (allTarget.onlyOptedIn) {
                query.optInStatus = true;
            }
            if (allTarget.onlyActive) {
                query.isActive = true;
            }
            return query;
        }

        // Original OR query logic for specific targets
        const orQueries = await Promise.all(targets.map(async target => {
            const query: any = {};

            // Helper to extract ID string from target or populated object
            const extractId = (val: any) => (val?._id || val)?.toString();

            // Filter by locations if provided
            if (target.locations && target.locations.length > 0) {
                query.location = { $in: target.locations.map(extractId) };
            }

            // Filter by groups if provided
            let recipientIdsFromGroups: string[] = [];
            if (target.groups && target.groups.length > 0) {
                const groupIds = target.groups.map(extractId);
                recipientIdsFromGroups = await this.recipientGroupService.getRecipientIdsForGroups(groupIds);
            }

            // Filter by specific recipients or those from groups
            const targetRecipientIds = (target.recipients || []).map(extractId);
            const allRecipientIds = [...targetRecipientIds, ...recipientIdsFromGroups];

            if (allRecipientIds.length > 0) {
                query._id = { $in: [...new Set(allRecipientIds)] };
            }

            // Status filters
            if (target.onlyOptedIn) {
                query.optInStatus = true;
            }
            if (target.onlyActive) {
                query.isActive = true;
            }

            // If we have some constraint (location or recipients), return query
            if (!query.location && !query._id) {
                return { _id: new Types.ObjectId() };
            }

            return query;
        }));

        return { $or: orQueries };
    }

    async resolveRecipients(messageId: string): Promise<string[]> {
        const targets = await this.getTargets(messageId);
        if (targets.length === 0) {
            return [];
        }

        const query = await this.buildRecipientQuery(targets);
        return this.recipientModel.find(query).distinct('phoneNumber').exec();
    }

    async resolveRecipientsWithIds(messageId: string): Promise<Array<{ _id: any; phoneNumber: string }>> {
        const targets = await this.getTargets(messageId);
        if (targets.length === 0) {
            return [];
        }

        const query = await this.buildRecipientQuery(targets);
        return this.recipientModel.find(query).select('_id phoneNumber').exec();
    }

    async getRecipientCount(messageId: string): Promise<number> {
        const phoneNumbers = await this.resolveRecipients(messageId);
        return phoneNumbers.length;
    }

    async reschedule(id: string, rescheduleDto: any, user: any): Promise<SmsMessageDocument> {
        const originalMessage = await this.smsMessageModel.findById(id).exec();
        if (!originalMessage) {
            throw new NotFoundException(`SmsMessage with ID ${id} not found`);
        }

        // 1. Create a new message using the service's create method
        // Use raw campaign ID string to avoid validation/type issues
        const campaignId = (originalMessage.campaign as any)._id?.toString() || originalMessage.campaign.toString();

        const newMessage = await this.create({
            campaign: campaignId,
            content: originalMessage.content,
            messageType: originalMessage.messageType,
            scheduledAt: rescheduleDto.scheduledAt,
            isActive: true, // Should be active to be picked up by worker
        }, user);

        // 2. Clone targets intelligenty using lean() and raw data
        const targets = await this.messageTargetModel.find({ smsMessage: id }).lean().exec();

        if (targets.length > 0) {
            const targetsToInsert = targets.map(target => {
                const { _id, createdAt, updatedAt, __v, ...rest } = target as any;
                return {
                    ...rest,
                    smsMessage: newMessage._id
                };
            });
            await this.messageTargetModel.insertMany(targetsToInsert);
        }

        // 3. Recalculate recipient count for the new message
        newMessage.recipientCount = await this.getRecipientCount(newMessage._id as string);
        await newMessage.save();

        return newMessage;
    }

    // Inbound Processing
    async processInboundSms(payload: any): Promise<any> {
        const { Sender, MessageText, gatewayMessageId, TimeSent } = payload;

        // 1. Get recipient by phone number
        let recipient = await this.recipientService.findByPhoneNumber(Sender);

        // 2. Get delivery log by gatewayMessageId
        const deliveryLog = gatewayMessageId
            ? await this.smsDeliveryLogService.findByGatewayMessageId(gatewayMessageId)
            : null;

        let smsMessageId: any = deliveryLog?.smsMessage;
        let campaignId: any = null;

        // 3. Get campaign from SmsMessage if found
        if (smsMessageId) {
            const smsMessage = await this.smsMessageModel.findById(smsMessageId).exec();
            if (smsMessage) {
                campaignId = smsMessage.campaign;
            }
        }

        // If no recipient found by phone, use the one from delivery log if possible
        if (!recipient && deliveryLog?.recipient) {
            recipient = await this.recipientService.findOne(deliveryLog.recipient.toString());
        }


        // 4. Determine campaign (fallback to a default if necessary, but here we require it or log error)
        if (!campaignId) {
            throw new BadRequestException('Could not determine campaign for this inbound message');
        }

        // 5. Store feedback response
        await this.feedbackResponseService.logResponse({
            recipient: recipient?._id as any,
            phoneNumber: Sender,
            campaign: campaignId as any,
            smsMessage: smsMessageId as any,
            responseText: MessageText,
            responseType: 'text', // Default to text
            receivedAt: TimeSent ? new Date(TimeSent) : new Date(),
        });

        // 6. Check for auto-reply rules
        if (smsMessageId) {
            const replyMessage = await this.autoReplyRuleService.findReplyForMessage(
                smsMessageId.toString(),
                MessageText
            );

            if (replyMessage) {
                // Send the auto-reply
                await this.smsService.sendSms({
                    phoneNumber: Sender,
                    message: replyMessage,
                });
            }
        }

        return { success: true };
    }
}
