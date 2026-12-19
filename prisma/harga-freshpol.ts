// Daftar harga resmi FreshPol (dari papan harga outlet, Desember 2026).
import type { ServiceUnit } from "@prisma/client";

export const FRESHPOL_SERVICES: { name: string; unit: ServiceUnit; price: number; durationHours: number; minQuantity: number }[] = [
  { name: "Cuci setrika reguler (3 hari)", unit: "KG", price: 6000, durationHours: 72, minQuantity: 3 },
  { name: "Cuci setrika express 2 hari", unit: "KG", price: 9000, durationHours: 48, minQuantity: 3 },
  { name: "Cuci setrika express 1 hari", unit: "KG", price: 10000, durationHours: 24, minQuantity: 2 },
  { name: "Cuci setrika express 6 jam", unit: "KG", price: 12000, durationHours: 6, minQuantity: 2 },
  { name: "Cuci lipat reguler (3 hari)", unit: "KG", price: 4500, durationHours: 72, minQuantity: 3 },
  { name: "Cuci lipat express 2 hari", unit: "KG", price: 6000, durationHours: 48, minQuantity: 3 },
  { name: "Cuci lipat express 1 hari", unit: "KG", price: 8000, durationHours: 24, minQuantity: 3 },
  { name: "Cuci lipat express 6 jam", unit: "KG", price: 9000, durationHours: 6, minQuantity: 3 },
  { name: "Setrika reguler (3 hari)", unit: "KG", price: 5000, durationHours: 72, minQuantity: 3 },
  { name: "Setrika express 2 hari", unit: "KG", price: 7000, durationHours: 48, minQuantity: 3 },
  { name: "Setrika express 1 hari", unit: "KG", price: 9000, durationHours: 24, minQuantity: 3 },
];
