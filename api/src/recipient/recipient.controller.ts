import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CheckPolicies, PoliciesGuard } from '../common/casl/guards/policy.guard';
import { BaseController } from '../common/controllers/base.controller';
import { ParseQuery } from '../common/decorators/parse-query.decorator';
import { User } from '../common/decorators/user.decorator';
import { PaginationQueryDto, PopulateDto } from '../common/dto/pagination-query.dto';
import { CreateRecipientDto } from './dto/create-recipient.dto';
import { UpdateRecipientDto } from './dto/update-recipient.dto';
import {
    CreateRecipientPolicy,
    DeleteRecipientPolicy,
    ReadRecipientPolicy,
    UpdateRecipientPolicy,
} from './policies/recipient.policy';
import { RecipientService } from './recipient.service';
import { RecipientDocument } from './schemas/recipient.schema';

@ApiTags('Recipients')
@Controller('recipients')
@UseGuards(JwtAuthGuard, PoliciesGuard)
export class RecipientController extends BaseController<RecipientDocument> {
    constructor(private readonly recipientService: RecipientService) {
        super(recipientService, 'Recipient');
    }

    @Post()
    @CheckPolicies(CreateRecipientPolicy)
    async create(@Body() createRecipientDto: CreateRecipientDto, @User() user: any) {
        return super.create(createRecipientDto, user);
    }

    @Get()
    @CheckPolicies(ReadRecipientPolicy)
    async findAll(@ParseQuery() query: PaginationQueryDto, @User() user: any) {
        return super.findAll(query, user);
    }

    @Get('search')
    @CheckPolicies(ReadRecipientPolicy)
    async search(@ParseQuery() query: PaginationQueryDto, @User() user: any) {
        return super.search(query, user);
    }

    @Get(':id')
    @CheckPolicies(ReadRecipientPolicy)
    async findOne(
        @Param('id') id: string,
        @ParseQuery() query: { populate?: PopulateDto[] },
    ) {
        return super.findOne(id, query);
    }

    @Patch(':id')
    @CheckPolicies(UpdateRecipientPolicy)
    async update(
        @Param('id') id: string,
        @Body() updateRecipientDto: UpdateRecipientDto,
    ) {
        return super.update(id, updateRecipientDto);
    }

    @Delete(':id')
    @CheckPolicies(DeleteRecipientPolicy)
    async delete(@Param('id') id: string) {
        return super.delete(id);
    }

    @Delete()
    @CheckPolicies(DeleteRecipientPolicy)
    async deleteMany(@Body('filter') filter: Record<string, any>) {
        return super.deleteMany(filter);
    }

    @ApiOperation({ summary: 'Toggle recipient opt-in status' })
    @Patch(':id/toggle-opt-in')
    @CheckPolicies(UpdateRecipientPolicy)
    async toggleOptIn(@Param('id') id: string) {
        return this.recipientService.toggleOptInStatus(id);
    }

    @ApiOperation({ summary: 'Toggle recipient active status' })
    @Patch(':id/toggle-status')
    @CheckPolicies(UpdateRecipientPolicy)
    async toggleStatus(@Param('id') id: string) {
        return this.recipientService.toggleIsActive(id);
    }
}
