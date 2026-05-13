import { Product } from './product.model';

export interface SaleDetail {
  id: string;
  productId: string;
  product: Product;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface Sale {
  id: string;
  customerId?: string;
  customer?: { id: string; name: string };
  userId: string;
  user?: { id: string; name: string };
  subtotal: number;
  taxRate: number;
  tax: number;
  total: number;
  status: string;
  notes?: string;
  details: SaleDetail[];
  createdAt: string;
}

// Carrito local — no viene del backend
export interface CartItem {
  product: Product;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface CreateSalePayload {
  customerId?: string;
  items: { productId: string; quantity: number }[];
  notes?: string;
}

export interface DailyStats {
  totalSales: number;
  totalRevenue: number;
  totalItems: number;
  salesByHour: { hour: number; count: number; revenue: number }[];
}