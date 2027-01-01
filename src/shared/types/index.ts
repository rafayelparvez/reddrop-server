import type { ObjectId } from "mongodb";
import type {
  BloodGroup,
  RequestStatus,
  UserRole,
  UserStatus,
} from "../constants/index.js";

export type { BloodGroup, RequestStatus, UserRole, UserStatus };

export interface ApiResponse<TData = unknown> {
  success: boolean;
  message: string;
  data?: TData;
}

export interface ApiSuccessResponse<TData = unknown> extends ApiResponse<TData> {
  success: true;
}

export interface ApiErrorResponse extends ApiResponse<never> {
  success: false;
  errors?: unknown[];
}

export interface ValidationErrorItem {
  field: string;
  message: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface PaginatedData<TItem> {
  items: TItem[];
  pagination: PaginationMeta;
}

export interface BaseDocument {
  _id: ObjectId;
  createdAt: Date;
  updatedAt: Date;
}
