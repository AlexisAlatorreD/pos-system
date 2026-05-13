import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  DashboardMetrics, SalesChartPoint,
  TopProduct, LowStockProduct,
} from '../../core/models/dashboard.model';

@Injectable({ providedIn: 'root' })
export class DashboardApiService {
  private readonly url = `${environment.apiUrl}/dashboard`;

  constructor(private http: HttpClient) {}

  getMetrics():        Observable<DashboardMetrics>    { return this.http.get<DashboardMetrics>(`${this.url}/metrics`); }
  getLast7Days():      Observable<SalesChartPoint[]>   { return this.http.get<SalesChartPoint[]>(`${this.url}/sales-last-7-days`); }
  getLast6Months():    Observable<SalesChartPoint[]>   { return this.http.get<SalesChartPoint[]>(`${this.url}/sales-last-6-months`); }
  getTopProducts():    Observable<TopProduct[]>        { return this.http.get<TopProduct[]>(`${this.url}/top-products`); }
  getLowStock():       Observable<LowStockProduct[]>   { return this.http.get<LowStockProduct[]>(`${this.url}/low-stock`); }
  getSalesByHour():    Observable<SalesChartPoint[]>   { return this.http.get<SalesChartPoint[]>(`${this.url}/sales-by-hour`); }
}