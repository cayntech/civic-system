/* eslint-disable prettier/prettier */
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Types } from 'mongoose';
import { User } from '../user/schemas/user.schema';
import {
  SearchableEntityConfig,
  GlobalSearchItem,
  GlobalSearchResponse,
  EntitySearchResponse,
  EntityType,
} from './types/global-search.types';

@Injectable()
export class GlobalSearchService {
  private searchableEntities!: Partial<Record<EntityType, SearchableEntityConfig>>;

  constructor(
    @InjectModel(User.name) private userModel: Model<User>,
  ) {
    // Initialize searchable entities after constructor
    this.initializeSearchableEntities();
  }

  private initializeSearchableEntities(): void {
    this.searchableEntities = {
      user: {
        model: this.userModel,
        searchableFields: ['firstName', 'lastName', 'email'],
        relationships: ['role'],
        titleField: 'firstName',
        descriptionField: 'email',
        resource: 'User',
        action: ['read', 'create', 'update', 'delete'],
      },

    };
  }

  async search(
    query: string,
    limitPerType: number = 10,
  ): Promise<GlobalSearchResponse> {
    const cacheKey = `global_search:${query}:${limitPerType}`;



    const results: Record<string, GlobalSearchItem[]> = {};
    const totalPerCategory: Record<string, number> = {};

    // Search each entity type
    for (const [entityType, config] of Object.entries(
      this.searchableEntities,
    )) {
      const entityResults = await this.searchEntity(
        entityType as EntityType,
        query,
        limitPerType,
        config,
      );

      results[entityType] = entityResults.items;
      totalPerCategory[entityType] = entityResults.total;
    }

    const totalResults = Object.values(totalPerCategory).reduce(
      (sum, count) => sum + count,
      0,
    );

    const response: GlobalSearchResponse = {
      total_results: totalResults,
      results,
      total_per_category: totalPerCategory,
      query,
    };


    return response;
  }

  async searchEntityType(
    entityType: EntityType,
    query: string,
    page: number = 1,
    perPage: number = 15,
  ): Promise<EntitySearchResponse> {
    const config = this.searchableEntities[entityType];
    if (!config) {
      throw new Error(`Invalid entity type: ${entityType}`);
    }


    const skip = (page - 1) * perPage;

    // Build search query
    const searchQuery = this.buildSearchQuery(config.searchableFields, query);

    // Get total count
    const total = await config.model.countDocuments(searchQuery);

    // Get paginated results
    let queryBuilder = config.model.find(searchQuery);

    // Add relationships
    if (config.relationships.length > 0) {
      queryBuilder = queryBuilder.populate(config.relationships);
    }

    const items = await queryBuilder
      .skip(skip)
      .limit(perPage)
      .sort({ createdAt: -1 })
      .lean()
      .exec();

    // Transform results
    const transformedItems = items.map((item: any) =>
      this.transformSearchResult(item, entityType, config),
    );

    const lastPage = Math.ceil(total / perPage);
    const hasNextPage = page < lastPage;
    const hasPrevPage = page > 1;

    const response: EntitySearchResponse = {
      data: transformedItems,
      meta: {
        current_page: page,
        last_page: lastPage,
        per_page: perPage,
        total,
        next_page_url: hasNextPage ? `?page=${page + 1}` : null,
        prev_page_url: hasPrevPage ? `?page=${page - 1}` : null,
      },
    };

    return response;
  }

  private async searchEntity(
    entityType: EntityType,
    query: string,
    limit: number,
    config: SearchableEntityConfig,
  ): Promise<{ items: GlobalSearchItem[]; total: number }> {
    const searchQuery = this.buildSearchQuery(config.searchableFields, query);

    // Get total count
    const total = await config.model.countDocuments(searchQuery);

    // Get limited results
    let queryBuilder = config.model.find(searchQuery);

    // Add relationships
    if (config.relationships.length > 0) {
      queryBuilder = queryBuilder.populate(config.relationships);
    }

    const items = await queryBuilder
      .limit(limit)
      .sort({ createdAt: -1 })
      .lean()
      .exec();

    // Transform results
    const transformedItems = items.map((item: any) =>
      this.transformSearchResult(item, entityType, config),
    );

    return { items: transformedItems, total };
  }

  private buildSearchQuery(
    searchableFields: string[],
    query: string,
  ): Record<string, any> {
    return {
      $or: searchableFields.map((field) => ({
        [field]: { $regex: query, $options: 'i' },
      })),
    };
  }

  private transformSearchResult(
    item: any,
    entityType: EntityType,
    config: SearchableEntityConfig,
  ): GlobalSearchItem {
    return {
      id: item._id?.toString() || item.id,
      type: entityType,
      title: item[config.titleField] || 'Untitled',
      description: item[config.descriptionField] || '',
      url: this.generateUrl(entityType, item),
      created_at: item.createdAt?.toISOString(),
      additional_data: this.getAdditionalData(entityType, item),
    };
  }

  private generateUrl(entityType: EntityType, item: any): string {
    const baseUrl = `/${entityType}`;
    const id = item._id?.toString() || item.id;
    return `${baseUrl}?view=${id}`;
  }

  private getAdditionalData(
    entityType: EntityType,
    item: any,
  ): Record<string, any> {
    // Only handling 'user' entity type
    return {
      role: item.role?.name,
      email: item.email,
      status: item.status,
      userType: item.userType,
    };
  }
}
