/* eslint-disable prettier/prettier */
import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpStatus,
} from '@nestjs/common';
import { Error } from 'mongoose';
import type { Response } from 'express';

@Catch(Error.ValidationError)
export class MongooseValidationFilter implements ExceptionFilter {
  catch(exception: Error.ValidationError, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    const messages = Object.values(exception.errors).map((err) => {
      const field = err.path;
      const type = err.kind;
      return `${field} ${type === 'required' ? 'should not be empty' : 'is invalid'}`;
    });

    response.status(HttpStatus.BAD_REQUEST).send({
      message: messages,
      error: 'Bad Request',
      statusCode: 400,
    });
  }
}
