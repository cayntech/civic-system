import { IsDateString, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RescheduleSmsMessageDto {
    @ApiProperty({ example: '2026-02-25T13:57:28Z' })
    @IsNotEmpty()
    @IsDateString()
    scheduledAt: string;
}
