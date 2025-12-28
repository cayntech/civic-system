import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { PaginationQueryDto } from '../dto/pagination-query.dto';

export const ParseQuery = createParamDecorator(
  (data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const query = request.query;

    // Initialize the structured query object with only sections that will be used
    let parsedQuery: Record<string, any> = {};

    // Helper function to set nested object value
    const setNestedValue = (obj: any, path: string[], value: any) => {
      let current = obj;
      for (let i = 0; i < path.length - 1; i++) {
        const key = path[i];
        if (!(key in current)) {
          // If the next key is a number, initialize as array, otherwise as object
          const nextKey = path[i + 1];
          if (!isNaN(Number(nextKey))) {
            if (!Array.isArray(current[key])) {
              current[key] = [];
            }
          } else {
            current[key] = {};
          }
        }
        current = current[key];
      }
      const lastKey = path[path.length - 1];
      current[lastKey] = !isNaN(value) && value !== '' ? Number(value) : value;
    };

    // Parse each query parameter
    Object.keys(query).forEach((key) => {
      // Check for nested parameters with any depth (e.g., options[populate][0][path])
      const matches = key.match(/^(\w+)(\[\w+\])+$/);
      if (matches) {
        // Extract all keys from the nested parameter
        const keys = key.match(/\w+/g);
        if (!keys) return;

        const [section, ...path] = keys;
        if (!parsedQuery[section]) {
          parsedQuery[section] = {};
        }

        // Set the nested value
        setNestedValue(parsedQuery[section], path, query[key]);
      } else {
        // Handle non-nested parameters
        if (key === 'limit' || key === 'page') {
          if (!parsedQuery.options) parsedQuery.options = {};
          parsedQuery.options[key] = !isNaN(query[key])
            ? Number(query[key])
            : query[key];
        } else if (key === 'keyword' || key === 'fields') {
          if (!parsedQuery.search) parsedQuery.search = {};
          parsedQuery.search[key] = query[key];
        } else {
          if (!parsedQuery.query) parsedQuery.query = {};
          parsedQuery.query[key] = query[key];
        }
      }
    });

    // Convert numeric object keys to arrays
    const convertNumericKeysToArray = (
      obj: Record<string, any>,
    ): Record<string, any> => {
      if (!obj || typeof obj !== 'object') return obj;

      Object.keys(obj).forEach((key) => {
        if (obj[key] && typeof obj[key] === 'object') {
          // Check if object has only numeric keys
          const keys = Object.keys(obj[key]);
          if (keys.length > 0 && keys.every((k) => !isNaN(Number(k)))) {
            // Convert to array
            const arr: any[] = [];
            keys
              .sort((a, b) => Number(a) - Number(b))
              .forEach((k) => {
                arr.push(convertNumericKeysToArray(obj[key][k]));
              });
            obj[key] = arr;
          } else {
            obj[key] = convertNumericKeysToArray(obj[key]);
          }
        }
      });
      return obj;
    };

    // Convert numeric keys to arrays before removing empty sections
    parsedQuery = convertNumericKeysToArray(parsedQuery);

    // Remove empty sections
    Object.keys(parsedQuery).forEach((key) => {
      if (Object.keys(parsedQuery[key]).length === 0) {
        delete parsedQuery[key];
      }
    });

    // Transform to class instance
    return plainToInstance(PaginationQueryDto, parsedQuery, {
      enableImplicitConversion: true,
      excludeExtraneousValues: false,
    });
  },
);
