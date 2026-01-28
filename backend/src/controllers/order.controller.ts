import { Response } from "express";
import { prisma } from "../index";
import { AuthRequest } from "../lib/auth";
import { successResponse, errorResponse, paginateQuery } from "../utils/helpers";

export const createOrder = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json(errorResponse("Unauthorized"));
    }

    const { items, shippingAddress } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res
        .status(400)
        .json(errorResponse("Items array is required and cannot be empty"));
    }

    if (!shippingAddress) {
      return res.status(400).json(errorResponse("Shipping address is required"));
    }

    // Verify items and calculate total
    let totalPrice = 0;
    const orderItems = [];

    for (const item of items) {
      const medicine = await prisma.medicine.findUnique({
        where: { id: item.medicineId },
      });

      if (!medicine) {
        return res
          .status(404)
          .json(errorResponse(`Medicine ${item.medicineId} not found`));
      }

      if (medicine.stock < item.quantity) {
        return res
          .status(400)
          .json(
            errorResponse(
              `Insufficient stock for ${medicine.name}`
            )
          );
      }

      totalPrice += medicine.price * item.quantity;
      orderItems.push({
        medicineId: item.medicineId,
        quantity: item.quantity,
        price: medicine.price,
      });
    }

    // Create order
    const order = await prisma.order.create({
      data: {
        customerId: req.user.id,
        totalPrice,
        shippingAddress,
        items: {
          createMany: {
            data: orderItems,
          },
        },
      },
      include: {
        items: { include: { medicine: true } },
      },
    });

    // Update medicine stock
    for (const item of items) {
      await prisma.medicine.update({
        where: { id: item.medicineId },
        data: {
          stock: {
            decrement: item.quantity,
          },
        },
      });
    }

    res.status(201).json(successResponse(order, "Order created successfully"));
  } catch (error: any) {
    console.error("Create order error:", error);
    res.status(500).json(errorResponse("Failed to create order"));
  }
};

export const getMyOrders = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json(errorResponse("Unauthorized"));
    }

    const { page = 1, limit = 10 } = req.query;
    const { skip, take } = paginateQuery(page, limit);

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where: { customerId: req.user.id },
        include: { items: { include: { medicine: true } } },
        skip,
        take,
        orderBy: { createdAt: "desc" },
      }),
      prisma.order.count({ where: { customerId: req.user.id } }),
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
    console.error("Get my orders error:", error);
    res.status(500).json(errorResponse("Failed to fetch orders"));
  }
};

export const getOrderById = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json(errorResponse("Unauthorized"));
    }

    const { id } = req.params;

    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        items: { include: { medicine: true } },
        customer: { select: { id: true, name: true, email: true } },
      },
    });

    if (!order) {
      return res.status(404).json(errorResponse("Order not found"));
    }

    // Check if user is owner or admin
    if (
      order.customerId !== req.user.id &&
      req.user.role !== "ADMIN"
    ) {
      return res.status(403).json(errorResponse("Forbidden"));
    }

    res.json(successResponse(order, "Order fetched successfully"));
  } catch (error: any) {
    console.error("Get order by id error:", error);
    res.status(500).json(errorResponse("Failed to fetch order"));
  }
};
