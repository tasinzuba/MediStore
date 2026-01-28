import { Response } from "express";
import { prisma } from "../index";
import { AuthRequest } from "../lib/auth";
import { successResponse, errorResponse, paginateQuery } from "../utils/helpers";

export const getAllUsers = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== "ADMIN") {
      return res.status(403).json(errorResponse("Only admins can access this"));
    }

    const { page = 1, limit = 10, role, status } = req.query;
    const { skip, take } = paginateQuery(page, limit);

    const where: any = {};

    if (role) {
      where.role = String(role);
    }

    if (status) {
      where.status = String(status);
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: {
          id: true,
          email: true,
          name: true,
          phone: true,
          role: true,
          status: true,
          createdAt: true,
        },
        skip,
        take,
        orderBy: { createdAt: "desc" },
      }),
      prisma.user.count({ where }),
    ]);

    res.json(
      successResponse({
        users,
        pagination: {
          total,
          page: Number(page),
          limit: Number(limit),
          pages: Math.ceil(total / Number(limit)),
        },
      })
    );
  } catch (error: any) {
    console.error("Get all users error:", error);
    res.status(500).json(errorResponse("Failed to fetch users"));
  }
};

export const updateUserStatus = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== "ADMIN") {
      return res.status(403).json(errorResponse("Only admins can update user status"));
    }

    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = ["active", "suspended", "banned"];

    if (!status || !validStatuses.includes(status)) {
      return res
        .status(400)
        .json(errorResponse("Invalid status"));
    }

    // Prevent admin from being banned
    const user = await prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      return res.status(404).json(errorResponse("User not found"));
    }

    if (user.role === "ADMIN" && status !== "active") {
      return res
        .status(400)
        .json(errorResponse("Admin accounts cannot be suspended"));
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data: { status },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        status: true,
      },
    });

    res.json(
      successResponse(updatedUser, "User status updated successfully")
    );
  } catch (error: any) {
    console.error("Update user status error:", error);
    res.status(500).json(errorResponse("Failed to update user status"));
  }
};

export const getAllMedicines = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== "ADMIN") {
      return res.status(403).json(errorResponse("Only admins can access this"));
    }

    const { page = 1, limit = 10, category, seller } = req.query;
    const { skip, take } = paginateQuery(page, limit);

    const where: any = {};

    if (category) {
      where.categoryId = String(category);
    }

    if (seller) {
      where.sellerId = String(seller);
    }

    const [medicines, total] = await Promise.all([
      prisma.medicine.findMany({
        where,
        include: {
          category: true,
          seller: { select: { id: true, name: true, email: true } },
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
    console.error("Get all medicines error:", error);
    res.status(500).json(errorResponse("Failed to fetch medicines"));
  }
};

export const getAllOrders = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== "ADMIN") {
      return res.status(403).json(errorResponse("Only admins can access this"));
    }

    const { page = 1, limit = 10, status } = req.query;
    const { skip, take } = paginateQuery(page, limit);

    const where: any = {};

    if (status) {
      where.status = String(status);
    }

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        include: {
          items: { include: { medicine: true } },
          customer: { select: { id: true, name: true, email: true } },
        },
        skip,
        take,
        orderBy: { createdAt: "desc" },
      }),
      prisma.order.count({ where }),
    ]);

    res.json(
      successResponse({
        orders,
        pagination: {
          total,
          page: Number(page),
          limit: Number(limit),
          pages: Math.ceil(total / Number(limit)),
        },
      })
    );
  } catch (error: any) {
    console.error("Get all orders error:", error);
    res.status(500).json(errorResponse("Failed to fetch orders"));
  }
};

export const getCategories = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== "ADMIN") {
      return res.status(403).json(errorResponse("Only admins can access this"));
    }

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

export const createCategory = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== "ADMIN") {
      return res.status(403).json(errorResponse("Only admins can create categories"));
    }

    const { name, description } = req.body;

    if (!name) {
      return res.status(400).json(errorResponse("Category name is required"));
    }

    // Check if category already exists
    const existingCategory = await prisma.category.findUnique({
      where: { name },
    });

    if (existingCategory) {
      return res
        .status(409)
        .json(errorResponse("Category already exists"));
    }

    const category = await prisma.category.create({
      data: {
        name,
        description: description || null,
      },
    });

    res.status(201).json(
      successResponse(category, "Category created successfully")
    );
  } catch (error: any) {
    console.error("Create category error:", error);
    res.status(500).json(errorResponse("Failed to create category"));
  }
};

export const updateCategory = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== "ADMIN") {
      return res.status(403).json(errorResponse("Only admins can update categories"));
    }

    const { id } = req.params;
    const { name, description } = req.body;

    const category = await prisma.category.findUnique({
      where: { id },
    });

    if (!category) {
      return res.status(404).json(errorResponse("Category not found"));
    }

    const updatedCategory = await prisma.category.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(description !== undefined && { description }),
      },
    });

    res.json(
      successResponse(updatedCategory, "Category updated successfully")
    );
  } catch (error: any) {
    console.error("Update category error:", error);
    res.status(500).json(errorResponse("Failed to update category"));
  }
};

export const deleteCategory = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== "ADMIN") {
      return res.status(403).json(errorResponse("Only admins can delete categories"));
    }

    const { id } = req.params;

    const category = await prisma.category.findUnique({
      where: { id },
      include: { _count: { select: { medicines: true } } },
    });

    if (!category) {
      return res.status(404).json(errorResponse("Category not found"));
    }

    if (category._count.medicines > 0) {
      return res
        .status(400)
        .json(
          errorResponse(
            "Cannot delete category with existing medicines"
          )
        );
    }

    await prisma.category.delete({
      where: { id },
    });

    res.json(successResponse(null, "Category deleted successfully"));
  } catch (error: any) {
    console.error("Delete category error:", error);
    res.status(500).json(errorResponse("Failed to delete category"));
  }
};

export const getDashboardStats = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== "ADMIN") {
      return res.status(403).json(errorResponse("Only admins can access this"));
    }

    const [
      totalUsers,
      totalCustomers,
      totalSellers,
      totalMedicines,
      totalOrders,
      totalRevenue,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { role: "CUSTOMER" } }),
      prisma.user.count({ where: { role: "SELLER" } }),
      prisma.medicine.count(),
      prisma.order.count(),
      prisma.order.aggregate({
        _sum: { totalPrice: true },
        where: { status: "DELIVERED" },
      }),
    ]);

    res.json(
      successResponse({
        totalUsers,
        totalCustomers,
        totalSellers,
        totalMedicines,
        totalOrders,
        totalRevenue: totalRevenue._sum?.totalPrice || 0,
      })
    );
  } catch (error: any) {
    console.error("Get dashboard stats error:", error);
    res.status(500).json(errorResponse("Failed to fetch dashboard stats"));
  }
};
