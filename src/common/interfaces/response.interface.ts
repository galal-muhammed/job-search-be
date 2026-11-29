import { PaginationMeta } from './pagination.interface.js';

export interface Response<T> {
  statusCode: number;
  message: string;
  data: T;
  meta?: PaginationMeta;
}
