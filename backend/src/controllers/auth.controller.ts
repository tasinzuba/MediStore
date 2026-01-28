import { Response } from "express";
import { prisma } from "../index";
import { AuthRequest, generateToken } from "../lib/auth";
import {
  hashPassword,
  verifyPassword,
  validateEmail,
  validatePassword,
} from "../utils/validators";
import { successResponse, errorResponse } from "../utils/helpers";

export const register = async (req: AuthRequest, res: Response) => {
  try {
    const { email, password, name, phone, role } = req.body;

    // Validation
    if (!email || !password || !name) {
      return res
        .status(400)
        .json(errorResponse("Email, password, and name are required"));
    }

    if (!validateEmail(email)) {
      return res.status(400).json(errorResponse("Invalid email format"));
    }

    if (!validatePassword(password)) {
      return res
        .status(400)
        .json(
          errorResponse(
            "Password must be at least 6 characters long"
          )
        );
    }

    if (!["CUSTOMER", "SELLER"].includes(role)) {
      return res
        .status(400)
        .json(
          errorResponse(
            "Invalid role. Must be CUSTOMER or SELLER"
          )
        );
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return res
        .status(409)
        .json(errorResponse("User already exists with this email"));
    }

    // Hash password
    const hashedPassword = await hashPassword(password);

    // Create user
    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        name,
        phone: phone || null,
        role,
      },
    });

    // Generate token
    const token = generateToken(user.id, user.email, user.role);

    res.status(201).json(
      successResponse(
        {
          user: {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
          },
          token,
        },
        "User registered successfully"
      )
    );
  } catch (error: any) {
    console.error("Register error:", error);
    res.status(500).json(errorResponse("Registration failed"));
  }
};

export const login = async (req: AuthRequest, res: Response) => {
  try {
    const { email, password } = req.body;

    // Validation
    if (!email || !password) {
      return res
        .status(400)
        .json(errorResponse("Email and password are required"));
    }

    // Find user
    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      return res.status(401).json(errorResponse("Invalid email or password"));
    }

    if (user.status !== "active") {
      return res.status(403).json(errorResponse("Account is suspended"));
    }

    // Verify password
    const isPasswordValid = await verifyPassword(password, user.password);

    if (!isPasswordValid) {
      return res.status(401).json(errorResponse("Invalid email or password"));
    }

    // Generate token
    const token = generateToken(user.id, user.email, user.role);

    res.json(
      successResponse(
        {
          user: {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
          },
          token,
        },
        "Login successful"
      )
    );
  } catch (error: any) {
    console.error("Login error:", error);
    res.status(500).json(errorResponse("Login failed"));
  }
};

export const getMe = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json(errorResponse("Unauthorized"));
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        role: true,
        status: true,
        createdAt: true,
      },
    });

    if (!user) {
      return res.status(404).json(errorResponse("User not found"));
    }

    res.json(successResponse(user, "User fetched successfully"));
  } catch (error: any) {
    console.error("Get me error:", error);
    res.status(500).json(errorResponse("Failed to fetch user"));
  }
};
