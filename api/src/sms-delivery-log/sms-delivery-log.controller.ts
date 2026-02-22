import { Body, Controller, Delete, Get, Param, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CheckPolicies, PoliciesGuard } from '../common/casl/guards/policy.guard';
import { ParseQuery } from '../common/decorators/parse-query.decorator';
import { User } from '../common/decorators/user.decorator';
import { PaginationQueryDto, PopulateDto } from '../common/dto/pagination-query.dto';
import { BulkDeleteDto } from '../common/dto/bulk-delete.dto';
import { DeleteSmsDeliveryLogPolicy, ReadSmsDeliveryLogPolicy } from './policies/sms-delivery-log.policy';
import { SmsDeliveryLogService } from './sms-delivery-log.service';

@ApiTags('SMS Delivery Logs')
@Controller('sms-delivery-logs')
@UseGuards(JwtAuthGuard, PoliciesGuard)
export class SmsDeliveryLogController {
    constructor(private readonly smsDeliveryLogService: SmsDeliveryLogService) { }

    @Get()
    @CheckPolicies(ReadSmsDeliveryLogPolicy)
    @ApiOperation({ summary: 'Get all delivery logs with pagination' })
    async findAll(@ParseQuery() query: PaginationQueryDto, @User() user: any) {
        return this.smsDeliveryLogService.findAll(query, user);
    }

    @Get('search')
    @CheckPolicies(ReadSmsDeliveryLogPolicy)
    @ApiOperation({ summary: 'Search delivery logs' })
    async search(@ParseQuery() query: PaginationQueryDto, @User() user: any) {
        const searchParams = {
            keyword: query.search?.keyword || '',
            fields: query.search?.fields || [],
            limit: query.options?.limit,
        };
        return this.smsDeliveryLogService.search(searchParams, user);
    }

    @Get(':id')
    @CheckPolicies(ReadSmsDeliveryLogPolicy)
    @ApiOperation({ summary: 'Get a delivery log by id' })
    async findOne(
        @Param('id') id: string,
        @ParseQuery() query: { populate?: PopulateDto[] },
    ) {
        return this.smsDeliveryLogService.findOne(id, query?.populate);
    }

    @Delete('bulk/delete')
    @CheckPolicies(DeleteSmsDeliveryLogPolicy)
    @ApiOperation({ summary: 'Delete multiple delivery logs' })
    async bulkDelete(@Body() bulkDeleteDto: BulkDeleteDto) {
        const { ids } = bulkDeleteDto;
        const deletedIds: string[] = [];
        const notFoundIds: string[] = [];

        for (const id of ids) {
            try {
                await this.smsDeliveryLogService.delete(id);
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
