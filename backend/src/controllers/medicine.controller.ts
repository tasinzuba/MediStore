import { Response } from "express";
import { prisma } from "../index";
import { AuthRequest } from "../lib/auth";
import { successResponse, errorResponse, paginateQuery } from "../utils/helpers";

export const getAllMedicines = async (req: AuthRequest, res: Response) => {
  try {
    const { category, search, minPrice, maxPrice, page = 1, limit = 10 } = req.query;
    const { skip, take } = paginateQuery(page, limit);

    const where: any = {};

    if (search) {
      where.OR = [
        { name: { contains: String(search), mode: "insensitive" } },
        { description: { contains: String(search), mode: "insensitive" } },
      ];
    }

    if (category) {
      where.categoryId = String(category);
    }

    if (minPrice || maxPrice) {
      where.price = {};
      if (minPrice) where.price.gte = Number(minPrice);
      if (maxPrice) where.price.lte = Number(maxPrice);
    }

    const [medicines, total] = await Promise.all([
      prisma.medicine.findMany({
        where,
        include: {
          category: true,
          seller: { select: { id: true, name: true, email: true } },
          reviews: true,
        },
        skip,
        take,
        orderBy: { createdAt: "desc" },
      }),
      prisma.medicine.count({ where }),
    ]);

    res.json(
      successResponse({
        medicines,
        pagination: {
          total,
          page: Number(page),
          limit: Number(limit),
          pages: Math.ceil(total / Number(limit)),
        },
      })
    );
  } catch (error: any) {
    console.error("Get medicines error:", error);
    res.status(500).json(errorResponse("Failed to fetch medicines"));
  }
};

export const getMedicineById = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const medicine = await prisma.medicine.findUnique({
      where: { id },
      include: {
        category: true,
        seller: { select: { id: true, name: true, email: true } },
        reviews: {
          include: { customer: { select: { id: true, name: true } } },
        },
      },
    });

    if (!medicine) {
      return res.status(404).json(errorResponse("Medicine not found"));
    }

    res.json(successResponse(medicine, "Medicine fetched successfully"));
  } catch (error: any) {
    console.error("Get medicine by id error:", error);
    res.status(500).json(errorResponse("Failed to fetch medicine"));
  }
};

export const getCategories = async (req: AuthRequest, res: Response) => {
  try {
    const categories = await prisma.category.findMany({
      include: {
        _count: { select: { medicines: true } },
      },
      orderBy: { name: "asc" },
    });

    res.json(
      successResponse(categories, "Categories fetched successfully")
    );
  } catch (error: any) {
    console.error("Get categories error:", error);
    res.status(500).json(errorResponse("Failed to fetch categories"));
  }
};
