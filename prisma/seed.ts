import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

const CATEGORIES = [
  { name: "Groceries", slug: "groceries", icon: "ShoppingCart", color: "#22c55e" },
  { name: "Medical", slug: "medical", icon: "Heart", color: "#ef4444" },
  { name: "Fuel", slug: "fuel", icon: "Fuel", color: "#f97316" },
  { name: "Shopping", slug: "shopping", icon: "ShoppingBag", color: "#a855f7" },
  { name: "Land/Legal", slug: "land-legal", icon: "Landmark", color: "#6366f1" },
  { name: "Investments", slug: "investments", icon: "TrendingUp", color: "#14b8a6" },
  { name: "Education", slug: "education", icon: "GraduationCap", color: "#3b82f6" },
  { name: "Emergency", slug: "emergency", icon: "AlertTriangle", color: "#dc2626" },
  { name: "Miscellaneous", slug: "miscellaneous", icon: "MoreHorizontal", color: "#78716c" },
  { name: "Utilities", slug: "utilities", icon: "Zap", color: "#eab308" },
  { name: "Transport", slug: "transport", icon: "Car", color: "#06b6d4" },
  { name: "Food & Dining", slug: "food-dining", icon: "UtensilsCrossed", color: "#f43f5e" },
];

const INVENTORY_CATEGORIES = [
  { name: "Electronics", slug: "electronics", icon: "Cpu", color: "#3b82f6", defaultShelfLifeDays: null },
  { name: "Groceries", slug: "inv-groceries", icon: "ShoppingCart", color: "#22c55e", defaultShelfLifeDays: 14 },
  { name: "Vegetables", slug: "vegetables", icon: "Carrot", color: "#84cc16", defaultShelfLifeDays: 7 },
  { name: "Fruits", slug: "fruits", icon: "Apple", color: "#f97316", defaultShelfLifeDays: 7 },
  { name: "Meat & Poultry", slug: "meat-poultry", icon: "Drumstick", color: "#dc2626", defaultShelfLifeDays: 3 },
  { name: "Dairy", slug: "dairy", icon: "Milk", color: "#fef3c7", defaultShelfLifeDays: 7 },
  { name: "Cooked Food", slug: "cooked-food", icon: "ChefHat", color: "#f59e0b", defaultShelfLifeDays: 2 },
  { name: "Medicines", slug: "medicines", icon: "Pill", color: "#ef4444", defaultShelfLifeDays: null },
  { name: "Furniture", slug: "furniture", icon: "Sofa", color: "#a16207", defaultShelfLifeDays: null },
  { name: "Bedding & Linen", slug: "bedding", icon: "Bed", color: "#a78bfa", defaultShelfLifeDays: null },
  { name: "Kitchenware", slug: "kitchenware", icon: "Utensils", color: "#06b6d4", defaultShelfLifeDays: null },
  { name: "Toys & Games", slug: "toys", icon: "Gamepad2", color: "#ec4899", defaultShelfLifeDays: null },
  { name: "Clothing", slug: "clothing", icon: "Shirt", color: "#8b5cf6", defaultShelfLifeDays: null },
  { name: "Chargers & Cables", slug: "chargers", icon: "Cable", color: "#475569", defaultShelfLifeDays: null },
  { name: "Cleaning Supplies", slug: "cleaning", icon: "SprayCan", color: "#0ea5e9", defaultShelfLifeDays: null },
  { name: "Beauty & Personal Care", slug: "personal-care", icon: "Sparkles", color: "#f472b6", defaultShelfLifeDays: null },
  { name: "Tools & Hardware", slug: "tools", icon: "Wrench", color: "#525252", defaultShelfLifeDays: null },
  { name: "Books & Stationery", slug: "books", icon: "Book", color: "#0891b2", defaultShelfLifeDays: null },
  { name: "Other", slug: "inv-other", icon: "Package", color: "#78716c", defaultShelfLifeDays: null },
];

