/* eslint-disable prettier/prettier */
import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { MailModule } from './mail/mail.module';
import { RoleModule } from './role/role.module';
import { UserModule } from './user/user.module';
import { SmsModule } from './sms/sms.module';

import { CommonModule } from './common/common.module';

import config from './config/config';
import { DatabaseModule } from './database/database.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { ReportModule } from './report/report.module';
import { GlobalSearchModule } from './global-search/global-search.module';
import { LocationModule } from './location/location.module';
import { CampaignModule } from './campaign/campaign.module';
import { RecipientModule } from './recipient/recipient.module';
import { RecipientGroupModule } from './recipient-group/recipient-group.module';
import { SmsMessageModule } from './sms-message/sms-message.module';
import { SmsDeliveryLogModule } from './sms-delivery-log/sms-delivery-log.module';
import { FeedbackResponseModule } from './feedback-response/feedback-response.module';
import { AutoReplyRuleModule } from './auto-reply-rule/auto-reply-rule.module';
import { SmsTaskModule } from './sms-task/sms-task.module';

@Module({
  imports: [
    // Configuration
    ConfigModule.forRoot({
      isGlobal: true,
      load: [config],
    }),
    ScheduleModule.forRoot(),
    // Database
    DatabaseModule,

    // Core Modules
    CommonModule,

    // Authentication & Authorization
    UserModule,
    RoleModule,
    AuthModule,

    // Communication
    SmsModule,

    // Communication
    MailModule,

    DashboardModule,

    // Reports
    ReportModule,

    // Global Search
    GlobalSearchModule,
    LocationModule,
    CampaignModule,
    RecipientModule,
    RecipientGroupModule,
    SmsMessageModule,
    SmsDeliveryLogModule,
    FeedbackResponseModule,
    AutoReplyRuleModule,
    SmsTaskModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule { }
