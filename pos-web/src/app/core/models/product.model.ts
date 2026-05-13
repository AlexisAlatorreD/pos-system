export interface Category {
  id: string;
  name: string;
  description?: string;
  isActive: boolean;
}

export interface Product {
  id: string;
  name: string;
  barcode?: string;
  description?: string;
  price: number;
  stock: number;
  imageUrl?: string;
  isActive: boolean;
  categoryId: string;
  category: Category;
  createdAt: string;
}

export interface CreateProductPayload {
  name: string;
  barcode?: string;
  description?: string;
  price: number;
  stock?: number;
  imageUrl?: string;
  categoryId: string;
}

export interface UpdateProductPayload extends Partial<CreateProductPayload> {}

export interface ProductFilters {
  search?: string;
  categoryId?: string;
  isActive?: boolean;
  lowStock?: boolean;
  page?: number;
  limit?: number;
}