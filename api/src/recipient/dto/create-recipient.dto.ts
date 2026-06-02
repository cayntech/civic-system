import { IsBoolean, IsDateString, IsMongoId, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateRecipientDto {
    @ApiProperty({ required: false })
    @IsOptional()
    @IsString()
    name?: string;

    @ApiProperty()
    @IsNotEmpty()
    @IsString()
    phoneNumber: string;

    @ApiProperty({ required: false })
    @IsOptional()
    @IsMongoId()
    location?: string;

    @ApiProperty({ required: false })
    @IsOptional()
    @IsString()
    gender?: string;

    @ApiProperty({ required: false, default: 'so' })
    @IsOptional()
    @IsString()
    languageCode?: string;

    @ApiProperty({ required: false, default: true })
    @IsOptional()
    @IsBoolean()
    optInStatus?: boolean;

    @ApiProperty({ required: false, default: true })
    @IsOptional()
    @IsBoolean()
    isActive?: boolean;

    @ApiProperty({ required: false })
    @IsOptional()
    @IsDateString()
    registeredAt?: Date;
}
