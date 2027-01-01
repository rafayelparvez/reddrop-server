import type { RequestHandler } from "express";
import { getAuthenticatedUser } from "../../middleware/auth.js";
import { sendSuccess } from "../../shared/utils/api-response.js";
import { toObjectId } from "../../shared/utils/object-id.js";
import * as userService from "./user.service.js";
import { parseListUsersQuery } from "./user.validation.js";

export const getMe: RequestHandler = async (req, res) => {
  const profile = await userService.getMe(getAuthenticatedUser(req).authId);
  sendSuccess(res, "Profile fetched", profile);
};

export const updateMe: RequestHandler = async (req, res) => {
  const profile = await userService.updateMe(getAuthenticatedUser(req).authId, req.body);
  sendSuccess(res, "Profile updated", profile);
};

export const listUsers: RequestHandler = async (req, res) => {
  const query = parseListUsersQuery(req.query);
  const result = await userService.listUsers(query);
  sendSuccess(res, "Users fetched", result);
};

export const updateStatus: RequestHandler = async (req, res) => {
  const profile = await userService.updateUserStatus(
    getAuthenticatedUser(req),
    toObjectId(req.params.id),
    req.body,
  );
  sendSuccess(res, "User status updated", profile);
};

export const updateRole: RequestHandler = async (req, res) => {
  const profile = await userService.updateUserRole(
    getAuthenticatedUser(req),
    toObjectId(req.params.id),
    req.body,
  );
  sendSuccess(res, "User role updated", profile);
};
