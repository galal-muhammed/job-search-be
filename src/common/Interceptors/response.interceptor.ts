import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { map, Observable } from 'rxjs';
import { Reflector } from '@nestjs/core';
import { Response } from '../interfaces/response.interface.js';
import { isPaginatedResult } from '../interfaces/pagination.interface.js';

@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<T, Response<T>> {
  constructor(private readonly reflector: Reflector) {}

  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<Response<T>> {
    const response = context.switchToHttp().getResponse();

    return next.handle().pipe(
      map((data) => {
        const statusCode = response.statusCode;
        if (statusCode >= 200 && statusCode < 300) {
          const message =
            this.reflector.get<string>(
              'response_message',
              context.getHandler(),
            ) || 'Success';

          if (isPaginatedResult(data)) {
            return {
              statusCode,
              message,
              data: data.data,
              meta: data.meta,
            };
          }

          return {
            statusCode: statusCode,
            message,
            data,
          };
        }

        return data;
      }),
    );
  }
}
