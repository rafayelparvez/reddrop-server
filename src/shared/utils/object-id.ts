import { ObjectId } from "mongodb";
import { BadRequestError } from "./app-error.js";

const OBJECT_ID_PATTERN = /^[0-9a-fA-F]{24}$/;

export function isValidObjectId(value: unknown): value is string | ObjectId {
  if (value instanceof ObjectId) return true;
  return typeof value === "string" && OBJECT_ID_PATTERN.test(value) && ObjectId.isValid(value);
}

export function toObjectId(value: unknown): ObjectId {
  if (value instanceof ObjectId) return value;
  if (!isValidObjectId(value)) throw new BadRequestError("Invalid ID format");
  return new ObjectId(value);
}