async function main() {
  console.log("🌱 Seeding database...");

  // Clear existing data
  await prisma.auditLog.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.reconciliationEntry.deleteMany();
  await prisma.reconciliationReport.deleteMany();
  await prisma.attachment.deleteMany();
  await prisma.majorPurchaseJustification.deleteMany();
  await prisma.expenseApproval.deleteMany();
  await prisma.expense.deleteMany();
  await prisma.income.deleteMany();
  await prisma.budget.deleteMany();
  await prisma.inventoryHistory.deleteMany();
  await prisma.inventoryImage.deleteMany();
  await prisma.inventoryItem.deleteMany();
  await prisma.inventoryCategory.deleteMany();
  await prisma.familySettings.deleteMany();
  await prisma.session.deleteMany();
  await prisma.account.deleteMany();
  await prisma.user.deleteMany();
  await prisma.family.deleteMany();
  await prisma.expenseCategory.deleteMany();

  // Create categories
  const categories = await Promise.all(
    CATEGORIES.map((cat, idx) =>
      prisma.expenseCategory.create({
        data: { ...cat, isSystem: true, sortOrder: idx },
      })
    )
  );
  console.log(`✅ Created ${categories.length} expense categories`);

  // Inventory categories
  const inventoryCategories = await Promise.all(
    INVENTORY_CATEGORIES.map((cat, idx) =>
      prisma.inventoryCategory.create({
        data: { ...cat, isSystem: true, sortOrder: idx },
      })
    )
  );
  console.log(`✅ Created ${inventoryCategories.length} inventory categories`);

  // Create family
  const family = await prisma.family.create({
    data: { name: "Demo Family" },
  });
  console.log(`✅ Created family: ${family.name}`);

  // Create settings
  await prisma.familySettings.create({
    data: {
      familyId: family.id,
      approvalThreshold: 1000,
      majorPurchaseThreshold: 6000,
    },
  });

  // Create users
  const passwordHash = await bcrypt.hash("Admin@123", 12);

  const admin = await prisma.user.create({
    data: {
      name: "Ravi Kumar",
      email: "admin@familyfinance.app",
      passwordHash,
      role: "ADMIN",
      familyId: family.id,
    },
  });

  const earner = await prisma.user.create({
    data: {
      name: "Priya Kumar",
      email: "priya@familyfinance.app",
      passwordHash,
      role: "EARNING_MEMBER",
      familyId: family.id,
    },
  });

  const member = await prisma.user.create({
    data: {
      name: "Ananya Kumar",
      email: "ananya@familyfinance.app",
      passwordHash,
      role: "FAMILY_MEMBER",
      familyId: family.id,
    },
  });

  console.log(`✅ Created 3 users (password: Admin@123)`);

  // Seed income
  const incomeData = [
    { userId: admin.id, amount: 75000, source: "Salary", date: new Date(2026, 4, 1) },
    { userId: earner.id, amount: 55000, source: "Salary", date: new Date(2026, 4, 1) },
    { userId: admin.id, amount: 15000, source: "Freelance", date: new Date(2026, 4, 5) },
    { userId: admin.id, amount: 70000, source: "Salary", date: new Date(2026, 3, 1) },
    { userId: earner.id, amount: 55000, source: "Salary", date: new Date(2026, 3, 1) },
  ];

  for (const inc of incomeData) {
    await prisma.income.create({ data: inc });
  }
  console.log(`✅ Created ${incomeData.length} income entries`);

  // Seed expenses
  const expenseData = [
    { userId: admin.id, amount: 3500, description: "Monthly groceries", categorySlug: "groceries", date: new Date(2026, 4, 2), status: "APPROVED" as const },
    { userId: earner.id, amount: 1200, description: "Doctor visit", categorySlug: "medical", date: new Date(2026, 4, 3), status: "APPROVED" as const },
    { userId: member.id, amount: 800, description: "New clothes", categorySlug: "shopping", date: new Date(2026, 4, 4), status: "APPROVED" as const },
    { userId: admin.id, amount: 2500, description: "Petrol for the month", categorySlug: "fuel", date: new Date(2026, 4, 5), status: "APPROVED" as const },
    { userId: earner.id, amount: 5000, description: "Electricity + Water", categorySlug: "utilities", date: new Date(2026, 4, 6), status: "APPROVED" as const },
    { userId: member.id, amount: 1500, description: "Course materials", categorySlug: "education", date: new Date(2026, 4, 7), status: "PENDING_APPROVAL" as const },
    { userId: earner.id, amount: 8000, description: "New laptop bag + accessories", categorySlug: "shopping", date: new Date(2026, 4, 8), status: "PENDING_APPROVAL" as const },
    { userId: admin.id, amount: 4000, description: "Restaurant dinner (family)", categorySlug: "food-dining", date: new Date(2026, 4, 9), status: "APPROVED" as const },
    { userId: admin.id, amount: 3200, description: "Previous month groceries", categorySlug: "groceries", date: new Date(2026, 3, 5), status: "APPROVED" as const },
    { userId: earner.id, amount: 1800, description: "Uber rides", categorySlug: "transport", date: new Date(2026, 3, 10), status: "APPROVED" as const },
  ];

  for (const exp of expenseData) {
    const cat = categories.find((c) => c.slug === exp.categorySlug);
    if (!cat) continue;

    const expense = await prisma.expense.create({
      data: {
        userId: exp.userId,
        amount: exp.amount,
        description: exp.description,
        categoryId: cat.id,
        date: exp.date,
        status: exp.status,
      },
    });

    // Create approval for pending ones
    if (exp.status === "PENDING_APPROVAL") {
      await prisma.expenseApproval.create({
        data: {
          expenseId: expense.id,
          requesterId: exp.userId,
          reason: `Expense of ₹${exp.amount} requires approval`,
        },
      });

      // Notification to admin
      await prisma.notification.create({
        data: {
          userId: admin.id,
          type: "APPROVAL_REQUIRED",
          title: "Approval Required",
          message: `₹${exp.amount} for "${exp.description}" needs your approval`,
          data: { expenseId: expense.id },
        },
      });
    }
  }
  console.log(`✅ Created ${expenseData.length} expenses`);

  // Seed notifications
  await prisma.notification.create({
    data: {
      userId: admin.id,
      type: "SYSTEM",
      title: "Welcome to FamilyFinance!",
      message: "Your family financial governance system is ready. Start by adding income and expenses.",
    },
  });

  console.log("✅ Created notifications");

  // Seed a few inventory items so the dashboard has data
  const findCat = (slug: string) => inventoryCategories.find((c) => c.slug === slug)!;
  const now = new Date();
  const daysFromNow = (d: number) => new Date(now.getTime() + d * 24 * 60 * 60 * 1000);

  const inventoryDemo = [
    { name: "LG 43\" Smart TV", categorySlug: "electronics", brand: "LG", quantity: 1, location: "Living Room", purchasePrice: 38000, purchaseDate: daysFromNow(-120), warrantyUntil: daysFromNow(610), status: "ACTIVE" as const, addedById: admin.id },
    { name: "Tomatoes (1 kg)", categorySlug: "vegetables", quantity: 1, unit: "kg", location: "Fridge", purchasePrice: 60, purchaseDate: daysFromNow(-2), expiryDate: daysFromNow(5), status: "ACTIVE" as const, addedById: earner.id },
    { name: "Whole Wheat Bread", categorySlug: "inv-groceries", brand: "Modern", quantity: 2, unit: "packs", location: "Pantry", purchasePrice: 90, purchaseDate: daysFromNow(-1), expiryDate: daysFromNow(2), status: "ACTIVE" as const, addedById: earner.id },
    { name: "Milk (1L Pouch)", categorySlug: "dairy", brand: "Heritage", quantity: 4, unit: "litres", location: "Fridge", purchasePrice: 240, purchaseDate: daysFromNow(0), expiryDate: daysFromNow(3), status: "ACTIVE" as const, addedById: admin.id },
    { name: "Crocin (Paracetamol)", categorySlug: "medicines", brand: "GSK", quantity: 1, unit: "strip", location: "Medicine Cabinet", purchasePrice: 35, purchaseDate: daysFromNow(-30), expiryDate: daysFromNow(540), status: "ACTIVE" as const, addedById: admin.id },
    { name: "King Size Bed", categorySlug: "furniture", brand: "Wakefit", quantity: 1, location: "Bedroom", purchasePrice: 32000, purchaseDate: daysFromNow(-400), warrantyUntil: daysFromNow(330), status: "ACTIVE" as const, addedById: admin.id },
    { name: "Phone Charger (USB-C)", categorySlug: "chargers", brand: "Anker", quantity: 3, location: "Drawer", purchasePrice: 1200, purchaseDate: daysFromNow(-60), status: "ACTIVE" as const, addedById: member.id },
    { name: "Memory Pillows", categorySlug: "bedding", quantity: 4, location: "Bedroom", purchasePrice: 2400, purchaseDate: daysFromNow(-90), status: "ACTIVE" as const, addedById: earner.id },
    { name: "Lego City Set", categorySlug: "toys", quantity: 1, location: "Kid's Room", purchasePrice: 4500, purchaseDate: daysFromNow(-15), status: "ACTIVE" as const, addedById: member.id },
    { name: "Stainless Steel Pan Set", categorySlug: "kitchenware", brand: "Prestige", quantity: 1, location: "Kitchen", purchasePrice: 2800, purchaseDate: daysFromNow(-200), warrantyUntil: daysFromNow(165), status: "ACTIVE" as const, addedById: earner.id },
  ];

  for (const item of inventoryDemo) {
    const created = await prisma.inventoryItem.create({
      data: {
        familyId: family.id,
        categoryId: findCat(item.categorySlug).id,
        addedById: item.addedById,
        name: item.name,
        brand: item.brand,
        quantity: item.quantity,
        unit: item.unit,
        location: item.location,
        purchasePrice: item.purchasePrice,
        purchaseDate: item.purchaseDate,
        expiryDate: item.expiryDate,
        warrantyUntil: item.warrantyUntil,
        status: item.status,
      },
    });
    await prisma.inventoryHistory.create({
      data: {
        itemId: created.id,
        actorId: item.addedById,
        event: "CREATED",
        message: `Added ${item.name}`,
      },
    });
  }
  console.log(`✅ Created ${inventoryDemo.length} inventory items`);

  console.log("\n🎉 Seed complete!\n");
  console.log("Demo accounts:");
  console.log("  Admin:          admin@familyfinance.app / Admin@123");
  console.log("  Earning Member: priya@familyfinance.app / Admin@123");
  console.log("  Family Member:  ananya@familyfinance.app / Admin@123\n");
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
