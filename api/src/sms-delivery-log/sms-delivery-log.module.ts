import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CaslModule } from '../common/casl/casl.module';
import { SmsDeliveryLogController } from './sms-delivery-log.controller';
import { SmsDeliveryLogService } from './sms-delivery-log.service';
import { SmsDeliveryLog, SmsDeliveryLogSchema } from './schemas/sms-delivery-log.schema';

@Module({
    imports: [
        MongooseModule.forFeature([
            { name: SmsDeliveryLog.name, schema: SmsDeliveryLogSchema },
        ]),
        CaslModule,
    ],
    controllers: [SmsDeliveryLogController],
    providers: [SmsDeliveryLogService],
    exports: [SmsDeliveryLogService],
})
export class SmsDeliveryLogModule { }
