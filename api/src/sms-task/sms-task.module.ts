import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SmsTaskService } from './sms-task.service';
import { SmsMessage, SmsMessageSchema } from '../sms-message/schemas/sms-message.schema';
import { SmsDeliveryLog, SmsDeliveryLogSchema } from '../sms-delivery-log/schemas/sms-delivery-log.schema';
import { SmsMessageModule } from '../sms-message/sms-message.module';
import { SmsModule } from '../sms/sms.module';
import { Recipient, RecipientSchema } from '../recipient/schemas/recipient.schema';

@Module({
    imports: [
        MongooseModule.forFeature([
            { name: SmsMessage.name, schema: SmsMessageSchema },
            { name: SmsDeliveryLog.name, schema: SmsDeliveryLogSchema },
            { name: Recipient.name, schema: RecipientSchema },
        ]),
        SmsMessageModule,
        SmsModule,
    ],
    providers: [SmsTaskService],
    exports: [SmsTaskService],
})
export class SmsTaskModule {}
