import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { RecipientController } from './recipient.controller';
import { RecipientService } from './recipient.service';
import { Recipient, RecipientSchema } from './schemas/recipient.schema';
import { CaslModule } from '../common/casl/casl.module';

@Module({
    imports: [
        MongooseModule.forFeature([
            { name: Recipient.name, schema: RecipientSchema },
        ]),
        CaslModule,
    ],
    controllers: [RecipientController],
    providers: [RecipientService],
    exports: [RecipientService],
})
export class RecipientModule { }
