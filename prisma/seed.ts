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
  console.log(`✅ Created ${categories.length} categories`);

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
