import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CheckPolicies, PoliciesGuard } from '../common/casl/guards/policy.guard';
import { BaseController } from '../common/controllers/base.controller';
import { ParseQuery } from '../common/decorators/parse-query.decorator';
import { User } from '../common/decorators/user.decorator';
import { PaginationQueryDto, PopulateDto } from '../common/dto/pagination-query.dto';
import { BulkDeleteDto } from '../common/dto/bulk-delete.dto';
import { CreateAutoReplyRuleDto } from './dto/create-auto-reply-rule.dto';
import { UpdateAutoReplyRuleDto } from './dto/update-auto-reply-rule.dto';
import {
    CreateAutoReplyRulePolicy,
    DeleteAutoReplyRulePolicy,
    ReadAutoReplyRulePolicy,
    UpdateAutoReplyRulePolicy,
} from './policies/auto-reply-rule.policy';
import { AutoReplyRuleService } from './auto-reply-rule.service';
import { AutoReplyRuleDocument } from './schemas/auto-reply-rule.schema';

@ApiTags('Auto Reply Rules')
@Controller('auto-reply-rules')
@UseGuards(JwtAuthGuard, PoliciesGuard)
export class AutoReplyRuleController extends BaseController<AutoReplyRuleDocument> {
    constructor(private readonly autoReplyRuleService: AutoReplyRuleService) {
        super(autoReplyRuleService, 'AutoReplyRule');
    }

    @Post()
    @CheckPolicies(CreateAutoReplyRulePolicy)
    async create(@Body() createDto: CreateAutoReplyRuleDto, @User() user: any) {
        return super.create(createDto, user);
    }

    @Get()
    @CheckPolicies(ReadAutoReplyRulePolicy)
    async findAll(@ParseQuery() query: PaginationQueryDto, @User() user: any) {
        return super.findAll(query, user);
    }

    @Get(':id')
    @CheckPolicies(ReadAutoReplyRulePolicy)
    async findOne(
        @Param('id') id: string,
        @ParseQuery() query: { populate?: PopulateDto[] },
    ) {
        return super.findOne(id, query);
    }

    @Patch(':id')
    @CheckPolicies(UpdateAutoReplyRulePolicy)
    async update(
        @Param('id') id: string,
        @Body() updateDto: UpdateAutoReplyRuleDto,
    ) {
        return super.update(id, updateDto);
    }

    @Delete(':id')
    @CheckPolicies(DeleteAutoReplyRulePolicy)
    async delete(@Param('id') id: string) {
        return super.delete(id);
    }

    @Delete('bulk/delete')
    @CheckPolicies(DeleteAutoReplyRulePolicy)
    @ApiOperation({ summary: 'Delete multiple auto-reply rules' })
    async bulkDelete(@Body() bulkDeleteDto: BulkDeleteDto) {
        const { ids } = bulkDeleteDto;
        const deletedIds: string[] = [];
        const notFoundIds: string[] = [];

        for (const id of ids) {
            try {
                await this.autoReplyRuleService.delete(id);
                deletedIds.push(id);
            } catch (error) {
                if (error.message?.includes('not found')) {
                    notFoundIds.push(id);
                } else {
                    throw error;
                }
            }
        }

        return {
            deletedCount: deletedIds.length,
            deletedIds,
            notFoundIds,
        };
    }

    @ApiOperation({ summary: 'Toggle auto-reply rule active status' })
    @Patch(':id/toggle-status')
    @CheckPolicies(UpdateAutoReplyRulePolicy)
    async toggleStatus(@Param('id') id: string) {
        return this.autoReplyRuleService.toggleStatus(id);
    }
}
