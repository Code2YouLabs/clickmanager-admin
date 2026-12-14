import { Routes } from '@angular/router';
import { AuthGuard } from '../pages/authentication/guards/auth.guard';

const listaComercial = () => import('./comercial/comercial-lista.component').then(m => m.ComercialListaComponent);
const modulos = () => import('./modulos/modulos-empresa.component').then(m => m.ModulosEmpresaComponent);
const auditoria = () => import('./auditoria/auditoria-lista.component').then(m => m.AuditoriaListaComponent);
const gestao = () => import('./gestao/gestao-lista.component').then(m => m.GestaoListaComponent);
const catalogo = () => import('./comercial/comercial-catalogo.component').then(m => m.ComercialCatalogoComponent);

export const V2_ROUTES: Routes = [{
  path: '',
  loadComponent: () => import('./v2-shell.component').then(m => m.V2ShellComponent),
  canActivateChild: [AuthGuard],
  children: [
    { path: '', pathMatch: 'full', redirectTo: 'empresas' },
    { path: 'comercial/ocorrencias', loadComponent: () => import('./comercial/ocorrencias-comerciais.component').then(m => m.OcorrenciasComerciaisComponent) },
    { path: 'comercial', loadComponent: () => import('./comercial/visao-comercial.component').then(m => m.VisaoComercialComponent) },
    { path: 'chamados', data: { gestao: 'chamados' }, loadComponent: gestao },
    { path: 'auditoria', loadComponent: auditoria },
    { path: 'atividades', data: { gestao: 'atividades' }, loadComponent: gestao },
    { path: 'experimentacao', data: { comercial: 'experimentacao' }, loadComponent: listaComercial },
    { path: 'planos', data: { comercial: 'planos' }, loadComponent: catalogo },
    { path: 'contratacoes', data: { comercial: 'contratacoes' }, loadComponent: listaComercial },
    { path: 'pagamentos', data: { comercial: 'pagamentos' }, loadComponent: listaComercial },
    { path: 'beneficios', data: { comercial: 'beneficios' }, loadComponent: catalogo },
    {
      path: 'empresas', pathMatch: 'full',
      loadComponent: () => import('./diretorio.component').then(m => m.DiretorioComponent),
    },
    {
      path: 'empresas/:empresaId',
      loadComponent: () => import('./contexto.component').then(m => m.ContextoComponent),
      children: [
        { path: '', pathMatch: 'full', redirectTo: 'visao-geral' },
        {
          path: 'visao-geral',
          loadComponent: () => import('./empresa-perfil.component').then(m => m.EmpresaPerfilComponent),
        },
        {
          path: 'dados', data: { cadastral: true },
          loadComponent: () => import('./empresa-perfil.component').then(m => m.EmpresaPerfilComponent),
        },
        { path: 'acesso', loadComponent: () => import('./comercial/comercial-acesso.component').then(m => m.ComercialAcessoComponent) },
        { path: 'contratacoes', data: { comercial: 'contratacoes' }, loadComponent: listaComercial },
        { path: 'pagamentos', data: { comercial: 'pagamentos' }, loadComponent: listaComercial },
        { path: 'beneficios', data: { comercial: 'beneficios' },
          loadComponent: () => import('./comercial/beneficios-contextuais.component').then(m => m.BeneficiosContextuaisComponent) },
        { path: 'usuarios', data: { gestao: 'usuarios' }, loadComponent: gestao },
        { path: 'chamados', data: { gestao: 'chamados' }, loadComponent: gestao },
        { path: 'auditoria', loadComponent: auditoria },
        { path: 'atividades', data: { gestao: 'atividades' }, loadComponent: gestao },
        { path: 'modulos', pathMatch: 'full', loadComponent: modulos },
        { path: 'modulos/:modulo', loadComponent: modulos },
        {
          path: 'adocao',
          loadComponent: () => import('./empresa-adocao.component').then(m => m.EmpresaAdocaoComponent),
        },
      ],
    },
  ],
}];
