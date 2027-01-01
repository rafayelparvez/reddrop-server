import { Router } from "express";
import * as donorController from "./donor.controller.js";

export const donorRoutes = Router();

donorRoutes.get("/search", donorController.search);
