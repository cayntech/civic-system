import { IsArray, IsMongoId, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class GroupRecipientsDto {
    @ApiProperty({ type: [String], description: 'List of recipient IDs' })
    @IsNotEmpty()
    @IsArray()
    @IsMongoId({ each: true })
    recipients: string[];
}
