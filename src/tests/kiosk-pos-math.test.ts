import { describe, it, expect } from "vitest";
import {
  calculatePosCartTotals,
  convertPosCurrency,
  calculatePosStockDeduction,
  DEFAULT_EXCHANGE_RATE,
} from "../components/nexus-pos-module";
import type { PosCartLineItem, PosCatalogItem } from "../lib/data-store";

const makeCatalogItem = (overrides: Partial<PosCatalogItem> = {}): PosCatalogItem => ({
  id: "pos-drink-1",
  name: "Isotonic Sports Drink",
  nameAr: "مشروب رياضي",
  category: "Hydration & Drinks",
  sku: "DRK-001",
  barcode: "6281000001",
  costPrice: 1.2,
  price: 3.5,
  taxRatePct: 10,
  stock: 20,
  lowStockThreshold: 5,
  active: true,
  ...overrides,
});

describe("Kiosk POS Cart Totals, Discounts, Stock Deduction & Multi-Currency Conversion Math", () => {
  it("calculates cart subtotal, item-level and cart-level discounts, VAT tax, and cash change due across currencies", () => {
    const line1: PosCartLineItem = {
      itemId: "pos-drink-1",
      name: "Isotonic Sports Drink",
      category: "Hydration & Drinks",
      quantity: 2,
      unitPrice: 5,
      itemDiscount: 1, // Line subtotal = 2*5 - 1 = 9
      taxRatePct: 10,
      taxAmount: 0.9,
      subtotal: 9,
    };
    const line2: PosCartLineItem = {
      itemId: "pos-snack-1",
      name: "Protein Bar",
      category: "Snacks & Nutrition",
      quantity: 3,
      unitPrice: 4,
      itemDiscount: 0, // Line subtotal = 12
      taxRatePct: 0,
      taxAmount: 0,
      subtotal: 12,
    };

    // Raw subtotal = 9 + 12 = 21; cartDiscount = 3; taxTotal = 0.9 -> Grand Total = 18.90
    const totals = calculatePosCartTotals({
      cart: [line1, line2],
      cartDiscount: 3,
      amountTendered: 20,
      paymentMethod: "Cash",
      exchangeRate: 0.92,
    });

    expect(totals.subtotal).toBe(21);
    expect(totals.discount).toBe(3);
    expect(totals.taxTotal).toBe(0.9);
    expect(totals.total).toBe(18.9);
    expect(totals.totalConverted).toBe(Number((18.9 * 0.92).toFixed(2)));
    expect(totals.changeDue).toBe(1.1);
    expect(totals.changeDueConverted).toBe(Number((1.1 * 0.92).toFixed(2)));
  });

  it("converts bidirectionally between base and secondary currency using the configured exchange rate", () => {
    const baseToSecondary = convertPosCurrency({ amountBase: 10, exchangeRate: 0.92 });
    expect(baseToSecondary.base).toBe(10);
    expect(baseToSecondary.secondary).toBe(9.2);

    const secondaryToBase = convertPosCurrency({ amountSecondary: 18.4, exchangeRate: 0.92 });
    expect(secondaryToBase.secondary).toBe(18.4);
    expect(secondaryToBase.base).toBe(20);

    const defaultRateConv = convertPosCurrency({ amountBase: 1 });
    expect(defaultRateConv.secondary).toBe(DEFAULT_EXCHANGE_RATE);
  });

  it("deducts physical inventory stock accurately, leaves unlimited pass items (>= 999) untouched, and throws on insufficient stock", () => {
    const drink = makeCatalogItem({ id: "pos-drink-1", stock: 15 });
    const dayPass = makeCatalogItem({
      id: "pos-pass-1",
      name: "Walk-In Day Pass",
      stock: 999,
      price: 15,
    });

    const cart: PosCartLineItem[] = [
      {
        itemId: "pos-drink-1",
        name: drink.name,
        category: drink.category,
        quantity: 4,
        unitPrice: drink.price,
        subtotal: 14,
      },
      {
        itemId: "pos-pass-1",
        name: dayPass.name,
        category: dayPass.category,
        quantity: 2,
        unitPrice: dayPass.price,
        subtotal: 30,
      },
    ];

    const res = calculatePosStockDeduction({
      catalogItems: [drink, dayPass],
      cart,
    });

    expect(res.updatedCatalog.find((i) => i.id === "pos-drink-1")?.stock).toBe(11);
    expect(res.updatedCatalog.find((i) => i.id === "pos-pass-1")?.stock).toBe(999);

    expect(() =>
      calculatePosStockDeduction({
        catalogItems: [makeCatalogItem({ id: "pos-drink-1", stock: 2 })],
        cart,
      }),
    ).toThrow(/Insufficient stock/);
  });
});
