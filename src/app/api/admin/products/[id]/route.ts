import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import mongoose from "mongoose";
import connectDB from "@/lib/connect";
import Product from "@/models/Product";
import { uploadToCloudinary, deleteFromCloudinary } from "@/lib/cloudinary";
import { calculateDiscountPercentage } from "@/lib/utils";

// Helper to validate ObjectId
function isValidObjectId(id: string) {
  return mongoose.Types.ObjectId.isValid(id);
}

// GET: Fetch a single product by ID
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (!isValidObjectId(id)) {
      return NextResponse.json(
        { success: false, error: "Invalid product ID." },
        { status: 400 }
      );
    }

    await connectDB();
    const product = await Product.findById(id).lean();

    if (!product) {
      return NextResponse.json(
        { success: false, error: "Product not found." },
        { status: 404 }
      );
    }

    const p = product as any;
    const { searchParams } = new URL(request.url);
    const includeDrafts = searchParams.get("includeDrafts") === "true";

    // Draft products must NEVER be exposed publicly to customers
    if (p.status === "draft" && !includeDrafts) {
      return NextResponse.json(
        { success: false, error: "Product not found." },
        { status: 404 }
      );
    }

    const originalPrice = Number(p.originalPrice ?? p.price ?? 0);
    const discountedPrice = Number(p.discountedPrice ?? p.price ?? originalPrice);
    const percentageOff = calculateDiscountPercentage(originalPrice, discountedPrice);

    return NextResponse.json({
      success: true,
      product: {
        ...p,
        originalPrice,
        discountedPrice,
        percentageOff,
      },
    });
  } catch (error: any) {
    console.error("Failed to fetch product:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to fetch product." },
      { status: 500 }
    );
  }
}

