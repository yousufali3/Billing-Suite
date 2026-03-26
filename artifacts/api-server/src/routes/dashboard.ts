import { Router, type IRouter } from "express";
import { eq, gte, and, desc, sql } from "drizzle-orm";
import { db, billsTable, billItemsTable } from "@workspace/db";
import { authMiddleware, type AuthRequest } from "../middlewares/auth";

const router: IRouter = Router();

router.use(authMiddleware);

router.get("/", async (req: AuthRequest, res) => {
  try {
    const userId = req.userId!;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const todayBillsRaw = await db.select().from(billsTable)
      .where(and(eq(billsTable.userId, userId), gte(billsTable.createdAt, today)));

    const todayRevenue = todayBillsRaw.reduce(
      (sum, b) => sum + parseFloat(b.totalAmount as string),
      0
    );

    const allBills = await db.select().from(billsTable)
      .where(eq(billsTable.userId, userId));

    const totalRevenue = allBills.reduce(
      (sum, b) => sum + parseFloat(b.totalAmount as string),
      0
    );

    const recentBillsRaw = await db.select().from(billsTable)
      .where(eq(billsTable.userId, userId))
      .orderBy(desc(billsTable.createdAt))
      .limit(5);

    const recentBills = await Promise.all(recentBillsRaw.map(async (bill) => {
      const items = await db.select().from(billItemsTable).where(eq(billItemsTable.billId, bill.id));
      return {
        id: bill.id,
        billNumber: bill.billNumber,
        totalAmount: parseFloat(bill.totalAmount as string),
        customerName: bill.customerName ?? null,
        status: bill.status,
        userId: bill.userId,
        createdAt: bill.createdAt,
        items: items.map((item) => ({
          id: item.id,
          productId: item.productId,
          productName: item.productName,
          price: parseFloat(item.price as string),
          quantity: item.quantity,
          subtotal: parseFloat(item.subtotal as string),
        })),
      };
    }));

    const topProductsRaw = await db.select({
      productId: billItemsTable.productId,
      productName: billItemsTable.productName,
      totalSold: sql<number>`cast(SUM(${billItemsTable.quantity}) as int)`,
      totalRevenue: sql<number>`cast(SUM(${billItemsTable.subtotal}) as float)`,
    })
      .from(billItemsTable)
      .innerJoin(billsTable, eq(billItemsTable.billId, billsTable.id))
      .where(eq(billsTable.userId, userId))
      .groupBy(billItemsTable.productId, billItemsTable.productName)
      .orderBy(desc(sql`SUM(${billItemsTable.quantity})`))
      .limit(5);

    res.json({
      todayRevenue,
      todayBills: todayBillsRaw.length,
      totalRevenue,
      totalBills: allBills.length,
      recentBills,
      topProducts: topProductsRaw.map((p) => ({
        productId: p.productId,
        productName: p.productName,
        totalSold: Number(p.totalSold),
        totalRevenue: Number(p.totalRevenue),
      })),
    });
  } catch (err) {
    req.log.error(err, "Dashboard error");
    res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
