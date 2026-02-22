import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CheckPolicies, PoliciesGuard } from '../common/casl/guards/policy.guard';
import { BaseController } from '../common/controllers/base.controller';
import { ParseQuery } from '../common/decorators/parse-query.decorator';
import { User } from '../common/decorators/user.decorator';
import { PaginationQueryDto, PopulateDto } from '../common/dto/pagination-query.dto';
import { BulkDeleteDto } from '../common/dto/bulk-delete.dto';
import { CreateRecipientGroupDto } from './dto/create-recipient-group.dto';
import { UpdateRecipientGroupDto } from './dto/update-recipient-group.dto';
import { GroupRecipientsDto } from './dto/group-recipients.dto';
import {
    CreateRecipientGroupPolicy,
    DeleteRecipientGroupPolicy,
    ReadRecipientGroupPolicy,
    UpdateRecipientGroupPolicy,
} from './policies/recipient-group.policy';
import { RecipientGroupService } from './recipient-group.service';
import { RecipientGroupDocument } from './schemas/recipient-group.schema';

@ApiTags('Recipient Groups')
@Controller('recipient-groups')
@UseGuards(JwtAuthGuard, PoliciesGuard)
export class RecipientGroupController extends BaseController<RecipientGroupDocument> {
    constructor(private readonly recipientGroupService: RecipientGroupService) {
        super(recipientGroupService, 'RecipientGroup');
    }

    @Post()
    @CheckPolicies(CreateRecipientGroupPolicy)
    async create(@Body() createDto: CreateRecipientGroupDto, @User() user: any) {
        return super.create(createDto, user);
    }

    @Get()
    @CheckPolicies(ReadRecipientGroupPolicy)
    async findAll(@ParseQuery() query: PaginationQueryDto, @User() user: any) {
        return super.findAll(query, user);
    }

    @Get('search')
    @CheckPolicies(ReadRecipientGroupPolicy)
    async search(@ParseQuery() query: PaginationQueryDto, @User() user: any) {
        return super.search(query, user);
    }

    @Get(':id')
    @CheckPolicies(ReadRecipientGroupPolicy)
    async findOne(
        @Param('id') id: string,
        @ParseQuery() query: { populate?: PopulateDto[] },
    ) {
        return super.findOne(id, query);
    }

    @Patch(':id')
    @CheckPolicies(UpdateRecipientGroupPolicy)
    async update(
        @Param('id') id: string,
        @Body() updateDto: UpdateRecipientGroupDto,
    ) {
        return super.update(id, updateDto);
    }

    @Delete(':id')
    @CheckPolicies(DeleteRecipientGroupPolicy)
    async delete(@Param('id') id: string) {
        return super.delete(id);
    }

    @Delete()
    @CheckPolicies(DeleteRecipientGroupPolicy)
    async deleteMany(@Body('filter') filter: Record<string, any>) {
        return super.deleteMany(filter);
    }

    @Delete('bulk/delete')
    @CheckPolicies(DeleteRecipientGroupPolicy)
    @ApiOperation({ summary: 'Delete multiple recipient groups' })
    async bulkDelete(@Body() bulkDeleteDto: BulkDeleteDto) {
        const { ids } = bulkDeleteDto;
        const deletedIds: string[] = [];
        const notFoundIds: string[] = [];

        for (const id of ids) {
            try {
                await this.recipientGroupService.delete(id);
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

    @ApiOperation({ summary: 'Toggle recipient group active status' })
    @Patch(':id/toggle-status')
    @CheckPolicies(UpdateRecipientGroupPolicy)
    async toggleStatus(@Param('id') id: string) {
        const group = await this.recipientGroupService.findOne(id);
        return this.recipientGroupService.update(id, { isActive: !group.isActive } as any);
    }

    @ApiOperation({ summary: 'Add recipients to a group' })
    @Post(':id/recipients')
    @CheckPolicies(UpdateRecipientGroupPolicy)
    async addRecipients(
        @Param('id') id: string,
        @Body() groupRecipientsDto: GroupRecipientsDto,
    ) {
        return this.recipientGroupService.addRecipients(id, groupRecipientsDto.recipients);
    }

    @ApiOperation({ summary: 'Remove recipients from a group' })
    @Delete(':id/recipients')
    @CheckPolicies(UpdateRecipientGroupPolicy)
    async removeRecipients(
        @Param('id') id: string,
        @Body() groupRecipientsDto: GroupRecipientsDto,
    ) {
        return this.recipientGroupService.removeRecipients(id, groupRecipientsDto.recipients);
    }
}