// PUT: Update an existing product
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (!isValidObjectId(id)) {
      return NextResponse.json(
        { success: false, error: "Invalid product ID." },
        { status: 400 }
      );
    }

    await connectDB();

    let body: Record<string, any> = {};
    let replacementImageFile: File | null = null;

    const contentType = request.headers.get("content-type") || "";
    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const payloadRaw = formData.get("payload") as string | null;
      if (payloadRaw) {
        body = JSON.parse(payloadRaw);
      }
      const file = formData.get("image");
      if (file instanceof File && file.size > 0) {
        replacementImageFile = file;
      }
    } else {
      body = await request.json();
    }

    const {
      name,
      originalPrice,
      discountedPrice,
      fabric,
      description,
      sizes,
      sizeStock,
      status,
      isFeatured,
      productGroupId,
      color,
    } = body;

    const updateFields: Record<string, any> = {};

    if (name !== undefined) {
      if (!name || typeof name !== "string" || !name.trim()) {
        return NextResponse.json(
          { success: false, error: "Product name cannot be empty." },
          { status: 400 }
        );
      }
      updateFields.name = name.trim();
    }

    if (originalPrice !== undefined) {
      const num = Number(originalPrice);
      if (isNaN(num) || num <= 0) {
        return NextResponse.json(
          { success: false, error: "Original price must be greater than 0." },
          { status: 400 }
        );
      }
      updateFields.originalPrice = num;
    }

    if (discountedPrice !== undefined) {
      const num = Number(discountedPrice);
      if (isNaN(num) || num <= 0) {
        return NextResponse.json(
          { success: false, error: "Discounted price must be greater than 0." },
          { status: 400 }
        );
      }
      updateFields.discountedPrice = num;
    }

    // Price relationship validation
    if (updateFields.originalPrice !== undefined || updateFields.discountedPrice !== undefined) {
      const existingProduct = await Product.findById(id).lean();
      if (!existingProduct) {
        return NextResponse.json(
          { success: false, error: "Product not found." },
          { status: 404 }
        );
      }
      const finalOriginal =
        updateFields.originalPrice ?? (existingProduct as any).originalPrice ?? (existingProduct as any).price;
      const finalDiscounted =
        updateFields.discountedPrice ?? (existingProduct as any).discountedPrice ?? (existingProduct as any).price;

      if (finalDiscounted > finalOriginal) {
        return NextResponse.json(
          {
            success: false,
            error: "Discounted price cannot be greater than original price.",
          },
          { status: 400 }
        );
      }
    }

    if (fabric !== undefined) {
      updateFields.fabric = String(fabric).trim();
    }

    if (description !== undefined) {
      if (!description || typeof description !== "string" || !description.trim()) {
        return NextResponse.json(
          { success: false, error: "Description cannot be empty." },
          { status: 400 }
        );
      }
      updateFields.description = description.trim();
    }

    if (sizes !== undefined) {
      if (!Array.isArray(sizes) || sizes.length === 0) {
        return NextResponse.json(
          { success: false, error: "At least one size is required." },
          { status: 400 }
        );
      }
      updateFields.sizes = sizes;
    }

    if (sizeStock !== undefined) {
      if (Array.isArray(sizeStock)) {
        updateFields.sizeStock = sizeStock.map((item: any) => ({
          size: String(item.size).trim(),
          stock: Math.max(0, parseInt(item.stock, 10) || 0),
        }));
      }
    }

    if (status !== undefined) {
      updateFields.status = status === "draft" ? "draft" : "active";
    }

    if (isFeatured !== undefined) {
      updateFields.isFeatured = Boolean(isFeatured);
    }

    if (color !== undefined) {
      if (!color || typeof color !== "string" || !color.trim()) {
        return NextResponse.json(
          { success: false, error: "Color variant cannot be empty." },
          { status: 400 }
        );
      }
      updateFields.color = color.trim();
    }

    if (productGroupId !== undefined) {
      if (!productGroupId || typeof productGroupId !== "string" || !productGroupId.trim()) {
        return NextResponse.json(
          { success: false, error: "Product group ID cannot be empty." },
          { status: 400 }
        );
      }
      updateFields.productGroupId = productGroupId.trim();
    }

    let oldPublicIdToDelete: string | null = null;
    let newlyUploadedPublicId: string | null = null;

    if (replacementImageFile) {
      if (!replacementImageFile.type.startsWith("image/")) {
        return NextResponse.json(
          { success: false, error: "Uploaded file must be a valid image." },
          { status: 400 }
        );
      }
      if (replacementImageFile.size > 10 * 1024 * 1024) {
        return NextResponse.json(
          { success: false, error: "Image size must be less than 10MB." },
          { status: 400 }
        );
      }

      const existingProduct = await Product.findById(id).lean();
      if (!existingProduct) {
        return NextResponse.json(
          { success: false, error: "Product not found." },
          { status: 404 }
        );
      }

      const existingImages = Array.isArray((existingProduct as any).images)
        ? [...(existingProduct as any).images]
        : [];
      const coverIndex = existingImages.findIndex((img: any) => img.isCover);
      const targetIndex = coverIndex >= 0 ? coverIndex : 0;
      oldPublicIdToDelete = existingImages[targetIndex]?.publicId || null;

      const bytes = await replacementImageFile.arrayBuffer();
      const buffer = Buffer.from(bytes);
      const uploaded = await uploadToCloudinary(buffer, "behruz-fashion/products");
      newlyUploadedPublicId = uploaded.public_id;

      const newImageEntry = {
        url: uploaded.secure_url,
        publicId: uploaded.public_id,
        isCover: existingImages[targetIndex]?.isCover ?? true,
      };

      if (existingImages.length > 0) {
        existingImages[targetIndex] = newImageEntry;
        updateFields.images = existingImages;
      } else {
        updateFields.images = [newImageEntry];
      }
    }

    let updatedProduct: any;
    try {
      updatedProduct = await Product.findByIdAndUpdate(
        id,
        { $set: updateFields },
        { new: true, runValidators: true }
      ).lean();
    } catch (dbErr) {
      if (newlyUploadedPublicId) {
        await deleteFromCloudinary(newlyUploadedPublicId);
      }
      throw dbErr;
    }

    if (!updatedProduct) {
      if (newlyUploadedPublicId) {
        await deleteFromCloudinary(newlyUploadedPublicId);
      }
      return NextResponse.json(
        { success: false, error: "Product not found." },
        { status: 404 }
      );
    }

    // Only after DB update succeeds, delete the old image from Cloudinary
    if (oldPublicIdToDelete && oldPublicIdToDelete !== newlyUploadedPublicId) {
      try {
        await deleteFromCloudinary(oldPublicIdToDelete);
      } catch (deleteErr) {
        console.error("Failed to delete old Cloudinary image:", deleteErr);
      }
    }

    const p = updatedProduct as any;
    const finalOrig = Number(p.originalPrice ?? 0);
    const finalDisc = Number(p.discountedPrice ?? finalOrig);
    const percentageOff = calculateDiscountPercentage(finalOrig, finalDisc);

    try {
      revalidatePath("/shop");
      revalidatePath("/");
      revalidatePath("/admin/products");
      revalidatePath(`/products/${id}`);
    } catch (revalErr) {
      console.error("Path revalidation error:", revalErr);
    }

    return NextResponse.json({
      success: true,
      message: "Product updated successfully",
      product: {
        ...p,
        percentageOff,
      },
    });
  } catch (error: any) {
    console.error("Failed to update product:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to update product." },
      { status: 500 }
    );
  }
}

// DELETE: Delete a product and its images from Cloudinary
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (!isValidObjectId(id)) {
      return NextResponse.json(
        { success: false, error: "Invalid product ID." },
        { status: 400 }
      );
    }

    await connectDB();
    const product = await Product.findById(id);

    if (!product) {
      return NextResponse.json(
        { success: false, error: "Product not found." },
        { status: 404 }
      );
    }

    // Clean up images in Cloudinary
    if (product.images && Array.isArray(product.images)) {
      for (const img of product.images) {
        if (img.publicId) {
          try {
            await deleteFromCloudinary(img.publicId);
          } catch (cloudErr) {
            console.error(`Failed to delete image ${img.publicId} from Cloudinary:`, cloudErr);
          }
        }
      }
    }

    await Product.findByIdAndDelete(id);

    try {
      revalidatePath("/shop");
      revalidatePath("/");
      revalidatePath("/admin/products");
      revalidatePath(`/products/${id}`);
    } catch (revalErr) {
      console.error("Path revalidation error:", revalErr);
    }

    return NextResponse.json({
      success: true,
      message: "Product and associated images deleted successfully.",
    });
  } catch (error: any) {
    console.error("Failed to delete product:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to delete product." },
      { status: 500 }
    );
  }
}
