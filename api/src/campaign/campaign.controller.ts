import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CheckPolicies, PoliciesGuard } from '../common/casl/guards/policy.guard';
import { BaseController } from '../common/controllers/base.controller';
import { ParseQuery } from '../common/decorators/parse-query.decorator';
import { User } from '../common/decorators/user.decorator';
import { PaginationQueryDto, PopulateDto } from '../common/dto/pagination-query.dto';
import { BulkDeleteDto } from '../common/dto/bulk-delete.dto';
import { CampaignService } from './campaign.service';
import { CreateCampaignDto } from './dto/create-campaign.dto';
import { UpdateCampaignDto } from './dto/update-campaign.dto';
import {
    CreateCampaignPolicy,
    DeleteCampaignPolicy,
    ReadCampaignPolicy,
    UpdateCampaignPolicy,
} from './policies/campaign.policy';
import { CampaignDocument } from './schemas/campaign.schema';

@ApiTags('Campaigns')
@Controller('campaigns')
@UseGuards(JwtAuthGuard, PoliciesGuard)
export class CampaignController extends BaseController<CampaignDocument> {
    constructor(private readonly campaignService: CampaignService) {
        super(campaignService, 'Campaign');
    }

    @Post()
    @CheckPolicies(CreateCampaignPolicy)
    async create(@Body() createCampaignDto: CreateCampaignDto, @User() user: any) {
        return super.create(createCampaignDto, user);
    }

    @Get()
    @CheckPolicies(ReadCampaignPolicy)
    async findAll(@ParseQuery() query: PaginationQueryDto, @User() user: any) {
        return super.findAll(query, user);
    }

    @Get('search')
    @CheckPolicies(ReadCampaignPolicy)
    async search(@ParseQuery() query: PaginationQueryDto, @User() user: any) {
        return super.search(query, user);
    }

    @Get(':id')
    @CheckPolicies(ReadCampaignPolicy)
    async findOne(
        @Param('id') id: string,
        @ParseQuery() query: { populate?: PopulateDto[] },
    ) {
        return super.findOne(id, query);
    }

    @Patch(':id')
    @CheckPolicies(UpdateCampaignPolicy)
    async update(
        @Param('id') id: string,
        @Body() updateCampaignDto: UpdateCampaignDto,
    ) {
        return super.update(id, updateCampaignDto);
    }

    @Delete(':id')
    @CheckPolicies(DeleteCampaignPolicy)
    async delete(@Param('id') id: string) {
        return super.delete(id);
    }

    @Delete()
    @CheckPolicies(DeleteCampaignPolicy)
    async deleteMany(@Body('filter') filter: Record<string, any>) {
        return super.deleteMany(filter);
    }

    @Delete('bulk/delete')
    @CheckPolicies(DeleteCampaignPolicy)
    @ApiOperation({ summary: 'Delete multiple campaigns' })
    async bulkDelete(@Body() bulkDeleteDto: BulkDeleteDto) {
        const { ids } = bulkDeleteDto;
        const deletedIds: string[] = [];
        const notFoundIds: string[] = [];

        for (const id of ids) {
            try {
                await this.campaignService.delete(id);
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
}
