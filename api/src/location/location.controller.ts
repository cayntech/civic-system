import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CheckPolicies, PoliciesGuard } from '../common/casl/guards/policy.guard';
import { BaseController } from '../common/controllers/base.controller';
import { ParseQuery } from '../common/decorators/parse-query.decorator';
import { User } from '../common/decorators/user.decorator';
import { PaginationQueryDto, PopulateDto } from '../common/dto/pagination-query.dto';
import { BulkDeleteDto } from '../common/dto/bulk-delete.dto';
import {
    CreateLocationPolicy,
    DeleteLocationPolicy,
    ReadLocationPolicy,
    UpdateLocationPolicy,
} from './policies/location.policy';
import { LocationService } from './location.service';
import { LocationDocument } from './schemas/location.schema';

@ApiTags('Locations')
@Controller('locations')
@UseGuards(JwtAuthGuard, PoliciesGuard)
export class LocationController extends BaseController<LocationDocument> {
    constructor(private readonly locationService: LocationService) {
        super(locationService, 'Location');
    }

    @Post()
    @CheckPolicies(CreateLocationPolicy)
    async create(@Body() createDto: any, @User() user: any) {
        return super.create(createDto, user);
    }

    @Get()
    @CheckPolicies(ReadLocationPolicy)
    async findAll(@ParseQuery() query: PaginationQueryDto, @User() user: any) {
        return super.findAll(query, user);
    }

    @Get(':id')
    @CheckPolicies(ReadLocationPolicy)
    async findOne(
        @Param('id') id: string,
        @ParseQuery() query: { populate?: PopulateDto[] },
    ) {
        return super.findOne(id, query);
    }

    @Patch(':id')
    @CheckPolicies(UpdateLocationPolicy)
    async update(
        @Param('id') id: string,
        @Body() updateDto: any,
    ) {
        return super.update(id, updateDto);
    }

    @Delete(':id')
    @CheckPolicies(DeleteLocationPolicy)
    async delete(@Param('id') id: string) {
        return super.delete(id);
    }

    @Delete('bulk/delete')
    @CheckPolicies(DeleteLocationPolicy)
    @ApiOperation({ summary: 'Delete multiple locations' })
    async bulkDelete(@Body() bulkDeleteDto: BulkDeleteDto) {
        const { ids } = bulkDeleteDto;
        const deletedIds: string[] = [];
        const notFoundIds: string[] = [];

        for (const id of ids) {
            try {
                await this.locationService.delete(id);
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
