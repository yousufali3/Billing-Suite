import { Router, type IRouter } from "express";
import { eq, and, desc, count } from "drizzle-orm";
import { db, billsTable, billItemsTable, productsTable } from "@workspace/db";
import { authMiddleware, type AuthRequest } from "../middlewares/auth";

const router: IRouter = Router();

function generateBillNumber(): string {
  const date = new Date();
  const dateStr = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, "0")}${String(date.getDate()).padStart(2, "0")}`;
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `BILL-${dateStr}-${rand}`;
}

async function formatBill(bill: typeof billsTable.$inferSelect) {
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
}

router.use(authMiddleware);

router.post("/create", async (req: AuthRequest, res) => {
  try {
    const { customerName, items } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      res.status(400).json({ message: "Items are required" });
      return;
    }

    let totalAmount = 0;
    const resolvedItems: Array<{
      productId: number;
      productName: string;
      price: number;
      quantity: number;
      subtotal: number;
    }> = [];

    for (const item of items) {
      if (!item.productId || !item.quantity || item.quantity < 1) {
        res.status(400).json({ message: "Each item needs productId and quantity >= 1" });
        return;
      }

      const [product] = await db.select().from(productsTable)
        .where(and(eq(productsTable.id, item.productId), eq(productsTable.userId, req.userId!)))
        .limit(1);

      if (!product) {
        res.status(400).json({ message: `Product ${item.productId} not found` });
        return;
      }

      const price = parseFloat(product.price as string);
      const quantity = parseInt(item.quantity, 10);
      const subtotal = price * quantity;
      totalAmount += subtotal;

      resolvedItems.push({
        productId: product.id,
        productName: product.name,
        price,
        quantity,
        subtotal,
      });
    }

    const billNumber = generateBillNumber();
    const [bill] = await db.insert(billsTable).values({
      billNumber,
      totalAmount: totalAmount.toFixed(2),
      customerName: customerName || null,
      status: "completed",
      userId: req.userId!,
    }).returning();

    for (const item of resolvedItems) {
      await db.insert(billItemsTable).values({
        billId: bill.id,
        productId: item.productId,
        productName: item.productName,
        price: item.price.toFixed(2),
        quantity: item.quantity,
        subtotal: item.subtotal.toFixed(2),
      });
    }

    const formatted = await formatBill(bill);
    res.status(201).json(formatted);
  } catch (err) {
    req.log.error(err, "Create bill error");
    res.status(500).json({ message: "Internal server error" });
  }
});

router.get("/history", async (req: AuthRequest, res) => {
  try {
    const page = parseInt((req.query.page as string) || "1", 10);
    const limit = parseInt((req.query.limit as string) || "20", 10);
    const offset = (page - 1) * limit;

    const bills = await db.select().from(billsTable)
      .where(eq(billsTable.userId, req.userId!))
      .orderBy(desc(billsTable.createdAt))
      .limit(limit)
      .offset(offset);

    const [{ count: total }] = await db.select({ count: count() }).from(billsTable).where(eq(billsTable.userId, req.userId!));

    const formattedBills = await Promise.all(bills.map(formatBill));
    res.json({
      bills: formattedBills,
      total: Number(total),
      page,
      limit,
    });
  } catch (err) {
    req.log.error(err, "Get billing history error");
    res.status(500).json({ message: "Internal server error" });
  }
});

router.get("/:id", async (req: AuthRequest, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const [bill] = await db.select().from(billsTable)
      .where(and(eq(billsTable.id, id), eq(billsTable.userId, req.userId!)))
      .limit(1);

    if (!bill) {
      res.status(404).json({ message: "Bill not found" });
      return;
    }

    const formatted = await formatBill(bill);
    res.json(formatted);
  } catch (err) {
    req.log.error(err, "Get bill error");
    res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
