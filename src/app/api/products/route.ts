import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { isAdminAuthenticated } from "@/lib/admin-auth";

const createProductSchema = z.object({
  sku: z.string().min(2),
  brand: z.string().min(1),
  name: z.string().min(2),
  viscosity: z.string().min(2),
  baseType: z.enum(["FULL_SYNTHETIC", "SEMI_SYNTHETIC", "MINERAL"]),
  vehicleTypes: z.string().min(2),
  fuelTypes: z.string().min(2),
  minMileage: z.coerce.number().int().min(0).default(0),
  maxMileage: z.coerce.number().int().min(0).default(300000),
  volumeLiters: z.coerce.number().positive().default(4),
  price: z.coerce.number().int().positive(),
  stock: z.coerce.number().int().min(0).default(20),
  imageUrl: z.string().optional().default(""),
  description: z.string().optional().default(""),
  highlights: z.string().optional().default(""),
  isActive: z.boolean().optional().default(true),
});

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const includeInactive = searchParams.get("all") === "true";
  const viscosity = searchParams.get("viscosity");
  const vehicle = searchParams.get("vehicle");
  const search = searchParams.get("q");

  const products = await prisma.product.findMany({
    where: {
      ...(includeInactive ? {} : { isActive: true }),
      ...(viscosity ? { viscosity } : {}),
    },
    orderBy: [{ brand: "asc" }, { price: "asc" }],
  });

  let filtered = products;
  if (vehicle) {
    const vUpper = vehicle.toUpperCase();
    filtered = filtered.filter((p) =>
      p.vehicleTypes
        .split(",")
        .map((s) => s.trim().toUpperCase())
        .includes(vUpper)
    );
  }
  if (search) {
    const q = search.toLowerCase();
    filtered = filtered.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.viscosity.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
    );
  }

  return NextResponse.json({ products: filtered });
}

export async function POST(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = createProductSchema.parse(body);
    const product = await prisma.product.create({ data: parsed });
    return NextResponse.json({ product }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Invalid product payload";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
