import { PartialType } from '@nestjs/swagger';
import { CreateSmsMessageDto } from './create-sms-message.dto';

export class UpdateSmsMessageDto extends PartialType(CreateSmsMessageDto) { }
