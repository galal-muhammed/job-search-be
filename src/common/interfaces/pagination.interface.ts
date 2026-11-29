export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginationResult<T> {
  data: T[];
  meta: PaginationMeta;
}

import { PaginationDto } from '../dto/pagination.dto.js';

export const normalizePagination = (
  dto: PaginationDto,
): { page: number; limit: number } => ({
  page: dto.page ?? 1,
  limit: dto.limit ?? 10,
});

export const buildPaginationMeta = (
  page: number,
  limit: number,
  total: number,
): PaginationMeta => ({
  page,
  limit,
  total,
  totalPages: Math.ceil(total / limit),
});

export function isPaginatedResult(
  data: unknown,
): data is PaginationResult<unknown> {
  return (
    typeof data === 'object' &&
    data !== null &&
    'data' in data &&
    'meta' in data &&
    Array.isArray((data as PaginationResult<unknown>).data) &&
    typeof (data as PaginationResult<unknown>).meta === 'object' &&
    (data as PaginationResult<unknown>).meta !== null
  );
}
