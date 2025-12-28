/* eslint-disable prettier/prettier */
import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
  ApiQuery,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import {
  CheckPolicies,
  PoliciesGuard,
} from '../common/casl/guards/policy.guard';
import { Public } from '../auth/constants';
import { GlobalSearchService } from './global-search.service';
import { GlobalSearchDto, EntitySearchDto } from './dto/global-search.dto';
import type { EntityType } from './types/global-search.types';

@ApiTags('Global Search')
@Controller('search')
@UseGuards(JwtAuthGuard, PoliciesGuard)
@ApiBearerAuth()
export class GlobalSearchController {
  constructor(private readonly globalSearchService: GlobalSearchService) {}

  @Post()
  @Public()
  @ApiOperation({ summary: 'Global search across all entities' })
  @HttpCode(HttpStatus.OK)
  async search(@Body() searchDto: GlobalSearchDto) {
    return this.globalSearchService.search(
      searchDto.q,
      searchDto.limit_per_type,
    );
  }

  @Get()
  @Public()
  @ApiOperation({ summary: 'Global search across all entities (GET method)' })
  @ApiQuery({ name: 'q', description: 'Search query', example: 'mathematics' })
  @ApiQuery({
    name: 'limit_per_type',
    description: 'Limit per entity type',
    required: false,
    example: 10,
  })
  @HttpCode(HttpStatus.OK)
  async searchGet(
    @Query('q') query: string,
    @Query('limit_per_type') limitPerType?: number,
  ) {
    return this.globalSearchService.search(query, limitPerType);
  }

  @Get(':entityType')
  @Public()
  @ApiOperation({ summary: 'Search specific entity type' })
  @ApiQuery({ name: 'q', description: 'Search query', example: 'mathematics' })
  @ApiQuery({
    name: 'page',
    description: 'Page number',
    required: false,
    example: 1,
  })
  @ApiQuery({
    name: 'per_page',
    description: 'Items per page',
    required: false,
    example: 15,
  })
  @HttpCode(HttpStatus.OK)
  async searchEntityType(
    @Param('entityType') entityType: EntityType,
    @Query('q') query: string,
    @Query('page') page?: number,
    @Query('per_page') perPage?: number,
  ) {
    return this.globalSearchService.searchEntityType(
      entityType,
      query,
      page || 1,
      perPage || 15,
    );
  }

  @Post(':entityType')
  @Public()
  @ApiOperation({ summary: 'Search specific entity type (POST method)' })
  @HttpCode(HttpStatus.OK)
  async searchEntityTypePost(
    @Param('entityType') entityType: EntityType,
    @Body() searchDto: EntitySearchDto,
  ) {
    return this.globalSearchService.searchEntityType(
      entityType,
      searchDto.q,
      searchDto.page || 1,
      searchDto.per_page || 15,
    );
  }
}
