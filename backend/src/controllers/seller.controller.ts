import { Response } from "express";
import { prisma } from "../index";
import { AuthRequest } from "../lib/auth";
import { successResponse, errorResponse, paginateQuery } from "../utils/helpers";

export const addMedicine = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== "SELLER") {
      return res.status(403).json(errorResponse("Only sellers can add medicines"));
    }

    const { name, description, price, stock, image, categoryId } = req.body;

    if (!name || !price || !categoryId) {
      return res
        .status(400)
        .json(errorResponse("Name, price, and category are required"));
    }

    // Verify category exists
    const category = await prisma.category.findUnique({
      where: { id: categoryId },
    });

    if (!category) {
      return res.status(404).json(errorResponse("Category not found"));
    }

    const medicine = await prisma.medicine.create({
      data: {
        name,
        description: description || null,
        price: Number(price),
        stock: Number(stock) || 0,
        image: image || null,
        categoryId,
        sellerId: req.user.id,
      },
      include: { category: true, seller: true },
    });

    res.status(201).json(
      successResponse(medicine, "Medicine added successfully")
    );
  } catch (error: any) {
    console.error("Add medicine error:", error);
    res.status(500).json(errorResponse("Failed to add medicine"));
  }
};

export const getSellerMedicines = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== "SELLER") {
      return res.status(403).json(errorResponse("Only sellers can access this"));
    }

    const { page = 1, limit = 10 } = req.query;
    const { skip, take } = paginateQuery(page, limit);

    const [medicines, total] = await Promise.all([
      prisma.medicine.findMany({
        where: { sellerId: req.user.id },
        include: { category: true },
        skip,
        take,
        orderBy: { createdAt: "desc" },
      }),
      prisma.medicine.count({ where: { sellerId: req.user.id } }),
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
    console.error("Get seller medicines error:", error);
    res.status(500).json(errorResponse("Failed to fetch medicines"));
  }
};

export const updateMedicine = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== "SELLER") {
      return res.status(403).json(errorResponse("Only sellers can update medicines"));
    }

    const { id } = req.params;
    const { name, description, price, stock, image, categoryId } = req.body;

    // Verify medicine exists and belongs to seller
    const medicine = await prisma.medicine.findUnique({
      where: { id },
    });

    if (!medicine) {
      return res.status(404).json(errorResponse("Medicine not found"));
    }

    if (medicine.sellerId !== req.user.id) {
      return res
        .status(403)
        .json(errorResponse("You can only update your own medicines"));
    }

    const updatedMedicine = await prisma.medicine.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(description !== undefined && { description }),
        ...(price && { price: Number(price) }),
        ...(stock !== undefined && { stock: Number(stock) }),
        ...(image && { image }),
        ...(categoryId && { categoryId }),
      },
      include: { category: true, seller: true },
    });

    res.json(
      successResponse(updatedMedicine, "Medicine updated successfully")
    );
  } catch (error: any) {
    console.error("Update medicine error:", error);
    res.status(500).json(errorResponse("Failed to update medicine"));
  }
};

export const deleteMedicine = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== "SELLER") {
      return res.status(403).json(errorResponse("Only sellers can delete medicines"));
    }

    const { id } = req.params;

    // Verify medicine exists and belongs to seller
    const medicine = await prisma.medicine.findUnique({
      where: { id },
    });

    if (!medicine) {
      return res.status(404).json(errorResponse("Medicine not found"));
    }

    if (medicine.sellerId !== req.user.id) {
      return res
        .status(403)
        .json(errorResponse("You can only delete your own medicines"));
    }

    await prisma.medicine.delete({
      where: { id },
    });

    res.json(successResponse(null, "Medicine deleted successfully"));
  } catch (error: any) {
    console.error("Delete medicine error:", error);
    res.status(500).json(errorResponse("Failed to delete medicine"));
  }
};

export const getSellerOrders = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== "SELLER") {
      return res.status(403).json(errorResponse("Only sellers can access this"));
    }

    const { page = 1, limit = 10, status } = req.query;
    const { skip, take } = paginateQuery(page, limit);

    const where: any = {
      items: {
        some: {
          medicine: {
            sellerId: req.user.id,
          },
        },
      },
    };

    if (status) {
      where.status = String(status);
    }

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        include: {
          items: {
            include: { medicine: true },
            where: { medicine: { sellerId: req.user.id } },
          },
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
    console.error("Get seller orders error:", error);
    res.status(500).json(errorResponse("Failed to fetch orders"));
  }
};

export const updateOrderStatus = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== "SELLER") {
      return res.status(403).json(errorResponse("Only sellers can update order status"));
    }

    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = ["PLACED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"];

    if (!status || !validStatuses.includes(status)) {
      return res
        .status(400)
        .json(errorResponse("Invalid status"));
    }

    // Verify order exists and seller has items in it
    const order = await prisma.order.findUnique({
      where: { id },
      include: { items: { include: { medicine: true } } },
    });

    if (!order) {
      return res.status(404).json(errorResponse("Order not found"));
    }

    const sellerItems = order.items.filter((item) => item.medicine.sellerId === req.user!.id);

    if (sellerItems.length === 0) {
      return res
        .status(403)
        .json(errorResponse("You don't have items in this order"));
    }

    const updatedOrder = await prisma.order.update({
      where: { id },
      data: { status },
      include: { items: { include: { medicine: true } }, customer: true },
    });

    res.json(
      successResponse(updatedOrder, "Order status updated successfully")
    );
  } catch (error: any) {
    console.error("Update order status error:", error);
    res.status(500).json(errorResponse("Failed to update order status"));
  }
};
