/* eslint-disable prettier/prettier */
import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsMongoId } from 'class-validator';

export class BulkDeleteDto {
    @ApiProperty({
        description: 'Array of IDs to delete',
        type: [String],
        example: ['507f1f77bcf86cd799439011', '507f1f77bcf86cd799439012'],
    })
    @IsArray()
    @IsMongoId({ each: true })
    ids: string[];
}
