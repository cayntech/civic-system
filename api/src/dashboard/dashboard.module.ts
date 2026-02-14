/* eslint-disable prettier/prettier */
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { User, UserSchema } from '../user/schemas/user.schema';
import { Campaign, CampaignSchema } from '../campaign/schemas/campaign.schema';
import { SmsMessage, SmsMessageSchema } from '../sms-message/schemas/sms-message.schema';
import { SmsDeliveryLog, SmsDeliveryLogSchema } from '../sms-delivery-log/schemas/sms-delivery-log.schema';
import { FeedbackResponse, FeedbackResponseSchema } from '../feedback-response/schemas/feedback-response.schema';
import { Recipient, RecipientSchema } from '../recipient/schemas/recipient.schema';
import { AutoReplyRule, AutoReplyRuleSchema } from '../auto-reply-rule/schemas/auto-reply-rule.schema';
import { CaslModule } from 'src/common/casl/casl.module';
import { SystemDashboardController } from './controllers/dashboard.controller';
import { SmsDashboardController } from './controllers/sms-dashboard.controller';
import { SystemDashboardService } from './services/dashboard.service';
import { SmsDashboardService } from './services/sms-dashboard.service';


@Module({
  imports: [
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: Campaign.name, schema: CampaignSchema },
      { name: SmsMessage.name, schema: SmsMessageSchema },
      { name: SmsDeliveryLog.name, schema: SmsDeliveryLogSchema },
      { name: FeedbackResponse.name, schema: FeedbackResponseSchema },
      { name: Recipient.name, schema: RecipientSchema },
      { name: AutoReplyRule.name, schema: AutoReplyRuleSchema },
    ]),
    CaslModule,
  ],
  controllers: [
    SystemDashboardController,
    SmsDashboardController,
  ],
  providers: [
    SystemDashboardService,
    SmsDashboardService,
  ],
  exports: [
    SystemDashboardService,
    SmsDashboardService,
  ],
})
export class DashboardModule { }
