import { Injectable, inject } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivateChild, Router, RouterStateSnapshot } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { destinoAdmin } from '../../../services/destino-admin';
import { AuthService } from '../../../services/auth.service';

@Injectable({ providedIn: 'root' })
export class AuthGuard implements CanActivateChild {
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);

  canActivateChild(child: ActivatedRouteSnapshot, state: RouterStateSnapshot) {
    const obrigatoria = child.data['trocaObrigatoria'] === true;
    const login = this.router.createUrlTree(['/login'], {
      queryParams: obrigatoria && !child.queryParamMap?.has('continuar') ? {} : {
        continuar: destinoAdmin(obrigatoria ? child.queryParamMap.get('continuar') : state.url),
      },
    });

    return this.auth.carregarConta().pipe(
      map(conta => {
        if (!conta) return login;
        if (conta.trocaObrigatoria !== obrigatoria) {
          return conta.trocaObrigatoria
            ? this.router.createUrlTree(['/alterar-senha'], { queryParams: { continuar: destinoAdmin(state.url) } })
            : this.router.parseUrl(destinoAdmin(child.queryParamMap?.get('continuar')));
        }
        return true;
      }),
      catchError(() => of(login))
    );
  }
}
