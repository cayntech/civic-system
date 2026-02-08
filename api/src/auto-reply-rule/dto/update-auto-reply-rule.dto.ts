import { PartialType } from '@nestjs/swagger';
import { CreateAutoReplyRuleDto } from './create-auto-reply-rule.dto';

export class UpdateAutoReplyRuleDto extends PartialType(CreateAutoReplyRuleDto) { }
