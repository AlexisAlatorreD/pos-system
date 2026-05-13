export interface DashboardMetrics {
  daily:   { sales: number; revenue: number };
  monthly: { sales: number; revenue: number };
  totalProducts:   number;
  lowStockProducts: number;
}

export interface SalesChartPoint {
  date?:    string;
  month?:   string;
  hour?:    number;
  count:    number;
  revenue:  number;
}

export interface TopProduct {
  id:            string;
  name:          string;
  totalQuantity: number;
  totalRevenue:  number;
}

export interface LowStockProduct {
  id:       string;
  name:     string;
  stock:    number;
  category: { name: string };
}