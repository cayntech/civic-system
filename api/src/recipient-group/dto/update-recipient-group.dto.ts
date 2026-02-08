import { PartialType } from '@nestjs/swagger';
import { CreateRecipientGroupDto } from './create-recipient-group.dto';

export class UpdateRecipientGroupDto extends PartialType(CreateRecipientGroupDto) { }
