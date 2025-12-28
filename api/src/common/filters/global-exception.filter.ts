/* eslint-disable prettier/prettier */
import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import mongoose from 'mongoose';

interface ErrorResponse {
  statusCode: number;
  message: string | string[];
  error: string;
  path: string;
  timestamp: string;
  data?: Record<string, any>;
}

class MongoErrorHandler {
  static handleValidationError(
    exception: mongoose.Error.ValidationError,
    path: string,
  ): ErrorResponse {
    const errors = Object.values(exception.errors).map((err) =>
      err instanceof mongoose.Error.CastError
        ? `Invalid value for field "${err.path}"`
        : err.message,
    );

    return {
      statusCode: HttpStatus.BAD_REQUEST,
      message: errors,
      error: 'Validation Error',
      path,
      timestamp: new Date().toISOString(),
    };
  }

  static handleCastError(
    exception: mongoose.Error.CastError,
    path: string,
  ): ErrorResponse {
    return {
      statusCode: HttpStatus.BAD_REQUEST,
      message: [`Invalid ${exception.kind} for field "${exception.path}"`],
      error: 'Invalid Input',
      path,
      timestamp: new Date().toISOString(),
    };
  }

  static handleDuplicateKeyError(
    exception: mongoose.mongo.MongoServerError,
    path: string,
  ): ErrorResponse {
    let field = 'Field';
    let value = '';

    if ('keyValue' in exception && exception.keyValue) {
      field = Object.keys(exception.keyValue)[0];
      value = exception.keyValue[field];
    } else if (exception.message) {
      const fieldMatch = exception.message.match(/index:\s+([^\s]+)_\d+/);
      const valueMatch = exception.message.match(
        /dup key:\s*{.*?:\s*"?(.*?)"?\s*}/i,
      );

      if (fieldMatch) field = fieldMatch[1];
      if (valueMatch) value = valueMatch[1];
    }

    return {
      statusCode: HttpStatus.CONFLICT,
      message: [`The ${field} "${value}" is already taken`],
      error: 'Duplicate Entry',
      path,
      timestamp: new Date().toISOString(),
    };
  }

  static handleMongoServerError(
    exception: mongoose.mongo.MongoServerError,
    path: string,
  ): ErrorResponse {
    switch (exception.code) {
      case 11000:
        return this.handleDuplicateKeyError(exception, path);

      case 66:
        return {
          statusCode: HttpStatus.BAD_REQUEST,
          message: ['Attempted to modify an immutable field'],
          error: 'Invalid Operation',
          path,
          timestamp: new Date().toISOString(),
        };

      case 13:
        return {
          statusCode: HttpStatus.UNAUTHORIZED,
          message: ['Authentication failed'],
          error: 'Unauthorized',
          path,
          timestamp: new Date().toISOString(),
        };

      case 51:
        return {
          statusCode: HttpStatus.SERVICE_UNAVAILABLE,
          message: ['Database connection error'],
          error: 'Service Unavailable',
          path,
          timestamp: new Date().toISOString(),
        };

      default:
        console.error('MongoDB Error:', exception);
        return {
          statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
          message: ['An unexpected MongoDB error occurred'],
          error: 'Mongo Error',
          path,
          timestamp: new Date().toISOString(),
        };
    }
  }
}

class HttpErrorHandler {
  static handle(exception: unknown, path: string): ErrorResponse {
    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: string | string[] = 'Internal server error';
    let error = 'Internal Server Error';
    let data: Record<string, any> | undefined;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const res = exception.getResponse();

      if (typeof res === 'string') {
        message = res;
      } else if (typeof res === 'object' && res !== null) {
        const responseObj = res as Record<string, any>;
        message = responseObj.message || exception.message || message;
        error = responseObj.error || exception.name || error;
        data = responseObj.data;
      }
    } else if (exception instanceof Error) {
      message = exception.message;
      error = exception.name;
    } else if (typeof exception === 'string') {
      message = exception;
      error = 'Error';
    } else if (typeof exception === 'object' && exception !== null) {
      message = (exception as any).message || message;
      error = (exception as any).error || 'Unknown Error';
      data = (exception as any).data;
    }

    return {
      statusCode: status,
      message,
      error,
      path,
      timestamp: new Date().toISOString(),
      ...(data && { data }),
    };
  }
}

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const path = request.url as string;

    let errorResponse: ErrorResponse;

    if (exception instanceof mongoose.Error.ValidationError) {
      errorResponse = MongoErrorHandler.handleValidationError(exception, path);
    } else if (exception instanceof mongoose.Error.CastError) {
      errorResponse = MongoErrorHandler.handleCastError(exception, path);
    } else if (exception instanceof mongoose.mongo.MongoServerError) {
      errorResponse = MongoErrorHandler.handleMongoServerError(exception, path);
    } else {
      console.error('Unhandled Exception:', exception);
      errorResponse = HttpErrorHandler.handle(exception, path);
    }

    response.status(errorResponse.statusCode).send(errorResponse);
  }
}
