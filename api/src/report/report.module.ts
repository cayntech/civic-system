import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ReportController } from './report.controller';
import { ReportService } from './report.service';
import { CaslModule } from '../common/casl/casl.module';


import { User, UserSchema } from '../user/schemas/user.schema';
import { Campaign, CampaignSchema } from '../campaign/schemas/campaign.schema';
import { Recipient, RecipientSchema } from '../recipient/schemas/recipient.schema';
import { SmsMessage, SmsMessageSchema } from '../sms-message/schemas/sms-message.schema';
import { SmsDeliveryLog, SmsDeliveryLogSchema } from '../sms-delivery-log/schemas/sms-delivery-log.schema';
import { FeedbackResponse, FeedbackResponseSchema } from '../feedback-response/schemas/feedback-response.schema';
import { Location, LocationSchema } from '../location/schemas/location.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: Campaign.name, schema: CampaignSchema },
      { name: Recipient.name, schema: RecipientSchema },
      { name: SmsMessage.name, schema: SmsMessageSchema },
      { name: SmsDeliveryLog.name, schema: SmsDeliveryLogSchema },
      { name: FeedbackResponse.name, schema: FeedbackResponseSchema },
      { name: Location.name, schema: LocationSchema },
    ]),
    CaslModule,
  ],
  controllers: [ReportController],
  providers: [ReportService],
  exports: [ReportService],
})
export class ReportModule { }
