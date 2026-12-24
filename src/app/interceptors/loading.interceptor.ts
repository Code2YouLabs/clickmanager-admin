import { Injectable } from '@angular/core';
import { HttpContextToken, HttpInterceptor, HttpRequest, HttpHandler, HttpEvent } from '@angular/common/http';
import { Observable, defer, finalize, timeout } from 'rxjs';
import { LoadingService } from 'src/app/services/loading.service';

export const LOCAL_HTTP_LOADING = new HttpContextToken(() => false);

@Injectable()
export class LoadingInterceptor implements HttpInterceptor {

  constructor(private loadingService: LoadingService) {}

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    if (!req.url.includes('/api/')) {
      return next.handle(req);
    }

    if (req.context.get(LOCAL_HTTP_LOADING)) {
      return defer(() => next.handle(req)).pipe(timeout({ first: 30000 }));
    }

    return defer(() => {
      this.loadingService.show();
      return defer(() => next.handle(req)).pipe(
        timeout({ first: 30000 }),
        finalize(() => this.loadingService.hide())
      );
    });
  }
}
