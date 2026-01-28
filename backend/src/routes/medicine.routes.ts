import { Router } from "express";
import { getAllMedicines, getMedicineById, getCategories } from "../controllers/medicine.controller";

const router = Router();

// Categories route must be before /:id to avoid route conflict
router.get("/categories", getCategories);
router.get("/", getAllMedicines);
router.get("/:id", getMedicineById);

export default router;
