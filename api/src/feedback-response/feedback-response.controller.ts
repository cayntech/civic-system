import { Body, Controller, Delete, Get, Param, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CheckPolicies, PoliciesGuard } from '../common/casl/guards/policy.guard';
import { ParseQuery } from '../common/decorators/parse-query.decorator';
import { User } from '../common/decorators/user.decorator';
import { PaginationQueryDto, PopulateDto } from '../common/dto/pagination-query.dto';
import { BulkDeleteDto } from '../common/dto/bulk-delete.dto';
import { DeleteFeedbackResponsePolicy, ReadFeedbackResponsePolicy } from './policies/feedback-response.policy';
import { FeedbackResponseService } from './feedback-response.service';

@ApiTags('Feedback Responses')
@Controller('feedback-responses')
@UseGuards(JwtAuthGuard, PoliciesGuard)
export class FeedbackResponseController {
    constructor(private readonly feedbackResponseService: FeedbackResponseService) { }

    @Get()
    @CheckPolicies(ReadFeedbackResponsePolicy)
    @ApiOperation({ summary: 'Get all feedback responses with pagination' })
    async findAll(@ParseQuery() query: PaginationQueryDto, @User() user: any) {
        return this.feedbackResponseService.findAll(query, user);
    }

    @Get('search')
    @CheckPolicies(ReadFeedbackResponsePolicy)
    @ApiOperation({ summary: 'Search feedback responses' })
    async search(@ParseQuery() query: PaginationQueryDto, @User() user: any) {
        const searchParams = {
            keyword: query.search?.keyword || '',
            fields: query.search?.fields || [],
            limit: query.options?.limit,
        };
        return this.feedbackResponseService.search(searchParams, user);
    }

    @Get(':id')
    @CheckPolicies(ReadFeedbackResponsePolicy)
    @ApiOperation({ summary: 'Get a feedback response by id' })
    async findOne(
        @Param('id') id: string,
        @ParseQuery() query: { populate?: PopulateDto[] },
    ) {
        return this.feedbackResponseService.findOne(id, query?.populate);
    }

    @Delete('bulk/delete')
    @CheckPolicies(DeleteFeedbackResponsePolicy)
    @ApiOperation({ summary: 'Delete multiple feedback responses' })
    async bulkDelete(@Body() bulkDeleteDto: BulkDeleteDto) {
        const { ids } = bulkDeleteDto;
        const deletedIds: string[] = [];
        const notFoundIds: string[] = [];

        for (const id of ids) {
            try {
                await this.feedbackResponseService.delete(id);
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
