import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Sale, CreateSalePayload, DailyStats } from '../../core/models/sale.model';
import { PaginatedResponse } from '../../core/models/user.model';

export interface SaleFilters {
  customerId?: string;
  status?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  limit?: number;
}

@Injectable({ providedIn: 'root' })
export class SalesService {
  private readonly apiUrl = `${environment.apiUrl}/sales`;

  constructor(private http: HttpClient) {}

  create(payload: CreateSalePayload): Observable<Sale> {
    return this.http.post<Sale>(this.apiUrl, payload);
  }

  getAll(filters: SaleFilters = {}): Observable<PaginatedResponse<Sale>> {
    let params = new HttpParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') params = params.set(k, String(v));
    });
    return this.http.get<PaginatedResponse<Sale>>(this.apiUrl, { params });
  }

  getOne(id: string): Observable<Sale> {
    return this.http.get<Sale>(`${this.apiUrl}/${id}`);
  }

  getDailyStats(): Observable<DailyStats> {
    return this.http.get<DailyStats>(`${this.apiUrl}/daily-stats`);
  }
}