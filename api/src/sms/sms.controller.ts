import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import {
  CheckPolicies,
  PoliciesGuard,
} from '../common/casl/guards/policy.guard';
import { ParseQuery } from '../common/decorators/parse-query.decorator';
import { User } from '../common/decorators/user.decorator';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { UpdateSmsProviderDto } from './dto/update-sms-provider.dto';
import { SendSmsDto, HormuudApiType } from './dto/send-sms.dto';
import { SendBulkSmsDto } from './dto/send-bulk-sms.dto';
import { SmsService } from './sms.service';
import {
  ReadSmsProviderPolicy,
  UpdateSmsProviderPolicy,
} from './policies/sms-provider.policy';

@ApiTags('SMS Providers')
@Controller('sms-providers')
@UseGuards(JwtAuthGuard, PoliciesGuard)
export class SmsController {
  constructor(private readonly smsService: SmsService) { }

  @Get('')
  @ApiOperation({ summary: 'Get all SMS providers' })
  @CheckPolicies(ReadSmsProviderPolicy)
  async findAll(@ParseQuery() query: PaginationQueryDto) {
    return this.smsService.findAll(query);
  }

  @Get('active')
  @ApiOperation({ summary: 'Get all active SMS providers' })
  @CheckPolicies(ReadSmsProviderPolicy)
  async getActiveSmsProviders() {
    return this.smsService.getActiveSmsProviders();
  }

  @Get('list')
  @ApiOperation({ summary: 'List SMS providers' })
  @CheckPolicies(ReadSmsProviderPolicy)
  async listSmsProviders() {
    return this.smsService.listSmsProviders();
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update SMS provider' })
  @CheckPolicies(UpdateSmsProviderPolicy)
  async update(
    @Param('id') id: string,
    @Body() updateSmsProviderDto: UpdateSmsProviderDto,
  ) {
    return this.smsService.updateSmsProvider(id, updateSmsProviderDto);
  }

  @Post('send')
  @ApiOperation({ summary: 'Send SMS to phone number' })
  @CheckPolicies(ReadSmsProviderPolicy)
  async sendSms(@Body() sendSmsDto: SendSmsDto) {
    return this.smsService.sendSms(sendSmsDto);
  }

  @Post('bulk-send')
  @ApiOperation({ summary: 'Send bulk SMS to multiple phone numbers' })
  @CheckPolicies(ReadSmsProviderPolicy)
  async sendBulkSms(@Body() sendBulkSmsDto: SendBulkSmsDto) {
    return this.smsService.sendBulkSms(sendBulkSmsDto);
  }

  @Get('delivery-status/:messageId')
  @ApiOperation({ summary: 'Get delivery status of an SMS' })
  @CheckPolicies(ReadSmsProviderPolicy)
  async getDeliveryStatus(
    @Param('messageId') messageId: string,
    @Query('type') type: 'post' | 'get' = 'post',
  ) {
    return this.smsService.getDeliveryStatus(messageId, type);
  }
}
