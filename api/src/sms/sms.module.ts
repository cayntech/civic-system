import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CaslModule } from '../common/casl/casl.module';
import { SmsController } from './sms.controller';
import { SmsService } from './sms.service';
import { SmsProvider, SmsProviderSchema } from './schemas/sms-provider.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: SmsProvider.name, schema: SmsProviderSchema },
    ]),
    CaslModule,
  ],
  controllers: [SmsController],
  providers: [SmsService],
  exports: [SmsService],
})
export class SmsModule {}
