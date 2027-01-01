import type { RequestHandler } from "express";
import { getAuthenticatedUser } from "../../middleware/auth.js";
import { sendSuccess } from "../../shared/utils/api-response.js";
import { toObjectId } from "../../shared/utils/object-id.js";
import * as donationService from "./donation.service.js";
import { parseDonationListQuery } from "./donation.validation.js";

export const listPublic: RequestHandler = async (req, res) => {
  const result = await donationService.listPublicDonations(req.query);
  sendSuccess(res, "Pending donation requests fetched", result);
};

export const listMyRequests: RequestHandler = async (req, res) => {
  const query = parseDonationListQuery(req.query);
  const result = await donationService.listMyRequests(getAuthenticatedUser(req), query);
  sendSuccess(res, "Your donation requests fetched", result);
};

export const create: RequestHandler = async (req, res) => {
  const donation = await donationService.createDonation(getAuthenticatedUser(req), req.body);
  sendSuccess(res, "Donation request created", donation, 201);
};

export const getById: RequestHandler = async (req, res) => {
  const donation = await donationService.getDonationForUser(
    getAuthenticatedUser(req),
    toObjectId(req.params.id),
  );
  sendSuccess(res, "Donation request fetched", donation);
};

export const update: RequestHandler = async (req, res) => {
  const donation = await donationService.updateDonation(
    getAuthenticatedUser(req),
    toObjectId(req.params.id),
    req.body,
  );
  sendSuccess(res, "Donation request updated", donation);
};

export const remove: RequestHandler = async (req, res) => {
  await donationService.deleteDonation(getAuthenticatedUser(req), toObjectId(req.params.id));
  sendSuccess(res, "Donation request deleted");
};

export const accept: RequestHandler = async (req, res) => {
  const donation = await donationService.acceptDonation(
    getAuthenticatedUser(req),
    toObjectId(req.params.id),
  );
  sendSuccess(res, "Donation request accepted", donation);
};

export const updateStatus: RequestHandler = async (req, res) => {
  const donation = await donationService.updateDonationStatus(
    getAuthenticatedUser(req),
    toObjectId(req.params.id),
    req.body,
  );
  sendSuccess(res, "Donation request status updated", donation);
};
