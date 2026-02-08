import { IsArray, IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class GroupRecipientsDto {
    @ApiProperty({ type: [String], description: 'List of recipient IDs' })
    @IsNotEmpty()
    @IsArray()
    @IsString({ each: true })
    recipientIds: string[];
}
