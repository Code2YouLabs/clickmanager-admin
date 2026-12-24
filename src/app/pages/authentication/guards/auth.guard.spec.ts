import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '../../../services/auth.service';
import { AuthGuard } from './auth.guard';

describe('AuthGuard da administração', () => {
  it('bloqueia URL direta no primeiro acesso até a troca obrigatória', () => {
    const auth = { carregarConta: () => of({ trocaObrigatoria: true }) };
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: AuthService, useValue: auth }],
    });
    const guard = TestBed.inject(AuthGuard);
    const router = TestBed.inject(Router);
    guard.canActivateChild({ data: {} } as any, { url: '/empresas' } as any)
      .subscribe(result => expect(router.serializeUrl(result as any)).toBe('/alterar-senha?continuar=%2Fempresas'));
    guard.canActivateChild({ data: { trocaObrigatoria: true } } as any, { url: '/alterar-senha' } as any)
      .subscribe(result => expect(result).toBeTrue());
  });
});
