import {
  Controller,
  Body,
  Post,
  Put,
  Param,
  Patch,
  UseGuards,
  Get,
  Delete,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { MailService } from './mail.service';
import { MailConfigDocument } from './schemas/mail-config.schema';
import { CreateMailConfigDto } from './dto/create-mail-config.dto';
import { UpdateMailConfigDto } from './dto/update-mail-config.dto';
import { SendTestEmailDto } from './dto/send-test-email.dto';
import {
  PoliciesGuard,
  CheckPolicies,
} from '../common/casl/guards/policy.guard';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { User } from '../common/decorators/user.decorator';
import { ParseQuery } from '../common/decorators/parse-query.decorator';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { MailAction } from './enums/mail-actions.enum';
import {
  CreateMailConfigPolicy,
  ReadMailConfigPolicy,
  UpdateMailConfigPolicy,
  DeleteMailConfigPolicy,
} from './policies/mail-config.policy';

@ApiTags('Mail Config')
@Controller('mail-config')
@UseGuards(JwtAuthGuard, PoliciesGuard)
export class MailController {
  constructor(private readonly mailService: MailService) {}

  // Mail Config
  @Post()
  @ApiOperation({ summary: 'Create a new mail configuration' })
  @CheckPolicies(CreateMailConfigPolicy)
  async create(
    @Body() createMailConfigDto: CreateMailConfigDto,
    @User() user: any,
  ): Promise<MailConfigDocument> {
    return this.mailService.create(createMailConfigDto, user);
  }

  @Get()
  @ApiOperation({ summary: 'Get all mail configurations with pagination' })
  @CheckPolicies(ReadMailConfigPolicy)
  async findAll(@ParseQuery() query: PaginationQueryDto) {
    return this.mailService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a mail configuration by id' })
  @CheckPolicies(ReadMailConfigPolicy)
  async findOne(
    @Param('id') id: string,
    @ParseQuery() query: { populate?: any[] },
  ): Promise<MailConfigDocument> {
    return this.mailService.findOne(id, query?.populate);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a mail configuration' })
  @CheckPolicies(UpdateMailConfigPolicy)
  async update(
    @Param('id') id: string,
    @Body() updateMailConfigDto: UpdateMailConfigDto,
  ): Promise<MailConfigDocument> {
    return this.mailService.update(id, updateMailConfigDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a mail configuration' })
  @CheckPolicies(DeleteMailConfigPolicy)
  async delete(@Param('id') id: string): Promise<MailConfigDocument> {
    return this.mailService.delete(id);
  }

  @Post('test')
  @ApiOperation({ summary: 'Send a test email using a mail configuration' })
  @CheckPolicies(UpdateMailConfigPolicy)
  async sendTestEmail(@Body() sendTestEmailDto: SendTestEmailDto) {
    return this.mailService.sendTestEmail(sendTestEmailDto);
  }

  @Get('actions/all')
  @ApiOperation({ summary: 'Get all available email actions from enum' })
  @CheckPolicies(ReadMailConfigPolicy)
  async getAllEmailActions() {
    const actions = Object.values(MailAction).map((action) => ({
      key: action,
      value: action,
      label: action
        .replace(/_/g, ' ')
        .toLowerCase()
        .replace(/\b\w/g, (l) => l.toUpperCase()),
    }));

    // Format response to match mongoose-paginate-v2 structure
    return {
      docs: actions,
      totalDocs: actions.length,
      limit: actions.length,
      totalPages: 1,
      page: 1,
      pagingCounter: 1,
      hasPrevPage: false,
      hasNextPage: false,
      prevPage: null,
      nextPage: null,
    };
  }
}
