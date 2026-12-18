import { z } from "zod"

import { businessTypeSchema } from "./setup-config"

export const productCategorySchema = z.string().min(1)

export const catalogProductVariantSchema = z.object({
  id: z.string().min(1),
  code: z.string().min(1),
  label: z.string().min(1),
  size: z.string().optional(),
  color: z.string().optional(),
  stockQuantity: z.number().int().nonnegative(),
  priceMinor: z.number().int().nonnegative().optional(),
})

export const productSaleModeSchema = z.enum(["unit", "weight", "variant"])

export const catalogProductSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    businessType: businessTypeSchema,
    category: productCategorySchema,
    code: z.string().min(1),
    priceMinor: z.number().int().nonnegative(),
    saleMode: productSaleModeSchema,
    unitLabel: z.string().min(1),
    stockQuantity: z.number().nonnegative(),
    variants: z.array(catalogProductVariantSchema),
    collection: z.string().nullable(),
    shortLabel: z.string().min(1),
    color: z.string().min(1),
    isDemo: z.boolean(),
  })
  .superRefine((product, context) => {
    if (product.saleMode === "variant" && product.variants.length === 0) {
      context.addIssue({
        code: "custom",
        message: "Variant products must include at least one variant.",
        path: ["variants"],
      })
    }

    if (product.saleMode !== "variant" && product.variants.length > 0) {
      context.addIssue({
        code: "custom",
        message: "Only variant products may include variants.",
        path: ["variants"],
      })
    }

    const variantIds = product.variants.map((variant) => variant.id)
    const variantCodes = product.variants.map((variant) => variant.code)
    if (
      new Set(variantIds).size !== variantIds.length ||
      new Set(variantCodes).size !== variantCodes.length
    ) {
      context.addIssue({
        code: "custom",
        message: "Variant identifiers and barcodes must be unique per product.",
        path: ["variants"],
      })
    }
  })

export type CatalogProductVariant = z.infer<typeof catalogProductVariantSchema>
export type CatalogProduct = z.infer<typeof catalogProductSchema>

export const demoCatalog: CatalogProduct[] = [
  {
    id: "rice-5kg",
    name: "Arroz extra",
    businessType: "retail",
    category: "Mercearia",
    code: "5601001001012",
    priceMinor: 45000,
    saleMode: "unit",
    unitLabel: "saco",
    stockQuantity: 24,
    variants: [],
    collection: null,
    shortLabel: "5 kg",
    color: "sand",
    isDemo: true,
  },
  {
    id: "sugar-1kg",
    name: "Açúcar branco",
    businessType: "retail",
    category: "Mercearia",
    code: "5601001001029",
    priceMinor: 9500,
    saleMode: "unit",
    unitLabel: "un.",
    stockQuantity: 30,
    variants: [],
    collection: null,
    shortLabel: "1 kg",
    color: "rose",
    isDemo: true,
  },
  {
    id: "oil-1l",
    name: "Óleo vegetal",
    businessType: "retail",
    category: "Mercearia",
    code: "5601001001036",
    priceMinor: 13500,
    saleMode: "unit",
    unitLabel: "un.",
    stockQuantity: 18,
    variants: [],
    collection: null,
    shortLabel: "1 L",
    color: "gold",
    isDemo: true,
  },
  {
    id: "beans-1kg",
    name: "Feijão manteiga",
    businessType: "retail",
    category: "Mercearia",
    code: "5601001001043",
    priceMinor: 18000,
    saleMode: "unit",
    unitLabel: "un.",
    stockQuantity: 20,
    variants: [],
    collection: null,
    shortLabel: "1 kg",
    color: "plum",
    isDemo: true,
  },
  {
    id: "water-15l",
    name: "Água mineral",
    businessType: "retail",
    category: "Bebidas",
    code: "5601001001050",
    priceMinor: 4500,
    saleMode: "unit",
    unitLabel: "un.",
    stockQuantity: 40,
    variants: [],
    collection: null,
    shortLabel: "1,5 L",
    color: "blue",
    isDemo: true,
  },
  {
    id: "milk-1l",
    name: "Leite UHT",
    businessType: "retail",
    category: "Bebidas",
    code: "5601001001067",
    priceMinor: 11000,
    saleMode: "unit",
    unitLabel: "un.",
    stockQuantity: 25,
    variants: [],
    collection: null,
    shortLabel: "1 L",
    color: "mint",
    isDemo: true,
  },
  {
    id: "soap-1kg",
    name: "Detergente em pó",
    businessType: "retail",
    category: "Higiene",
    code: "5601001001074",
    priceMinor: 15000,
    saleMode: "unit",
    unitLabel: "un.",
    stockQuantity: 15,
    variants: [],
    collection: null,
    shortLabel: "1 kg",
    color: "blue",
    isDemo: true,
  },
  {
    id: "biscuits-200g",
    name: "Bolacha Maria",
    businessType: "retail",
    category: "Mercearia",
    code: "5601001001081",
    priceMinor: 6500,
    saleMode: "unit",
    unitLabel: "un.",
    stockQuantity: 36,
    variants: [],
    collection: null,
    shortLabel: "200 g",
    color: "gold",
    isDemo: true,
  },
  {
    id: "tomato-bulk",
    name: "Tomate a granel",
    businessType: "retail",
    category: "Hortícolas",
    code: "5601001001098",
    priceMinor: 7000,
    saleMode: "weight",
    unitLabel: "kg",
    stockQuantity: 12.5,
    variants: [],
    collection: null,
    shortLabel: "kg",
    color: "rose",
    isDemo: true,
  },
  {
    id: "tshirt-basic",
    name: "T-shirt básica",
    businessType: "boutique",
    category: "Vestuário",
    code: "5602001000001",
    priceMinor: 125000,
    saleMode: "variant",
    unitLabel: "un.",
    stockQuantity: 0,
    variants: [
      {
        id: "tshirt-basic-s-black",
        code: "5602001000018",
        label: "S · Preto",
        size: "S",
        color: "Preto",
        stockQuantity: 4,
      },
      {
        id: "tshirt-basic-m-black",
        code: "5602001000025",
        label: "M · Preto",
        size: "M",
        color: "Preto",
        stockQuantity: 6,
      },
      {
        id: "tshirt-basic-l-white",
        code: "5602001000032",
        label: "L · Branco",
        size: "L",
        color: "Branco",
        stockQuantity: 3,
      },
    ],
    collection: "Básicos",
    shortLabel: "S · M · L",
    color: "rose",
    isDemo: true,
  },
  {
    id: "jeans-straight",
    name: "Calça jeans reta",
    businessType: "boutique",
    category: "Vestuário",
    code: "5602001000100",
    priceMinor: 249900,
    saleMode: "variant",
    unitLabel: "un.",
    stockQuantity: 0,
    variants: [
      {
        id: "jeans-straight-38",
        code: "5602001000117",
        label: "38 · Azul",
        size: "38",
        color: "Azul",
        stockQuantity: 2,
      },
      {
        id: "jeans-straight-40",
        code: "5602001000124",
        label: "40 · Azul",
        size: "40",
        color: "Azul",
        stockQuantity: 5,
      },
      {
        id: "jeans-straight-42",
        code: "5602001000131",
        label: "42 · Azul",
        size: "42",
        color: "Azul",
        stockQuantity: 1,
      },
    ],
    collection: "Denim",
    shortLabel: "38 · 40 · 42",
    color: "blue",
    isDemo: true,
  },
]
