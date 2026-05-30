import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ArrayMinSize, IsArray, IsDateString, IsMongoId, IsNotEmpty, IsOptional } from 'class-validator';
import { RecipientSelectionDto } from './recipient-selection.dto';

export class ScheduleMultipleMessagesDto extends RecipientSelectionDto {
    @ApiProperty({
        type: [String],
        description: 'Saved message ids to schedule with the same recipient selection and time',
    })
    @IsArray()
    @ArrayMinSize(1)
    @IsMongoId({ each: true })
    messageIds: string[];

    @ApiProperty({ example: '2026-02-22T10:00:00' })
    @IsNotEmpty()
    @IsDateString()
    scheduledAt: string;

    @ApiPropertyOptional({
        description: 'When set, each message is scheduled for this one recipient',
    })
    @IsOptional()
    @IsMongoId()
    recipientId?: string;
}
