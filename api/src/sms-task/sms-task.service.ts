import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { SmsMessage, SmsMessageDocument } from '../sms-message/schemas/sms-message.schema';
import { SmsDeliveryLog, SmsDeliveryLogDocument } from '../sms-delivery-log/schemas/sms-delivery-log.schema';
import { SmsMessageService } from '../sms-message/sms-message.service';
import { SmsService } from '../sms/sms.service';

@Injectable()
export class SmsTaskService {
    private readonly logger = new Logger(SmsTaskService.name);

    constructor(
        @InjectModel(SmsMessage.name)
        private smsMessageModel: Model<SmsMessageDocument>,
        @InjectModel(SmsDeliveryLog.name)
        private smsDeliveryLogModel: Model<SmsDeliveryLogDocument>,
        private readonly smsMessageService: SmsMessageService,
        private readonly smsService: SmsService,
    ) { }

    /**
     * Every minute, check for scheduled messages that need to be processed.
     */
    @Cron(CronExpression.EVERY_MINUTE)
    async handleScheduledMessages() {
        this.logger.log('Checking for scheduled messages...');
        const now = new Date();

        // Process up to 10 messages at a time to keep it manageable and atomic
        for (let i = 0; i < 10; i++) {
            // Atomically claim one message
            const message = await this.smsMessageModel.findOneAndUpdate(
                {
                    scheduledAt: { $lte: now },
                    status: 'pending',
                    isProcessed: { $ne: true },
                    isActive: true,
                },
                { $set: { status: 'processing' } },
                { new: true }
            ).exec();

            if (!message) break; // No more pending messages

            const messageId = (message._id as any).toString();
            try {
                this.logger.log(`Processing message: ${messageId}`);

                // Resolve unique recipients (phone numbers)
                const phoneNumbers = await this.smsMessageService.resolveRecipients(messageId);

                if (phoneNumbers.length === 0) {
                    this.logger.warn(`No recipients resolved for message: ${messageId}`);
                    message.isProcessed = true;
                    message.status = 'failed';
                    message.failureReason = 'No recipients resolved';
                    await message.save();
                    continue;
                }

                this.logger.log(`Creating delivery logs for ${phoneNumbers.length} recipients...`);

                // Use the centralized method to resolve recipients with IDs
                const recipients = await this.smsMessageService.resolveRecipientsWithIds(messageId);

                const deliveryLogs = recipients.map(recipient => ({
                    smsMessage: (message._id as any),
                    recipient: (recipient._id as any),
                    deliveryStatus: 'pending',
                }));

                await this.smsDeliveryLogModel.insertMany(deliveryLogs);

                message.isProcessed = true;
                message.status = 'sent';
                message.recipientCount = recipients.length;
                await message.save();

                this.logger.log(`Generated logs for message ${messageId}`);
            } catch (error) {
                this.logger.error(`Error processing message ${messageId}: ${error.message}`);
                message.isProcessed = true;
                message.status = 'failed';
                message.failureReason = error.message;
                await message.save();
            }
        }
    }

    /**
     * Every 30 seconds, send pending delivery logs.
     */
    @Cron('*/30 * * * * *')
    async handlePendingSms() {
        this.logger.log('Processing pending SMS deliveries...');

        // Process up to 50 logs using atomic claiming
        for (let i = 0; i < 50; i++) {
            // Atomically claim one pending log
            const log = await this.smsDeliveryLogModel.findOneAndUpdate(
                { deliveryStatus: 'pending' },
                { $set: { deliveryStatus: 'processing' } },
                { new: true }
            )
                .populate('recipient')
                .populate('smsMessage')
                .exec();

            if (!log) break; // No more pending logs

            const logId = (log._id as any).toString();
            try {
                const recipient = log.recipient as any;
                const message = log.smsMessage as any;

                if (!recipient?.phoneNumber || !message?.content) {
                    this.logger.error(`Missing data for log ${logId}`);
                    log.deliveryStatus = 'failed';
                    log.failureReason = 'Missing recipient or message content';
                    await log.save();
                    continue;
                }

                this.logger.log(`Sending SMS to ${recipient.phoneNumber}...`);

                const result = await this.smsService.sendSms({
                    phoneNumber: recipient.phoneNumber,
                    message: message.content,
                    refId: logId,
                });

                if (result.success) {
                    log.deliveryStatus = 'sent';
                    log.gatewayMessageId = result.messageId;
                    log.gatewayMessage = result.message;
                    log.refId = result.refId;
                    log.sentAt = new Date();
                } else {
                    log.deliveryStatus = 'failed';
                    log.failureReason = result.message;
                }

                await log.save();
            } catch (error) {
                this.logger.error(`Failed to send log ${logId}: ${error.message}`);
                // Revert to pending if we want to retry, or mark as failed
                // For now, let's mark as failed to avoid infinite retry loops on crashes
                log.deliveryStatus = 'failed';
                log.failureReason = error.message;
                await log.save();
            }
        }
    }

    /**
     * Every 2 minutes, track delivery status of sent messages.
     */
    @Cron('*/2 * * * *')
    async handleDeliveryTracking() {
        this.logger.log('Tracking delivery status for sent messages...');

        const logs = await this.smsDeliveryLogModel.find({
            deliveryStatus: 'sent',
            gatewayMessageId: { $exists: true },
        }).limit(100).exec();

        for (const log of logs) {
            try {
                if (!log.gatewayMessageId) continue;

                // Try POST first
                let status = await this.smsService.getDeliveryStatus(log.gatewayMessageId, 'post');

                // Fallback to GET if POST returned nothing or success but no status
                if (!status || status.ResponseCode !== '200') {
                    status = await this.smsService.getDeliveryStatus(log.gatewayMessageId, 'get');
                }

                // Parse status from Data if it exists, otherwise use top level
                const data = status?.Data || status;
                const deliveryStatusValue = (data?.Status || data?.status || '').toString().toLowerCase();

                // Hormuud often returns "2-SUCCESS!!" for delivered messages
                if (deliveryStatusValue === 'delivered' || deliveryStatusValue.includes('success')) {
                    log.deliveryStatus = 'delivered';
                    log.deliveredAt = new Date();
                    await log.save();
                    this.logger.log(`Message ${log.gatewayMessageId} delivered successfully.`);
                } else if (deliveryStatusValue.includes('fail') || deliveryStatusValue.includes('undelivered') || deliveryStatusValue.includes('rejected')) {
                    log.deliveryStatus = 'failed';
                    log.failureReason = data?.Description || data?.reason || data?.ResponseMessage || `Gateway reported status: ${deliveryStatusValue}`;
                    await log.save();
                }
            } catch (error) {
                this.logger.error(`Error tracking status for ${log.gatewayMessageId}: ${error.message}`);
            }
        }
    }
}
