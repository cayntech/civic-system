import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, PaginateModel } from 'mongoose';
import { BaseService } from '../common/services/base.service';
import { SmsDeliveryLog, SmsDeliveryLogDocument } from './schemas/sms-delivery-log.schema';

@Injectable()
export class SmsDeliveryLogService extends BaseService<SmsDeliveryLogDocument> {
    constructor(
        @InjectModel(SmsDeliveryLog.name)
        private smsDeliveryLogModel: Model<SmsDeliveryLogDocument> & PaginateModel<SmsDeliveryLogDocument>,
    ) {
        super(smsDeliveryLogModel, SmsDeliveryLog.name);
    }

    // Internal service functions can be added here (e.g. for updating status from gateway webhooks)
    async logDelivery(data: Partial<SmsDeliveryLog>): Promise<SmsDeliveryLogDocument> {
        return this.smsDeliveryLogModel.create(data);
    }

    async findByGatewayMessageId(gatewayMessageId: string): Promise<SmsDeliveryLogDocument | null> {
        return this.smsDeliveryLogModel.findOne({ gatewayMessageId }).exec();
    }
}
