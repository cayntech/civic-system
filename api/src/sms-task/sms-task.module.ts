import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SmsTaskService } from './sms-task.service';
import { MessageTrigger, MessageTriggerSchema } from '../sms-message/schemas/message-trigger.schema';
import { SmsDeliveryLog, SmsDeliveryLogSchema } from '../sms-delivery-log/schemas/sms-delivery-log.schema';
import { SmsMessageModule } from '../sms-message/sms-message.module';
import { SmsModule } from '../sms/sms.module';

@Module({
    imports: [
        MongooseModule.forFeature([
            { name: MessageTrigger.name, schema: MessageTriggerSchema },
            { name: SmsDeliveryLog.name, schema: SmsDeliveryLogSchema },
        ]),
        SmsMessageModule,
        SmsModule,
    ],
    providers: [SmsTaskService],
    exports: [SmsTaskService],
})
export class SmsTaskModule {}
