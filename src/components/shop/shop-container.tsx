"use client";

import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { ShopHero } from "./shop-hero";
import { ShopToolbar, type SortOption } from "./shop-toolbar";
import { ShopCard, type ShopProduct } from "./shop-card";
import { ShopSkeleton } from "./shop-skeleton";
import { ShopEmptyState, ShopErrorState } from "./shop-states";
import { ShopBenefits } from "./shop-benefits";
import { ShopPagination } from "./shop-pagination";

const GROUPS_PER_PAGE = 8;

interface ProductGroup {
  productGroupId: string;
  variants: ShopProduct[];
  latestCreatedAt: number;
  minPrice: number;
  maxPrice: number;
  isFeatured: boolean;
}

interface ShopContainerProps {
  initialProducts?: ShopProduct[];
}

export function ShopContainer({ initialProducts }: ShopContainerProps = {}) {
  const searchParams = useSearchParams();
  const urlQuery = searchParams.get("q") || searchParams.get("search") || "";

  const [products, setProducts] = useState<ShopProduct[]>(initialProducts || []);
  const [isLoading, setIsLoading] = useState<boolean>(
    !initialProducts || initialProducts.length === 0
  );
  const [error, setError] = useState<string | null>(null);
  const [isRetrying, setIsRetrying] = useState<boolean>(false);

  // Filter and sort state - initialized from URL if present
  const [searchQuery, setSearchQuery] = useState<string>(urlQuery);
  const [sortBy, setSortBy] = useState<SortOption>("newest");
  const [currentPage, setCurrentPage] = useState<number>(1);
  const gridTopRef = useRef<HTMLDivElement>(null);

  // Keep searchQuery in sync if user navigates with different search params
  useEffect(() => {
    setSearchQuery(urlQuery);
  }, [urlQuery]);

  // Reset to page 1 whenever search query or sort option changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, sortBy]);

  const productsRef = useRef<ShopProduct[]>([]);
  productsRef.current = products;

  // Fetch real products from the existing API endpoint
  const fetchProducts = useCallback(async () => {
    try {
      setError(null);
      if (productsRef.current.length === 0) {
        setIsLoading(true);
      } else {
        setIsRetrying(true);
      }

      const res = await fetch("/api/products");

      if (!res.ok) {
        throw new Error(`Failed to fetch products (status: ${res.status})`);
      }

      const data = await res.json();

      if (!data.success || !Array.isArray(data.products)) {
        throw new Error(data.error || "Invalid response format from server");
      }

      // CRITICAL: Only active products are visible to customers.
      // Draft products are strictly filtered out and never displayed.
      const activeProducts: ShopProduct[] = data.products.filter(
        (product: ShopProduct) => product.status === "active"
      );

      setProducts(activeProducts);
    } catch (err: unknown) {
      console.error("Error fetching shop products:", err);
      setError("Unable to load products. Please check connection and retry.");
    } finally {
      setIsLoading(false);
      setIsRetrying(false);
    }
  }, []);

  useEffect(() => {
    // Only fetch if initialProducts were not provided by the server
    if (!initialProducts || initialProducts.length === 0) {
      fetchProducts();
    }
  }, [fetchProducts, initialProducts]);

  // Filter active products by Featured (when selected) and Search Query (name, description, fabric, color)
  const filteredProducts = useMemo(() => {
    let result = products;

    // Filter strictly for featured products when "featured" is selected
    if (sortBy === "featured") {
      result = result.filter((p) => p.isFeatured === true);
    }

    const trimmedQuery = searchQuery.trim().toLowerCase();
    if (!trimmedQuery) return result;

    return result.filter((product) => {
      // 1. Match name
      const nameMatch =
        typeof product.name === "string" &&
        product.name.toLowerCase().includes(trimmedQuery);

      // 2. Match fabric
      const fabricMatch =
        typeof product.fabric === "string" &&
        product.fabric.toLowerCase().includes(trimmedQuery);

      // 3. Match description
      const descMatch =
        typeof product.description === "string" &&
        product.description.toLowerCase().includes(trimmedQuery);

      // 4. Match color variant
      const colorMatch =
        typeof product.color === "string" &&
        product.color.toLowerCase().includes(trimmedQuery);

      return nameMatch || fabricMatch || descMatch || colorMatch;
    });
  }, [products, searchQuery, sortBy]);

  // Group matching products by productGroupId and sort both groups and inner color variants
  const sortedGroups = useMemo(() => {
    const groupMap = new Map<string, ProductGroup>();

    for (const p of filteredProducts) {
      const groupId = p.productGroupId || p._id;
      const price = Number(p.discountedPrice || p.originalPrice || 0);
      const time = new Date(p.createdAt).getTime();

      if (!groupMap.has(groupId)) {
        groupMap.set(groupId, {
          productGroupId: groupId,
          variants: [],
          latestCreatedAt: time,
          minPrice: price,
          maxPrice: price,
          isFeatured: Boolean(p.isFeatured),
        });
      }

      const group = groupMap.get(groupId)!;
      group.variants.push(p);
      if (time > group.latestCreatedAt) group.latestCreatedAt = time;
      if (price < group.minPrice) group.minPrice = price;
      if (price > group.maxPrice) group.maxPrice = price;
      if (p.isFeatured) group.isFeatured = true;
    }

    // Sort variants within each design group (e.g. oldest creation first or color name)
    for (const group of groupMap.values()) {
      group.variants.sort((a, b) => {
        const timeA = new Date(a.createdAt).getTime();
        const timeB = new Date(b.createdAt).getTime();
        if (timeA !== timeB) return timeA - timeB;
        return (a.color || "").localeCompare(b.color || "");
      });
    }

    const groups = Array.from(groupMap.values());

    switch (sortBy) {
      case "price-asc":
        return groups.sort((a, b) => a.minPrice - b.minPrice);

      case "price-desc":
        return groups.sort((a, b) => b.maxPrice - a.maxPrice);

      case "featured":
        return groups.sort((a, b) => {
          if (a.isFeatured !== b.isFeatured) {
            return a.isFeatured ? -1 : 1;
          }
          return b.latestCreatedAt - a.latestCreatedAt;
        });

      case "newest":
      default:
        return groups.sort((a, b) => b.latestCreatedAt - a.latestCreatedAt);
    }
  }, [filteredProducts, sortBy]);

  // Group-level pagination: operate over groups so all variants of a design are NEVER split across pages
  const totalPages = Math.ceil(sortedGroups.length / GROUPS_PER_PAGE);
  const safeCurrentPage = Math.min(Math.max(1, currentPage), Math.max(1, totalPages));
  const startIndex = (safeCurrentPage - 1) * GROUPS_PER_PAGE;
  const pageGroups = sortedGroups.slice(startIndex, startIndex + GROUPS_PER_PAGE);
  const paginatedProducts = pageGroups.flatMap((group) => group.variants);

  const handlePageChange = (newPage: number) => {
    if (newPage < 1 || newPage > totalPages) return;
    setCurrentPage(newPage);
    if (gridTopRef.current) {
      const top = gridTopRef.current.getBoundingClientRect().top + window.scrollY - 90;
      window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
    }
  };


  return (
    <div className="w-full">
      {/* Editorial Shop Hero Section */}
      <ShopHero />

      {/* Main Shop Content Area */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 sm:pb-24">
        {/* Search, Sort, and Dynamic Count Toolbar */}
        {!isLoading && !error && (
          <ShopToolbar
            totalVisible={filteredProducts.length}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            sortBy={sortBy}
            onSortChange={setSortBy}
          />
        )}

        {/* 1. Loading State */}
        {isLoading && <ShopSkeleton count={8} />}

        {/* 2. Error State */}
        {!isLoading && error && (
          <ShopErrorState
            onRetry={fetchProducts}
            isRetrying={isRetrying}
          />
        )}

        {/* 3. Empty State: No active products exist in the store */}
        {!isLoading && !error && products.length === 0 && (
          <ShopEmptyState type="no-products" />
        )}

        {/* 4. Empty State: Active products exist, but search query or featured filter returned 0 matches */}
        {!isLoading &&
          !error &&
          products.length > 0 &&
          filteredProducts.length === 0 && (
            <ShopEmptyState
              type={
                sortBy === "featured" && !searchQuery.trim()
                  ? "no-featured"
                  : "no-search-results"
              }
              searchQuery={searchQuery}
              onClearSearch={() => {
                setSearchQuery("");
                if (sortBy === "featured") {
                  setSortBy("newest");
                }
              }}
            />
          )}

        {/* Target anchor for smooth scroll on pagination */}
        <div ref={gridTopRef} />

        {/* 5. Product Grid: Desktop 4-col, Tablet 3-col, Mobile 2-col */}
        {!isLoading && !error && filteredProducts.length > 0 && (
          <>
            <div
              aria-label="Products Catalogue"
              className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6 lg:gap-8"
            >
              {paginatedProducts.map((product, index) => (
                <ShopCard
                  key={product._id}
                  product={product}
                  priority={index < 4}
                />
              ))}
            </div>

            {/* Shop Pagination */}
            <ShopPagination
              currentPage={safeCurrentPage}
              totalPages={totalPages}
              totalItems={sortedGroups.length}
              itemsPerPage={GROUPS_PER_PAGE}
              itemLabel="designs"
              onPageChange={handlePageChange}
            />
          </>
        )}

        {/* 6. Shop Benefit & Trust Cards */}
        <ShopBenefits />
      </div>
    </div>
  );
}

export default ShopContainer;
