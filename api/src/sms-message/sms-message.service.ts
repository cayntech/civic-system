import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, PaginateModel, Types } from 'mongoose';
import { BaseService } from '../common/services/base.service';
import { SmsMessage, SmsMessageDocument } from './schemas/sms-message.schema';
import { MessageTarget, MessageTargetDocument } from './schemas/message-target.schema';
import { MessageTrigger, MessageTriggerDocument } from './schemas/message-trigger.schema';
import { SmsDeliveryLog, SmsDeliveryLogDocument } from '../sms-delivery-log/schemas/sms-delivery-log.schema';
import { Recipient, RecipientDocument } from '../recipient/schemas/recipient.schema';
import { RecipientService } from '../recipient/recipient.service';
import { LocationService } from '../location/location.service';
import { RecipientGroupService } from '../recipient-group/recipient-group.service';
import { SmsDeliveryLogService } from '../sms-delivery-log/sms-delivery-log.service';
import { FeedbackResponseService } from '../feedback-response/feedback-response.service';
import { AutoReplyRuleService } from '../auto-reply-rule/auto-reply-rule.service';
import { SmsService } from '../sms/sms.service';
import { isValidPhoneNumber } from '../sms/utils/phone-number.util';
import {
    RecipientSelectionType,
    TriggerStatus,
    TriggerType,
} from './enums/message-trigger.enum';
import { RecipientSelectionDto } from './dto/recipient-selection.dto';
import { ScheduleMessageDto } from './dto/schedule-message.dto';

export interface SkippedRecipient {
    recipient_id: string;
    phone_number?: string;
    error: string;
}

export interface TriggerSummary {
    success: boolean;
    message: string;
    triggerId: string;
    summary: {
        total_recipients: number;
        sent: number;
        failed: number;
        skipped: number;
        queued?: number;
    };
    errors: SkippedRecipient[];
}

export interface MessageTriggerResult {
    messageId: string;
    title: string;
    success: boolean;
    triggerId?: string;
    error?: string;
    summary?: TriggerSummary['summary'];
}

export interface MultiTriggerSummary {
    success: boolean;
    message: string;
    summary: {
        messages_requested: number;
        messages_triggered: number;
        messages_failed: number;
        total_recipients: number;
        sent: number;
        failed: number;
        skipped: number;
        queued: number;
    };
    results: MessageTriggerResult[];
}

export interface MessageScheduleResult {
    messageId: string;
    title: string;
    success: boolean;
    triggerId?: string;
    error?: string;
    scheduledAt?: string;
    totalRecipients?: number;
}

export interface MultiScheduleSummary {
    success: boolean;
    message: string;
    summary: {
        messages_requested: number;
        messages_scheduled: number;
        messages_failed: number;
        scheduled_at: string;
        total_recipients_estimate: number;
    };
    results: MessageScheduleResult[];
}

