import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ArrayMinSize, IsArray, IsMongoId, IsOptional } from 'class-validator';
import { RecipientSelectionDto } from './recipient-selection.dto';

export class TriggerMultipleMessagesDto extends RecipientSelectionDto {
    @ApiProperty({
        type: [String],
        description: 'Saved message ids to trigger with the same recipient selection',
    })
    @IsArray()
    @ArrayMinSize(1)
    @IsMongoId({ each: true })
    messageIds: string[];

    @ApiPropertyOptional({
        description: 'When set, each message is sent to this one recipient (single-recipient mode)',
    })
    @IsOptional()
    @IsMongoId()
    recipientId?: string;
}
