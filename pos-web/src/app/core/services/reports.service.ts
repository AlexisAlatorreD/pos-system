import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class ReportsService {
  private readonly url = `${environment.apiUrl}/reports`;
  constructor(private http: HttpClient) {}

  getSalesReport(dateFrom?: string, dateTo?: string): Observable<any> {
    let params = new HttpParams();
    if (dateFrom) params = params.set('dateFrom', dateFrom);
    if (dateTo)   params = params.set('dateTo',   dateTo);
    return this.http.get(`${this.url}/sales`, { params });
  }

  getTopProductsReport(dateFrom?: string, dateTo?: string): Observable<any> {
    let params = new HttpParams();
    if (dateFrom) params = params.set('dateFrom', dateFrom);
    if (dateTo)   params = params.set('dateTo',   dateTo);
    return this.http.get(`${this.url}/top-products`, { params });
  }

  getInventoryReport(): Observable<any> {
    return this.http.get(`${this.url}/inventory`);
  }
}