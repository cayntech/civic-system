import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CaslModule } from '../common/casl/casl.module';
import { AutoReplyRuleController } from './auto-reply-rule.controller';
import { AutoReplyRuleService } from './auto-reply-rule.service';
import { AutoReplyRule, AutoReplyRuleSchema } from './schemas/auto-reply-rule.schema';

@Module({
    imports: [
        MongooseModule.forFeature([
            { name: AutoReplyRule.name, schema: AutoReplyRuleSchema },
        ]),
        CaslModule,
    ],
    controllers: [AutoReplyRuleController],
    providers: [AutoReplyRuleService],
    exports: [AutoReplyRuleService],
})
export class AutoReplyRuleModule { }
