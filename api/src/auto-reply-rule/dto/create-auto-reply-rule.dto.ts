import { IsBoolean, IsMongoId, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateAutoReplyRuleDto {
    @ApiProperty({ example: '507f1f77bcf86cd799439011' })
    @IsNotEmpty()
    @IsMongoId()
    smsMessage: string;

    @ApiProperty({ example: 'YES' })
    @IsNotEmpty()
    @IsString()
    userFeedback: string;

    @ApiProperty({ example: 'Thank you for your response!' })
    @IsNotEmpty()
    @IsString()
    replyMessage: string;

    @ApiProperty({ required: false, default: true })
    @IsOptional()
    @IsBoolean()
    isActive?: boolean;
}
