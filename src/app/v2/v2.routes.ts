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
    { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
    { path: 'landing-acessos', data: { v2: true }, loadComponent: () => import('../pages/landing-acessos/landing-acessos-admin.component').then(m => m.LandingAcessosAdminComponent) },
    { path: 'demo-smartcalc', data: { v2: true }, loadComponent: () => import('../pages/analytics/demo-funnel/demo-funnel.component').then(m => m.DemoFunnelComponent) },
    { path: 'dashboard', loadComponent: () => import('./global/dashboard.component').then(m => m.DashboardComponent) },
    { path: 'biblioteca', loadComponent: () => import('./biblioteca/biblioteca-lista.component').then(m => m.BibliotecaListaComponent) },
    { path: 'biblioteca/novo', loadComponent: () => import('./biblioteca/biblioteca-editor.component').then(m => m.BibliotecaEditorComponent) },
    { path: 'biblioteca/:tipo/:id/editar', loadComponent: () => import('./biblioteca/biblioteca-editor.component').then(m => m.BibliotecaEditorComponent) },
    { path: 'leads', loadComponent: () => import('./global/leads.component').then(m => m.LeadsComponent) },
    { path: 'adocao', loadComponent: () => import('./global/adocao.component').then(m => m.AdocaoComponent) },
    { path: 'administradores', loadComponent: () => import('./global/administradores.component').then(m => m.AdministradoresV2Component) },
    { path: 'notificacoes', loadComponent: () => import('./global/notificacoes.component').then(m => m.NotificacoesV2Component) },
    { path: 'configuracoes', loadComponent: () => import('./global/configuracoes.component').then(m => m.ConfiguracoesComponent) },
    { path: 'minha-conta', data: { v2: true }, loadComponent: () => import('../pages/administradores/minha-conta.component').then(m => m.MinhaContaComponent) },
    { path: 'comercial/ocorrencias', loadComponent: () => import('./comercial/ocorrencias-comerciais.component').then(m => m.OcorrenciasComerciaisComponent) },
    { path: 'comercial', loadComponent: () => import('./comercial/visao-comercial.component').then(m => m.VisaoComercialComponent) },
    { path: 'pagamentos/legados', loadComponent: () => import('../pages/pagamentos/pagamentos-admin.component')
      .then(m => m.PagamentosAdminComponent) },
    { path: 'beneficios/operacoes-legadas', redirectTo: 'beneficios', pathMatch: 'full' },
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
        { path: 'usuarios/:usuarioId', data: { usuarioDetalhe: true },
          loadComponent: () => import('./gestao/usuario-detalhe.component').then(m => m.UsuarioDetalheRotaComponent) },
        { path: 'usuarios', pathMatch: 'full', data: { gestao: 'usuarios' }, loadComponent: gestao },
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
