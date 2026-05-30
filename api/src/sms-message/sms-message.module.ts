import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CaslModule } from '../common/casl/casl.module';
import { SmsMessageController } from './sms-message.controller';
import { SmsMessageService } from './sms-message.service';
import { SmsMessage, SmsMessageSchema } from './schemas/sms-message.schema';
import { MessageTarget, MessageTargetSchema } from './schemas/message-target.schema';
import { MessageTrigger, MessageTriggerSchema } from './schemas/message-trigger.schema';
import { SmsDeliveryLog, SmsDeliveryLogSchema } from '../sms-delivery-log/schemas/sms-delivery-log.schema';
import { RecipientModule } from '../recipient/recipient.module';
import { LocationModule } from '../location/location.module';
import { RecipientGroupModule } from '../recipient-group/recipient-group.module';
import { SmsDeliveryLogModule } from '../sms-delivery-log/sms-delivery-log.module';
import { FeedbackResponseModule } from '../feedback-response/feedback-response.module';
import { AutoReplyRuleModule } from '../auto-reply-rule/auto-reply-rule.module';
import { SmsModule } from '../sms/sms.module';
import { Recipient, RecipientSchema } from '../recipient/schemas/recipient.schema';

@Module({
    imports: [
        MongooseModule.forFeature([
            { name: SmsMessage.name, schema: SmsMessageSchema },
            { name: MessageTarget.name, schema: MessageTargetSchema },
            { name: MessageTrigger.name, schema: MessageTriggerSchema },
            { name: SmsDeliveryLog.name, schema: SmsDeliveryLogSchema },
            { name: Recipient.name, schema: RecipientSchema },
        ]),
        CaslModule,
        RecipientModule,
        LocationModule,
        RecipientGroupModule,
        SmsDeliveryLogModule,
        FeedbackResponseModule,
        AutoReplyRuleModule,
        SmsModule,
    ],
    controllers: [SmsMessageController],
    providers: [SmsMessageService],
    exports: [SmsMessageService],
})
export class SmsMessageModule { }
