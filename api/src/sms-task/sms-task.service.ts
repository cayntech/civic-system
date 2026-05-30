import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { MessageTrigger, MessageTriggerDocument } from '../sms-message/schemas/message-trigger.schema';
import { SmsDeliveryLog, SmsDeliveryLogDocument } from '../sms-delivery-log/schemas/sms-delivery-log.schema';
import { SmsMessageService } from '../sms-message/sms-message.service';
import { SmsService } from '../sms/sms.service';
import { TriggerStatus } from '../sms-message/enums/message-trigger.enum';

@Injectable()
export class SmsTaskService {
    private readonly logger = new Logger(SmsTaskService.name);

    constructor(
        @InjectModel(MessageTrigger.name)
        private messageTriggerModel: Model<MessageTriggerDocument>,
        @InjectModel(SmsDeliveryLog.name)
        private smsDeliveryLogModel: Model<SmsDeliveryLogDocument>,
        private readonly smsMessageService: SmsMessageService,
        private readonly smsService: SmsService,
    ) { }

    /**
     * Every minute, process scheduled triggers whose time has arrived.
     */
    @Cron(CronExpression.EVERY_MINUTE)
    async handleScheduledTriggers() {
        const now = new Date();

        // Process up to 10 triggers per tick to keep work manageable.
        for (let i = 0; i < 10; i++) {
            // Atomically claim one scheduled trigger to prevent duplicate sends.
            const trigger = await this.messageTriggerModel.findOneAndUpdate(
                {
                    status: TriggerStatus.SCHEDULED,
                    scheduledAt: { $lte: now },
                },
                { $set: { status: TriggerStatus.PROCESSING } },
                { new: true, sort: { scheduledAt: 1 } },
            ).exec();

            if (!trigger) break; // No more due triggers

            const triggerId = (trigger._id as any).toString();
            try {
                this.logger.log(`Processing scheduled trigger: ${triggerId}`);
                const { queued } = await this.smsMessageService.generateLogsForTrigger(trigger);

                if (queued === 0) {
                    // Nothing to send (all skipped / no recipients) -> finalize now.
                    await this.smsMessageService.finalizeTriggerStatus(triggerId);
                }
                // Otherwise pending logs are sent by handlePendingSms and finalized
                // by handleTriggerReconciliation.
            } catch (error: any) {
                this.logger.error(`Error processing trigger ${triggerId}: ${error.message}`);
                trigger.status = TriggerStatus.FAILED;
                trigger.failureReason = error.message;
                trigger.processedAt = new Date();
                await trigger.save();
            }
        }
    }

    /**
     * Every 30 seconds, send pending delivery logs.
     */
    @Cron('*/30 * * * * *')
    async handlePendingSms() {
        // Process up to 50 logs using atomic claiming
        for (let i = 0; i < 50; i++) {
            const log = await this.smsDeliveryLogModel.findOneAndUpdate(
                { deliveryStatus: 'pending' },
                { $set: { deliveryStatus: 'processing' } },
                { new: true },
            )
                .populate('recipient')
                .populate('smsMessage')
                .exec();

            if (!log) break; // No more pending logs

            const logId = (log._id as any).toString();
            try {
                const recipient = log.recipient as any;
                const message = log.smsMessage as any;
                const phoneNumber = log.phoneNumber || recipient?.phoneNumber;

                if (!phoneNumber || !message?.content) {
                    this.logger.error(`Missing data for log ${logId}`);
                    log.deliveryStatus = 'failed';
                    log.failureReason = 'Missing recipient or message content';
                    log.errorMessage = log.failureReason;
                    await log.save();
                    continue;
                }

                const result = await this.smsService.sendSms({
                    phoneNumber,
                    message: message.content,
                    refId: logId,
                });

                log.providerResponse = result as any;

                if (result.success) {
                    log.deliveryStatus = 'sent';
                    log.gatewayMessageId = result.messageId;
                    log.gatewayMessage = result.message;
                    log.refId = result.refId;
                    log.sentAt = new Date();
                } else {
                    log.deliveryStatus = 'failed';
                    log.failureReason = result.message;
                    log.errorMessage = result.message;
                }

                await log.save();
            } catch (error: any) {
                this.logger.error(`Failed to send log ${logId}: ${error.message}`);
                log.deliveryStatus = 'failed';
                log.failureReason = error.message;
                log.errorMessage = error.message;
                await log.save();
            }
        }
    }

    /**
     * Every minute, roll up delivery log outcomes into their parent triggers.
     */
    @Cron(CronExpression.EVERY_MINUTE)
    async handleTriggerReconciliation() {
        const cutoff = new Date(Date.now() - 30_000);

        const triggers = await this.messageTriggerModel
            .find({ status: TriggerStatus.PROCESSING, updatedAt: { $lte: cutoff } })
            .limit(50)
            .exec();

        for (const trigger of triggers) {
            try {
                await this.smsMessageService.finalizeTriggerStatus((trigger._id as any).toString());
            } catch (error: any) {
                this.logger.error(`Error reconciling trigger ${trigger._id}: ${error.message}`);
            }
        }
    }

    /**
     * Every 2 minutes, track delivery status of sent messages.
     */
    @Cron('*/2 * * * *')
    async handleDeliveryTracking() {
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
                } else if (deliveryStatusValue.includes('fail') || deliveryStatusValue.includes('undelivered') || deliveryStatusValue.includes('rejected')) {
                    log.deliveryStatus = 'failed';
                    log.failureReason = data?.Description || data?.reason || data?.ResponseMessage || `Gateway reported status: ${deliveryStatusValue}`;
                    log.errorMessage = log.failureReason;
                    await log.save();
                }
            } catch (error: any) {
                this.logger.error(`Error tracking status for ${log.gatewayMessageId}: ${error.message}`);
            }
        }
    }
}
