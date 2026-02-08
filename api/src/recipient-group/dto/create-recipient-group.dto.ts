import { IsBoolean, IsMongoId, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateRecipientGroupDto {
    @ApiProperty({ example: 'Youth', description: 'The name of the group' })
    @IsNotEmpty()
    @IsString()
    name: string;

    @ApiProperty({ required: false, example: 'Youth members of the community' })
    @IsOptional()
    @IsString()
    description?: string;

    @ApiProperty({ required: false, type: [String] })
    @IsOptional()
    @IsMongoId({ each: true })
    recipients?: string[];

    @ApiProperty({ required: false, default: true })
    @IsOptional()
    @IsBoolean()
    isActive?: boolean;
}
