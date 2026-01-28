import { Router } from "express";
import {
  createOrder,
  getMyOrders,
  getOrderById,
} from "../controllers/order.controller";
import { authMiddleware } from "../lib/auth";

const router = Router();

// Apply auth middleware to all routes
router.use(authMiddleware);

// GET /orders must be before GET /orders/:id
router.post("/", createOrder);
router.get("/", getMyOrders);
router.get("/:id", getOrderById);

export default router;
