import { Router, type IRouter } from "express";
import { eq, and, ilike, or } from "drizzle-orm";
import { db, productsTable } from "@workspace/db";
import { authMiddleware, type AuthRequest } from "../middlewares/auth";

const router: IRouter = Router();

function generateQrCode(): string {
  return `PROD-${Date.now()}-${Math.random().toString(36).substring(2, 9).toUpperCase()}`;
}

function formatProduct(p: typeof productsTable.$inferSelect) {
  return {
    id: p.id,
    name: p.name,
    price: parseFloat(p.price as string),
    qrCode: p.qrCode,
    category: p.category ?? null,
    stock: p.stock ?? null,
    userId: p.userId,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  };
}

router.use(authMiddleware);

router.get("/", async (req: AuthRequest, res) => {
  try {
    const { search, category } = req.query as { search?: string; category?: string };
    let query = db.select().from(productsTable).where(eq(productsTable.userId, req.userId!));

    if (search) {
      query = db.select().from(productsTable).where(
        and(
          eq(productsTable.userId, req.userId!),
          or(
            ilike(productsTable.name, `%${search}%`),
            ilike(productsTable.category, `%${search}%`),
          )
        )
      );
    } else if (category) {
      query = db.select().from(productsTable).where(
        and(
          eq(productsTable.userId, req.userId!),
          ilike(productsTable.category, `%${category}%`)
        )
      );
    }

    const products = await query;
    res.json(products.map(formatProduct));
  } catch (err) {
    req.log.error(err, "Get products error");
    res.status(500).json({ message: "Internal server error" });
  }
});

router.get("/qr/:qrCode", async (req: AuthRequest, res) => {
  try {
    const { qrCode } = req.params;
    const [product] = await db.select().from(productsTable)
      .where(and(eq(productsTable.qrCode, qrCode), eq(productsTable.userId, req.userId!)))
      .limit(1);

    if (!product) {
      res.status(404).json({ message: "Product not found for this QR code" });
      return;
    }
    res.json(formatProduct(product));
  } catch (err) {
    req.log.error(err, "Get product by QR error");
    res.status(500).json({ message: "Internal server error" });
  }
});

router.get("/:id", async (req: AuthRequest, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const [product] = await db.select().from(productsTable)
      .where(and(eq(productsTable.id, id), eq(productsTable.userId, req.userId!)))
      .limit(1);

    if (!product) {
      res.status(404).json({ message: "Product not found" });
      return;
    }
    res.json(formatProduct(product));
  } catch (err) {
    req.log.error(err, "Get product error");
    res.status(500).json({ message: "Internal server error" });
  }
});

router.post("/", async (req: AuthRequest, res) => {
  try {
    const { name, price, category, stock, qrCode: customQrCode } = req.body;

    if (!name || price === undefined || price === null) {
      res.status(400).json({ message: "Name and price are required" });
      return;
    }

    if (isNaN(parseFloat(price)) || parseFloat(price) < 0) {
      res.status(400).json({ message: "Price must be a non-negative number" });
      return;
    }

    const qrCode = (customQrCode && String(customQrCode).trim()) ? String(customQrCode).trim() : generateQrCode();
    const [product] = await db.insert(productsTable).values({
      name,
      price: parseFloat(price).toFixed(2),
      qrCode,
      category: category || null,
      stock: stock !== undefined ? parseInt(stock, 10) : null,
      userId: req.userId!,
    }).returning();

    res.status(201).json(formatProduct(product));
  } catch (err) {
    req.log.error(err, "Create product error");
    res.status(500).json({ message: "Internal server error" });
  }
});

router.put("/:id", async (req: AuthRequest, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { name, price, category, stock } = req.body;

    const [existing] = await db.select().from(productsTable)
      .where(and(eq(productsTable.id, id), eq(productsTable.userId, req.userId!)))
      .limit(1);

    if (!existing) {
      res.status(404).json({ message: "Product not found" });
      return;
    }

    const updates: Record<string, unknown> = { updatedAt: new Date() };
    if (name !== undefined) updates.name = name;
    if (price !== undefined) updates.price = parseFloat(price).toFixed(2);
    if (category !== undefined) updates.category = category || null;
    if (stock !== undefined) updates.stock = stock !== null ? parseInt(stock, 10) : null;

    const [product] = await db.update(productsTable)
      .set(updates)
      .where(eq(productsTable.id, id))
      .returning();

    res.json(formatProduct(product));
  } catch (err) {
    req.log.error(err, "Update product error");
    res.status(500).json({ message: "Internal server error" });
  }
});

router.delete("/:id", async (req: AuthRequest, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const [existing] = await db.select().from(productsTable)
      .where(and(eq(productsTable.id, id), eq(productsTable.userId, req.userId!)))
      .limit(1);

    if (!existing) {
      res.status(404).json({ message: "Product not found" });
      return;
    }

    await db.delete(productsTable).where(eq(productsTable.id, id));
    res.json({ message: "Product deleted" });
  } catch (err) {
    req.log.error(err, "Delete product error");
    res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
