import { PrismaClient } from "@prisma/client";
import bcryptjs from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  try {
    console.log("🌱 Seeding database...");

    // Create categories
    const categories = await Promise.all([
      prisma.category.upsert({
        where: { name: "Pain Relief" },
        update: {},
        create: {
          name: "Pain Relief",
          description: "Over-the-counter pain relief medications",
        },
      }),
      prisma.category.upsert({
        where: { name: "Cold & Flu" },
        update: {},
        create: {
          name: "Cold & Flu",
          description: "Medicines for cold and flu symptoms",
        },
      }),
      prisma.category.upsert({
        where: { name: "Digestive Health" },
        update: {},
        create: {
          name: "Digestive Health",
          description: "Digestive and gastrointestinal health products",
        },
      }),
      prisma.category.upsert({
        where: { name: "Vitamins" },
        update: {},
        create: {
          name: "Vitamins",
          description: "Vitamin and mineral supplements",
        },
      }),
      prisma.category.upsert({
        where: { name: "Allergy Relief" },
        update: {},
        create: {
          name: "Allergy Relief",
          description: "Antihistamines and allergy medications",
        },
      }),
    ]);

    console.log(`✅ Created ${categories.length} categories`);

    // Create admin user
    const hashedPassword = await bcryptjs.hash("admin123", 10);

    const admin = await prisma.user.upsert({
      where: { email: "admin@medistore.com" },
      update: {},
      create: {
        email: "admin@medistore.com",
        password: hashedPassword,
        name: "Admin User",
        role: "ADMIN",
        status: "active",
      },
    });

    console.log("✅ Admin user created:", admin.email);

    // Create sample seller
    const sellerPassword = await bcryptjs.hash("seller123", 10);

    const seller = await prisma.user.upsert({
      where: { email: "seller@medistore.com" },
      update: {},
      create: {
        email: "seller@medistore.com",
        password: sellerPassword,
        name: "Sample Pharmacy",
        phone: "+1234567890",
        role: "SELLER",
        status: "active",
      },
    });

    console.log("✅ Seller user created:", seller.email);

    // Create sample medicines
    const medicines = await Promise.all([
      prisma.medicine.create({
        data: {
          name: "Paracetamol 500mg",
          description: "Effective pain relief and fever reducer",
          price: 2.99,
          stock: 100,
          categoryId: categories[0].id,
          sellerId: seller.id,
        },
      }),
      prisma.medicine.create({
        data: {
          name: "Cough Syrup",
          description: "Relief from cough and congestion",
          price: 4.99,
          stock: 50,
          categoryId: categories[1].id,
          sellerId: seller.id,
        },
      }),
      prisma.medicine.create({
        data: {
          name: "Antacid Tablets",
          description: "Relief from acid reflux and indigestion",
          price: 3.49,
          stock: 75,
          categoryId: categories[2].id,
          sellerId: seller.id,
        },
      }),
    ]);

    console.log(`✅ Created ${medicines.length} sample medicines`);

    console.log("\n✨ Database seeding completed successfully!");
    console.log("\n📋 Admin Credentials:");
    console.log("   Email: admin@medistore.com");
    console.log("   Password: admin123");
    console.log("\n📋 Seller Credentials:");
    console.log("   Email: seller@medistore.com");
    console.log("   Password: seller123");
  } catch (error) {
    console.error("❌ Seeding failed:", error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