@Injectable()
export class SmsMessageService extends BaseService<SmsMessageDocument> {
    constructor(
        @InjectModel(SmsMessage.name)
        private smsMessageModel: Model<SmsMessageDocument> & PaginateModel<SmsMessageDocument>,
        @InjectModel(MessageTarget.name)
        private messageTargetModel: Model<MessageTargetDocument> & PaginateModel<MessageTargetDocument>,
        @InjectModel(MessageTrigger.name)
        private messageTriggerModel: Model<MessageTriggerDocument> & PaginateModel<MessageTriggerDocument>,
        @InjectModel(SmsDeliveryLog.name)
        private smsDeliveryLogModel: Model<SmsDeliveryLogDocument> & PaginateModel<SmsDeliveryLogDocument>,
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

    // =========================================================================
    // Triggering & Scheduling
    // =========================================================================

    private assertHasSelection(selection: RecipientSelectionDto): void {
        const hasFilter =
            selection.filter &&
            Object.values(selection.filter).some((v) => v !== undefined && v !== null && v !== '');
        if (
            !selection.recipientIds?.length &&
            !selection.groups?.length &&
            !selection.locations?.length &&
            !selection.targetAll &&
            !hasFilter
        ) {
            throw new BadRequestException(
                'A recipient selection is required (recipientIds, groups, locations, targetAll, or filter).',
            );
        }
    }

    /**
     * Resolve the candidate recipients for a selection.
     * - Explicit recipientIds: candidates are returned without pre-filtering so
     *   that opted-out / inactive recipients can be reported as skipped.
     * - Audience selections (targetAll / groups / locations / filter): only
     *   active + opted-in recipients are fetched (status enforced at the DB).
     */
    private async resolveCandidates(
        selection: RecipientSelectionDto,
    ): Promise<{ recipients: any[]; enforceStatus: boolean }> {
        const select = '_id phoneNumber optInStatus isActive';

        if (selection.targetAll) {
            const recipients = await this.recipientModel
                .find({ optInStatus: true, isActive: true })
                .select(select)
                .lean()
                .exec();
            return { recipients, enforceStatus: false };
        }

        const filter = selection.filter || {};
        const hasFilter = Object.values(filter).some(
            (v) => v !== undefined && v !== null && v !== '',
        );
        const hasRecipientIds = Boolean(selection.recipientIds?.length);
        const hasGroups = Boolean(selection.groups?.length);
        const hasLocations = Boolean(selection.locations?.length);

        // Explicit ids only — return all matches so opted-out/inactive can be reported as skipped.
        if (hasRecipientIds && !hasGroups && !hasLocations && !hasFilter) {
            const recipients = await this.recipientModel
                .find({ _id: { $in: selection.recipientIds } })
                .select(select)
                .lean()
                .exec();
            return { recipients, enforceStatus: true };
        }

        const baseQuery: any = { optInStatus: true, isActive: true };
        if (filter.languageCode) baseQuery.languageCode = filter.languageCode;
        if (filter.gender) baseQuery.gender = filter.gender;
        if (filter.optInStatus) baseQuery.optInStatus = filter.optInStatus !== 'Opted Out';
        if (filter.activeStatus) baseQuery.isActive = filter.activeStatus !== 'Inactive';

        const orClauses: any[] = [];
        if (hasRecipientIds) {
            orClauses.push({ _id: { $in: selection.recipientIds } });
        }
        if (hasLocations) {
            orClauses.push({ ...baseQuery, location: { $in: selection.locations } });
        }
        if (hasGroups) {
            const groupIds = selection.groups ?? [];
            const ids = await this.recipientGroupService.getRecipientIdsForGroups(groupIds);
            orClauses.push({ ...baseQuery, _id: { $in: ids } });
        }

        const query =
            orClauses.length === 0
                ? baseQuery
                : orClauses.length === 1
                    ? orClauses[0]
                    : { $or: orClauses };

        const recipients = await this.recipientModel.find(query).select(select).lean().exec();
        return { recipients, enforceStatus: hasRecipientIds };
    }

    /**
     * Apply sending rules: skip opted-out/inactive (when enforced), invalid and
     * duplicate phone numbers. Returns the send list and skip reasons.
     */
    private buildSendList(
        recipients: any[],
        enforceStatus: boolean,
    ): { toSend: any[]; skipped: SkippedRecipient[] } {
        const toSend: any[] = [];
        const skipped: SkippedRecipient[] = [];
        const seenPhones = new Set<string>();

        for (const r of recipients) {
            const phone: string = r.phoneNumber;
            const recipientId = r._id?.toString();

            if (enforceStatus && !r.optInStatus) {
                skipped.push({ recipient_id: recipientId, phone_number: phone, error: 'Recipient is opted out' });
                continue;
            }
            if (enforceStatus && !r.isActive) {
                skipped.push({ recipient_id: recipientId, phone_number: phone, error: 'Recipient is inactive' });
                continue;
            }
            if (!phone || !isValidPhoneNumber(phone)) {
                skipped.push({ recipient_id: recipientId, phone_number: phone, error: 'Invalid phone number' });
                continue;
            }
            if (seenPhones.has(phone)) {
                skipped.push({ recipient_id: recipientId, phone_number: phone, error: 'Duplicate phone number' });
                continue;
            }
            seenPhones.add(phone);
            toSend.push(r);
        }

        return { toSend, skipped };
    }

    private buildSelectionFromTrigger(trigger: MessageTriggerDocument): RecipientSelectionDto {
        return {
            recipientIds: (trigger.recipients || []).map((r) => r.toString()),
            groups: (trigger.groups || []).map((g) => g.toString()),
            locations: (trigger.locations || []).map((l) => l.toString()),
            targetAll: trigger.targetAll,
            filter: trigger.filter as any,
        };
    }

    private resolveTriggerType(selection: RecipientSelectionDto): {
        triggerType: TriggerType;
        recipientType: RecipientSelectionType;
    } {
        if (selection.targetAll) {
            return { triggerType: TriggerType.ALL, recipientType: RecipientSelectionType.ALL };
        }
        if (selection.filter && Object.keys(selection.filter).length) {
            return { triggerType: TriggerType.BULK, recipientType: RecipientSelectionType.FILTER };
        }
        return { triggerType: TriggerType.BULK, recipientType: RecipientSelectionType.SELECTED };
    }

    private getUserId(user: any): any {
        return user?._id || user?.id || null;
    }

    /**
     * Estimate how many recipients a selection would reach (post sending rules).
     */
    async previewRecipients(messageId: string, selection: RecipientSelectionDto): Promise<{
        total_candidates: number;
        deliverable: number;
        skipped: number;
    }> {
        await this.findOne(messageId);
        this.assertHasSelection(selection);
        const { recipients, enforceStatus } = await this.resolveCandidates(selection);
        const { toSend, skipped } = this.buildSendList(recipients, enforceStatus);
        return {
            total_candidates: recipients.length,
            deliverable: toSend.length,
            skipped: skipped.length,
        };
    }

    /**
     * Trigger a saved message to a single recipient (sends synchronously).
     */
    async triggerSingle(messageId: string, recipientId: string, user: any): Promise<TriggerSummary> {
        const message = await this.findOne(messageId);
        const recipient = await this.recipientModel.findById(recipientId).lean().exec();
        if (!recipient) {
            throw new NotFoundException(`Recipient with ID ${recipientId} not found`);
        }

        const trigger = await this.messageTriggerModel.create({
            message: message._id,
            triggerType: TriggerType.SINGLE,
            recipientType: RecipientSelectionType.SINGLE,
            status: TriggerStatus.PROCESSING,
            recipients: [recipientId],
            totalRecipients: 1,
            createdBy: this.getUserId(user),
        });

        const { toSend, skipped } = this.buildSendList([recipient], true);

        if (skipped.length) {
            await this.smsDeliveryLogModel.create({
                smsMessage: message._id,
                trigger: trigger._id,
                recipient: recipientId,
                phoneNumber: recipient.phoneNumber,
                deliveryStatus: 'skipped',
                errorMessage: skipped[0].error,
            });
            trigger.skippedCount = 1;
            trigger.status = TriggerStatus.FAILED;
            trigger.failureReason = skipped[0].error;
            trigger.processedAt = new Date();
            await trigger.save();

            return {
                success: false,
                message: 'Message not sent',
                triggerId: (trigger._id as any).toString(),
                summary: { total_recipients: 1, sent: 0, failed: 0, skipped: 1 },
                errors: skipped,
            };
        }

        const log = await this.smsDeliveryLogModel.create({
            smsMessage: message._id,
            trigger: trigger._id,
            recipient: recipientId,
            phoneNumber: recipient.phoneNumber,
            deliveryStatus: 'processing',
        });

        const errors: SkippedRecipient[] = [];
        let sent = 0;
        let failed = 0;

        try {
            const result = await this.smsService.sendSms({
                phoneNumber: recipient.phoneNumber,
                message: message.content,
                refId: (log._id as any).toString(),
            });

            log.providerResponse = result as any;
            if (result.success) {
                log.deliveryStatus = 'sent';
                log.gatewayMessageId = result.messageId;
                log.gatewayMessage = result.message;
                log.refId = result.refId;
                log.sentAt = new Date();
                sent = 1;
            } else {
                log.deliveryStatus = 'failed';
                log.failureReason = result.message;
                log.errorMessage = result.message;
                failed = 1;
                errors.push({ recipient_id: recipientId, phone_number: recipient.phoneNumber, error: result.message });
            }
            await log.save();
        } catch (error: any) {
            log.deliveryStatus = 'failed';
            log.failureReason = error.message;
            log.errorMessage = error.message;
            await log.save();
            failed = 1;
            errors.push({ recipient_id: recipientId, phone_number: recipient.phoneNumber, error: error.message });
        }

        trigger.sentCount = sent;
        trigger.failedCount = failed;
        trigger.status = sent > 0 ? TriggerStatus.SENT : TriggerStatus.FAILED;
        trigger.processedAt = new Date();
        await trigger.save();

        return {
            success: sent > 0,
            message: sent > 0 ? 'Message sent successfully' : 'Message failed to send',
            triggerId: (trigger._id as any).toString(),
            summary: { total_recipients: 1, sent, failed, skipped: 0 },
            errors,
        };
    }

    /**
     * Trigger a saved message to multiple recipients. Recipients are resolved,
     * de-duplicated and queued as pending delivery logs to be sent by the worker.
     */
    async triggerBulk(messageId: string, selection: RecipientSelectionDto, user: any): Promise<TriggerSummary> {
        const message = await this.findOne(messageId);
        this.assertHasSelection(selection);

        const { triggerType, recipientType } = this.resolveTriggerType(selection);

        const trigger = await this.messageTriggerModel.create({
            message: message._id,
            triggerType,
            recipientType,
            status: TriggerStatus.PROCESSING,
            recipients: selection.recipientIds || [],
            groups: selection.groups || [],
            locations: selection.locations || [],
            targetAll: selection.targetAll || false,
            filter: selection.filter || {},
            createdBy: this.getUserId(user),
        });

        const { queued, skipped } = await this.generateLogsForTrigger(trigger, selection);

        if (queued === 0) {
            await this.finalizeTriggerStatus((trigger._id as any).toString());
        }

        const refreshed = await this.messageTriggerModel.findById(trigger._id).exec();

        return {
            success: true,
            message: queued > 0 ? 'Bulk message trigger queued' : 'No deliverable recipients',
            triggerId: (trigger._id as any).toString(),
            summary: {
                total_recipients: refreshed?.totalRecipients ?? 0,
                sent: refreshed?.sentCount ?? 0,
                failed: refreshed?.failedCount ?? 0,
                skipped: skipped.length,
                queued,
            },
            errors: skipped,
        };
    }

    /**
     * Trigger several saved messages using the same recipient selection.
     */
    async triggerMultipleMessages(
        messageIds: string[],
        selection: RecipientSelectionDto,
        user: any,
        recipientId?: string,
    ): Promise<MultiTriggerSummary> {
        const uniqueIds = [...new Set(messageIds)];
        if (!recipientId) {
            this.assertHasSelection(selection);
        }

        const results: MessageTriggerResult[] = [];
        let messagesTriggered = 0;
        let messagesFailed = 0;
        let totalRecipients = 0;
        let sent = 0;
        let failed = 0;
        let skipped = 0;
        let queued = 0;

        for (const messageId of uniqueIds) {
            let messageTitle = 'Untitled';
            try {
                const message = await this.findOne(messageId);
                messageTitle = message.title || 'Untitled';

                const result = recipientId
                    ? await this.triggerSingle(messageId, recipientId, user)
                    : await this.triggerBulk(messageId, selection, user);

                messagesTriggered++;
                totalRecipients += result.summary.total_recipients;
                sent += result.summary.sent;
                failed += result.summary.failed;
                skipped += result.summary.skipped;
                queued += result.summary.queued ?? 0;

                results.push({
                    messageId,
                    title: messageTitle,
                    success: result.success,
                    triggerId: result.triggerId,
                    summary: result.summary,
                });
            } catch (error: any) {
                messagesFailed++;
                results.push({
                    messageId,
                    title: messageTitle,
                    success: false,
                    error: error.message || 'Failed to trigger message',
                });
            }
        }

        const allFailed = messagesTriggered === 0;
        return {
            success: !allFailed,
            message: allFailed
                ? 'No messages were triggered'
                : messagesFailed > 0
                    ? `${messagesTriggered} message(s) triggered, ${messagesFailed} failed`
                    : `${messagesTriggered} message(s) triggered successfully`,
            summary: {
                messages_requested: uniqueIds.length,
                messages_triggered: messagesTriggered,
                messages_failed: messagesFailed,
                total_recipients: totalRecipients,
                sent,
                failed,
                skipped,
                queued,
            },
            results,
        };
    }

    /**
     * Schedule several saved messages for the same time and recipient selection.
     */
    async scheduleMultipleMessages(
        messageIds: string[],
        scheduledAt: string,
        selection: RecipientSelectionDto,
        user: any,
        recipientId?: string,
    ): Promise<MultiScheduleSummary> {
        const uniqueIds = [...new Set(messageIds)];
        const scheduleSelection: RecipientSelectionDto = recipientId
            ? { recipientIds: [recipientId] }
            : selection;

        if (!recipientId) {
            this.assertHasSelection(scheduleSelection);
        }

        const scheduledDate = new Date(scheduledAt);
        if (isNaN(scheduledDate.getTime())) {
            throw new BadRequestException('Invalid scheduledAt date');
        }

        const results: MessageScheduleResult[] = [];
        let messagesScheduled = 0;
        let messagesFailed = 0;
        let totalRecipientsEstimate = 0;

        for (const messageId of uniqueIds) {
            let messageTitle = 'Untitled';
            try {
                const message = await this.findOne(messageId);
                messageTitle = message.title || 'Untitled';

                const trigger = await this.schedule(messageId, {
                    ...scheduleSelection,
                    scheduledAt,
                }, user);

                messagesScheduled++;
                totalRecipientsEstimate += trigger.totalRecipients ?? 0;

                results.push({
                    messageId,
                    title: messageTitle,
                    success: true,
                    triggerId: (trigger._id as any).toString(),
                    scheduledAt: trigger.scheduledAt?.toISOString(),
                    totalRecipients: trigger.totalRecipients,
                });
            } catch (error: any) {
                messagesFailed++;
                results.push({
                    messageId,
                    title: messageTitle,
                    success: false,
                    error: error.message || 'Failed to schedule message',
                });
            }
        }

        const allFailed = messagesScheduled === 0;
        return {
            success: !allFailed,
            message: allFailed
                ? 'No messages were scheduled'
                : messagesFailed > 0
                    ? `${messagesScheduled} message(s) scheduled, ${messagesFailed} failed`
                    : `${messagesScheduled} message(s) scheduled successfully`,
            summary: {
                messages_requested: uniqueIds.length,
                messages_scheduled: messagesScheduled,
                messages_failed: messagesFailed,
                scheduled_at: scheduledDate.toISOString(),
                total_recipients_estimate: totalRecipientsEstimate,
            },
            results,
        };
    }

    /**
     * Schedule a saved message to be triggered at a future time. The recipient
     * selection is snapshotted and resolved by the worker when the time arrives.
     */
    async schedule(messageId: string, dto: ScheduleMessageDto, user: any): Promise<MessageTriggerDocument> {
        const message = await this.findOne(messageId);
        const { scheduledAt, ...selection } = dto;
        this.assertHasSelection(selection);

        const scheduledDate = new Date(scheduledAt);
        if (isNaN(scheduledDate.getTime())) {
            throw new BadRequestException('Invalid scheduledAt date');
        }

        const { recipientType } = this.resolveTriggerType(selection);

        // Best-effort estimate for display purposes.
        let estimate = 0;
        try {
            const { recipients, enforceStatus } = await this.resolveCandidates(selection);
            estimate = this.buildSendList(recipients, enforceStatus).toSend.length;
        } catch {
            estimate = 0;
        }

        return this.messageTriggerModel.create({
            message: message._id,
            triggerType: TriggerType.SCHEDULED,
            recipientType,
            status: TriggerStatus.SCHEDULED,
            scheduledAt: scheduledDate,
            recipients: selection.recipientIds || [],
            groups: selection.groups || [],
            locations: selection.locations || [],
            targetAll: selection.targetAll || false,
            filter: selection.filter || {},
            totalRecipients: estimate,
            createdBy: this.getUserId(user),
        });
    }

    /**
     * Resolve recipients for a trigger and insert delivery logs.
     * Shared by bulk-trigger (immediate) and scheduled-trigger processing.
     */
    async generateLogsForTrigger(
        trigger: MessageTriggerDocument,
        selection?: RecipientSelectionDto,
    ): Promise<{ total: number; queued: number; skipped: SkippedRecipient[] }> {
        const sel = selection || this.buildSelectionFromTrigger(trigger);
        const { recipients, enforceStatus } = await this.resolveCandidates(sel);
        const { toSend, skipped } = this.buildSendList(recipients, enforceStatus);

        if (skipped.length) {
            await this.smsDeliveryLogModel.insertMany(
                skipped.map((s) => ({
                    smsMessage: trigger.message,
                    trigger: trigger._id,
                    recipient: s.recipient_id,
                    phoneNumber: s.phone_number,
                    deliveryStatus: 'skipped',
                    errorMessage: s.error,
                })),
            );
        }

        if (toSend.length) {
            await this.smsDeliveryLogModel.insertMany(
                toSend.map((r) => ({
                    smsMessage: trigger.message,
                    trigger: trigger._id,
                    recipient: r._id,
                    phoneNumber: r.phoneNumber,
                    deliveryStatus: 'pending',
                })),
            );
        }

        trigger.totalRecipients = recipients.length;
        trigger.skippedCount = skipped.length;
        await trigger.save();

        return { total: recipients.length, queued: toSend.length, skipped };
    }

    /**
     * Recompute a trigger's status from its delivery logs.
     */
    async finalizeTriggerStatus(triggerId: string): Promise<void> {
        const trigger = await this.messageTriggerModel.findById(triggerId).exec();
        if (!trigger) return;

        const counts = await this.smsDeliveryLogModel.aggregate([
            { $match: { trigger: new Types.ObjectId(triggerId) } },
            { $group: { _id: '$deliveryStatus', count: { $sum: 1 } } },
        ]);

        const byStatus: Record<string, number> = {};
        for (const c of counts) byStatus[c._id] = c.count;

        const sent = (byStatus['sent'] || 0) + (byStatus['delivered'] || 0);
        const failed = byStatus['failed'] || 0;
        const skipped = byStatus['skipped'] || 0;
        const pending = (byStatus['pending'] || 0) + (byStatus['processing'] || 0);

        trigger.sentCount = sent;
        trigger.failedCount = failed;
        trigger.skippedCount = skipped;

        if (pending > 0) {
            trigger.status = TriggerStatus.PROCESSING;
        } else if (sent > 0 && failed > 0) {
            trigger.status = TriggerStatus.PARTIALLY_SENT;
        } else if (sent > 0) {
            trigger.status = TriggerStatus.SENT;
        } else {
            trigger.status = TriggerStatus.FAILED;
        }

        if (pending === 0 && !trigger.processedAt) {
            trigger.processedAt = new Date();
        }

        await trigger.save();
    }

    // =========================================================================
    // Trigger & log queries
    // =========================================================================

    async getTriggers(queryParams: any): Promise<any> {
        const { options = { page: 1, limit: 10 }, query = {} } = queryParams || {};
        if (!options.sort) options.sort = { createdAt: -1 };
        return this.messageTriggerModel.paginate(query, {
            ...options,
            populate: [{ path: 'message', select: 'title content messageType' }],
            lean: true,
        });
    }

    async getTriggersByMessage(messageId: string, queryParams: any = {}): Promise<any> {
        const { options = { page: 1, limit: 50 } } = queryParams || {};
        if (!options.sort) options.sort = { createdAt: -1 };
        return this.messageTriggerModel.paginate({ message: messageId }, { ...options, lean: true });
    }

    async getTrigger(triggerId: string): Promise<MessageTriggerDocument> {
        const trigger = await this.messageTriggerModel
            .findById(triggerId)
            .populate('message', 'title content messageType languageCode')
            .exec();
        if (!trigger) {
            throw new NotFoundException(`MessageTrigger with ID ${triggerId} not found`);
        }
        return trigger;
    }

    async getTriggerLogs(triggerId: string, queryParams: any = {}): Promise<any> {
        const { options = { page: 1, limit: 25 } } = queryParams || {};
        if (!options.sort) options.sort = { createdAt: -1 };
        return this.smsDeliveryLogModel.paginate(
            { trigger: triggerId },
            {
                ...options,
                populate: [{ path: 'recipient', select: 'phoneNumber gender languageCode' }],
                lean: true,
            },
        );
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
