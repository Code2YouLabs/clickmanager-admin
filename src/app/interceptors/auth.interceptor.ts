import { DOCUMENT } from '@angular/common';
import {
  HttpErrorResponse,
  HttpEvent,
  HttpHandler,
  HttpInterceptor,
  HttpRequest,
} from '@angular/common/http';
import { Inject, Injectable } from '@angular/core';
import { Observable, catchError, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthTokenStorageService } from '../services/auth-token-storage.service';
import { AuthService } from '../services/auth.service';
import { isProtectedAdminApiUrl } from './admin-api-url';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  constructor(
    @Inject(DOCUMENT) private readonly document: Document,
    private readonly tokenStorage: AuthTokenStorageService,
    private readonly authService: AuthService,
  ) {}

  intercept(req: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    const trusted = isProtectedAdminApiUrl(
      req.url,
      environment.apiUrl,
      this.document.URL,
      this.document.baseURI,
      environment.production,
    );
    if (!trusted) {
      return next.handle(req);
    }

    const token = this.tokenStorage.getToken();
    const desafioMfa = req.method === 'POST' && /\/api\/admin\/auth\/mfa\/(configurar|confirmar|validar)$/.test(new URL(req.url, this.document.baseURI).pathname);
    const authorization = desafioMfa ? req.headers.get('Authorization') : null;
    const request = authorization || token ? req.clone({
      setHeaders: { Authorization: authorization ?? `Bearer ${token}` },
      // The protected API returns data directly. Do not forward a bearer through redirects.
      redirect: 'error',
    }) : req.headers.has('Authorization') ? req.clone({ headers: req.headers.delete('Authorization') }) : req;

    return next.handle(request).pipe(
      catchError((error: HttpErrorResponse) => {
        if (error.status === 401 && !authorization && token === this.tokenStorage.getToken()) {
          this.authService.encerrarSessaoLocal();
        }

        return throwError(() => error);
      }),
    );
  }
}
