import { inject } from '@angular/core';
import { RedirectFunction, Router, Routes } from '@angular/router';
import { BlankComponent } from './layouts/blank/blank.component';
import { AuthGuard } from './pages/authentication/guards/auth.guard';
import { AppBoxedLoginComponent } from './pages/authentication/boxed-login/boxed-login.component';

function redirecionar(destino: string, chamado = false): RedirectFunction {
  return ({ params, queryParams, fragment }) => inject(Router).createUrlTree([destino], {
    queryParams: chamado ? { ...queryParams, gestao_chamados_id: params['id'] } : queryParams,
    fragment: fragment ?? undefined,
  });
}

const aliases: Record<string, string> = {
  dashboard: 'dashboard',
  empresas: 'empresas',
  leads: 'leads',
  adocao: 'adocao',
  chamados: 'chamados',
  atividades: 'atividades',
  administradores: 'administradores',
  'minha-conta': 'minha-conta',
  notificacoes: 'notificacoes',
  configuracoes: 'configuracoes',
  planos: 'planos',
  cupons: 'beneficios/operacoes-legadas',
  pagamentos: 'pagamentos/legados',
  'landing-acessos': 'landing-acessos',
  'demo-smartcalc': 'demo-smartcalc',
};

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: redirecionar('/v2/dashboard') },
  {
    path: 'v2',
    loadChildren: () => import('./v2/v2.routes').then(m => m.V2_ROUTES),
  },
  ...Object.entries(aliases).map(([path, destino]): Routes[number] => ({
    path, pathMatch: 'full', redirectTo: redirecionar('/v2/' + destino),
  })),
  { path: 'chamados/:id', pathMatch: 'full', redirectTo: redirecionar('/v2/chamados', true) },
  ...['onboarding/catalogo', 'page/onboarding/catalogo'].map((path): Routes[number] => ({
    path,
    children: [
      { path: '', pathMatch: 'full', redirectTo: redirecionar('/v2/biblioteca') },
      { path: '**', redirectTo: redirecionar('/v2/biblioteca') },
    ],
  })),
  {
    path: '',
    component: BlankComponent,
    canActivateChild: [AuthGuard],
    children: [{
      path: 'alterar-senha',
      loadComponent: () => import('./pages/administradores/minha-conta.component')
        .then(m => m.MinhaContaComponent),
      data: { trocaObrigatoria: true },
    }],
  },
  {
    path: '',
    component: BlankComponent,
    children: [
      { path: 'login', component: AppBoxedLoginComponent },
      {
        path: 'authentication',
        loadChildren: () => import('./pages/authentication/authentication.routes').then(m => m.AuthenticationRoutes),
      },
    ],
  },
  { path: '**', redirectTo: 'authentication/error' },
];
