import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  InventoryMovement, KardexResponse,
  StockSummary, CreateMovementPayload, MovementFilters,
} from '../../core/models/inventory.model';
import { PaginatedResponse } from '../../core/models/user.model';

@Injectable({ providedIn: 'root' })
export class InventoryService {
  private readonly apiUrl = `${environment.apiUrl}/inventory`;

  constructor(private http: HttpClient) {}

  createMovement(payload: CreateMovementPayload): Observable<InventoryMovement> {
    return this.http.post<InventoryMovement>(`${this.apiUrl}/movements`, payload);
  }

  getMovements(filters: MovementFilters = {}): Observable<PaginatedResponse<InventoryMovement>> {
    let params = new HttpParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') params = params.set(k, String(v));
    });
    return this.http.get<PaginatedResponse<InventoryMovement>>(
      `${this.apiUrl}/movements`, { params },
    );
  }

  getKardex(productId: string): Observable<KardexResponse> {
    return this.http.get<KardexResponse>(`${this.apiUrl}/kardex/${productId}`);
  }

  getStockSummary(): Observable<StockSummary> {
    return this.http.get<StockSummary>(`${this.apiUrl}/summary`);
  }
}