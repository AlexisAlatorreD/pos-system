import { Product } from './product.model';

export enum MovementType {
  IN  = 'IN',
  OUT = 'OUT',
}

export interface InventoryMovement {
  id: string;
  productId: string;
  product: Product;
  type: MovementType;
  quantity: number;
  reason?: string;
  createdAt: string;
  user?: { id: string; name: string };
}

export interface KardexEntry {
  date: string;
  type: MovementType;
  quantity: number;
  reason: string;
  stockBefore: number;
  stockAfter: number;
}

export interface KardexResponse {
  product: Product;
  currentStock: number;
  movements: KardexEntry[];
}

export interface StockSummary {
  totalProducts: number;
  lowStockProducts: number;
  outOfStockProducts: number;
  products: Product[];
}

export interface CreateMovementPayload {
  productId: string;
  type: MovementType;
  quantity: number;
  reason?: string;
}

export interface MovementFilters {
  productId?: string;
  type?: MovementType;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  limit?: number;
}