import { IsDateString, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { RecipientSelectionDto } from './recipient-selection.dto';

export class ScheduleMessageDto extends RecipientSelectionDto {
    @ApiProperty({ example: '2026-02-22T10:00:00' })
    @IsNotEmpty()
    @IsDateString()
    scheduledAt: string;
}
