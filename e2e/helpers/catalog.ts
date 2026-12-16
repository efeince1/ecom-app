import { PrismaClient } from '@prisma/client'

// Read-only: these helpers never change the catalog (it is the live shop)
const prisma = new PrismaClient() // DATABASE_URL is loaded in playwright.config.ts

const SELECT = { id: true, name: true, category: true } as const

/** The newest active product (the catalog changes, so no fixed id) */
export async function findActiveProduct() {
  const product = await prisma.product.findFirst({ where: { isActive: true }, orderBy: { createdAt: 'desc' }, select: SELECT })
  if (!product) throw new Error('The catalog has no active product')
  return product
}

/** A draft product, or null when the catalog has none */
export async function findDraftProduct() {
  return prisma.product.findFirst({ where: { isActive: false }, select: SELECT })
}

export async function disconnectCatalog() {
  await prisma.$disconnect()
}
