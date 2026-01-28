import { Router } from "express";
import {
  getAllUsers,
  updateUserStatus,
  getAllMedicines,
  getAllOrders,
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  getDashboardStats,
} from "../controllers/admin.controller";
import { authMiddleware, roleMiddleware } from "../lib/auth";

const router = Router();

// All admin routes require authentication and admin role
router.use(authMiddleware, roleMiddleware(["ADMIN"]));

router.get("/stats", getDashboardStats);
router.get("/users", getAllUsers);
router.patch("/users/:id", updateUserStatus);
router.get("/medicines", getAllMedicines);
router.get("/orders", getAllOrders);
router.get("/categories", getCategories);
router.post("/categories", createCategory);
router.put("/categories/:id", updateCategory);
router.delete("/categories/:id", deleteCategory);

export default router;
