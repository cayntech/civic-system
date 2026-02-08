import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CaslModule } from '../common/casl/casl.module';
import { RecipientGroupController } from './recipient-group.controller';
import { RecipientGroupService } from './recipient-group.service';
import { RecipientGroup, RecipientGroupSchema } from './schemas/recipient-group.schema';
import { RecipientModule } from '../recipient/recipient.module';

@Module({
    imports: [
        MongooseModule.forFeature([
            { name: RecipientGroup.name, schema: RecipientGroupSchema },
        ]),
        CaslModule,
        RecipientModule,
    ],
    controllers: [RecipientGroupController],
    providers: [RecipientGroupService],
    exports: [RecipientGroupService],
})
export class RecipientGroupModule { }
