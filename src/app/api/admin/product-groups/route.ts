import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/connect";
import Product from "@/models/Product";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    await connectDB();

    // Fetch all products with relevant grouping fields
    const products = await Product.find({})
      .sort({ createdAt: -1 })
      .select("productGroupId color name fabric description originalPrice discountedPrice sizes images createdAt status")
      .lean();

    const groupMap = new Map<string, any>();

    for (const p of products as any[]) {
      const groupId = p.productGroupId || String(p._id);

      if (!groupMap.has(groupId)) {
        const coverImg =
          p.images?.find((img: any) => img.isCover)?.url ||
          p.images?.[0]?.url ||
          "";

        groupMap.set(groupId, {
          productGroupId: groupId,
          name: p.name || "Untitled Design",
          fabric: p.fabric || "",
          description: p.description || "",
          originalPrice: Number(p.originalPrice ?? 0),
          discountedPrice: Number(p.discountedPrice ?? p.originalPrice ?? 0),
          sizes: Array.isArray(p.sizes) ? p.sizes : [],
          coverImage: coverImg,
          variantCount: 0,
          colors: [],
          latestCreatedAt: p.createdAt ? new Date(p.createdAt).toISOString() : new Date().toISOString(),
        });
      }

      const group = groupMap.get(groupId);
      group.variantCount += 1;
      if (p.color && !group.colors.includes(p.color)) {
        group.colors.push(p.color);
      }
    }

    const groups = Array.from(groupMap.values());

    return NextResponse.json({
      success: true,
      count: groups.length,
      groups,
    });
  } catch (error: any) {
    console.error("Failed to fetch product groups:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to fetch product groups" },
      { status: 500 }
    );
  }
}
