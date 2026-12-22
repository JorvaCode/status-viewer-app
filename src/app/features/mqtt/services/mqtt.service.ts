import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '@core/config/api-config';
import { PublishMqttRequest } from '../models/mqtt.models';

@Injectable({
  providedIn: 'root',
})
export class MqttService {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = inject(API_BASE_URL).replace(/\/+$/, '');

  publish(request: PublishMqttRequest): Observable<string> {
    const params = new HttpParams().set('topic', request.topic).set('message', request.message);

    return this.http.post(`${this.apiBaseUrl}/mqtt/publish`, null, {
      params,
      responseType: 'text',
    });
  }
}
