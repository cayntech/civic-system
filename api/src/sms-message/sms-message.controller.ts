import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CheckPolicies, PoliciesGuard } from '../common/casl/guards/policy.guard';
import { BaseController } from '../common/controllers/base.controller';
import { ParseQuery } from '../common/decorators/parse-query.decorator';
import { User } from '../common/decorators/user.decorator';
import { PaginationQueryDto, PopulateDto } from '../common/dto/pagination-query.dto';
import { CreateSmsMessageDto } from './dto/create-sms-message.dto';
import { UpdateSmsMessageDto } from './dto/update-sms-message.dto';
import { CreateMessageTargetDto } from './dto/message-target.dto';
import {
    CreateSmsMessagePolicy,
    DeleteSmsMessagePolicy,
    ReadSmsMessagePolicy,
    UpdateSmsMessagePolicy,
} from './policies/sms-message.policy';
import { SmsMessageService } from './sms-message.service';
import { SmsMessageDocument } from './schemas/sms-message.schema';

@ApiTags('SMS Messages')
@Controller('sms-messages')
@UseGuards(JwtAuthGuard, PoliciesGuard)
export class SmsMessageController extends BaseController<SmsMessageDocument> {
    constructor(private readonly smsMessageService: SmsMessageService) {
        super(smsMessageService, 'SmsMessage');
    }

    @Post()
    @CheckPolicies(CreateSmsMessagePolicy)
    async create(@Body() createDto: CreateSmsMessageDto, @User() user: any) {
        return super.create(createDto, user);
    }

    @Get()
    @CheckPolicies(ReadSmsMessagePolicy)
    async findAll(@ParseQuery() query: PaginationQueryDto, @User() user: any) {
        return super.findAll(query, user);
    }

    @Get(':id')
    @CheckPolicies(ReadSmsMessagePolicy)
    async findOne(
        @Param('id') id: string,
        @ParseQuery() query: { populate?: PopulateDto[] },
    ) {
        return super.findOne(id, query);
    }

    @Patch(':id')
    @CheckPolicies(UpdateSmsMessagePolicy)
    async update(
        @Param('id') id: string,
        @Body() updateDto: UpdateSmsMessageDto,
    ) {
        return super.update(id, updateDto);
    }

    @Delete(':id')
    @CheckPolicies(DeleteSmsMessagePolicy)
    async delete(@Param('id') id: string) {
        return super.delete(id);
    }

    // Target Management
    @ApiOperation({ summary: 'Add a targeting criteria to a message' })
    @Post(':id/targets')
    @CheckPolicies(UpdateSmsMessagePolicy)
    async addTarget(
        @Param('id') id: string,
        @Body() createTargetDto: CreateMessageTargetDto,
    ) {
        createTargetDto.smsMessage = id;
        return this.smsMessageService.addTarget(createTargetDto);
    }

    @ApiOperation({ summary: 'Get all targeting criteria for a message' })
    @Get(':id/targets')
    @CheckPolicies(ReadSmsMessagePolicy)
    async getTargets(@Param('id') id: string) {
        return this.smsMessageService.getTargets(id);
    }

    @ApiOperation({ summary: 'Remove a targeting criteria' })
    @Delete('targets/:targetId')
    @CheckPolicies(UpdateSmsMessagePolicy)
    async removeTarget(@Param('targetId') targetId: string) {
        return this.smsMessageService.removeTarget(targetId);
    }

    // Resolution
    @ApiOperation({ summary: 'Get unique recipients for a message based on all targets' })
    @Get(':id/recipients')
    @CheckPolicies(ReadSmsMessagePolicy)
    async getRecipients(@Param('id') id: string) {
        const phoneNumbers = await this.smsMessageService.resolveRecipients(id);
        return {
            count: phoneNumbers.length,
            recipients: phoneNumbers,
        };
    }

    @ApiOperation({ summary: 'Get unique recipient count for a message' })
    @Get(':id/recipients/count')
    @CheckPolicies(ReadSmsMessagePolicy)
    async getRecipientCount(@Param('id') id: string) {
        const count = await this.smsMessageService.getRecipientCount(id);
        return { count };
    }
}
