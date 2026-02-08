import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CaslModule } from '../common/casl/casl.module';
import { FeedbackResponseController } from './feedback-response.controller';
import { FeedbackResponseService } from './feedback-response.service';
import { FeedbackResponse, FeedbackResponseSchema } from './schemas/feedback-response.schema';

@Module({
    imports: [
        MongooseModule.forFeature([
            { name: FeedbackResponse.name, schema: FeedbackResponseSchema },
        ]),
        CaslModule,
    ],
    controllers: [FeedbackResponseController],
    providers: [FeedbackResponseService],
    exports: [FeedbackResponseService],
})
export class FeedbackResponseModule { }
