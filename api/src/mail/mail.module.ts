import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CaslModule } from '../common/casl/casl.module';
import { MailController } from './mail.controller';
import { MailService } from './mail.service';
import { MailConfig, MailConfigSchema } from './schemas/mail-config.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: MailConfig.name, schema: MailConfigSchema },
    ]),
    CaslModule,
  ],
  controllers: [MailController],
  providers: [MailService],
  exports: [MailService],
})
export class MailModule {}
