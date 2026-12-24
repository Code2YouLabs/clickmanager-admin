import { AsyncPipe, DOCUMENT, NgTemplateOutlet } from '@angular/common';
import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, computed, DestroyRef, effect, ElementRef, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { MatMenuModule } from '@angular/material/menu';
import { MatSidenav, MatSidenavModule } from '@angular/material/sidenav';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { distinctUntilChanged, filter, map } from 'rxjs';
import { EmpresaContexto, paginasEmpresa } from './empresa-contexto';
import { cadastro, rotulo, tipos } from './empresa.model';
import { PainelLateral } from './painel-lateral';
import { TrocarEmpresaComponent } from './trocar-empresa.component';
import { AuthService } from '../services/auth.service';
import { DesignSystemIconsModule } from '../shared/design-system-icons.module';

const PREFERENCIA_MENU = 'clickmanager-admin-v2-menu-compacto';

@Component({
  selector: 'app-v2-shell',
  providers: [EmpresaContexto],
  imports: [AsyncPipe, NgTemplateOutlet, MatMenuModule, MatSidenavModule, RouterLink, RouterLinkActive, RouterOutlet, DesignSystemIconsModule],
  templateUrl: './v2-shell.component.html',
  styleUrl: './v2-shell.component.scss',
})
export class V2ShellComponent {
  protected readonly auth = inject(AuthService);
  protected readonly contexto = inject(EmpresaContexto);
  private readonly router = inject(Router);
  private readonly painel = inject(PainelLateral);
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  private readonly acionador = viewChild<ElementRef<HTMLButtonElement>>('acionador');
  private readonly trocaMobile = viewChild<ElementRef<HTMLButtonElement>>('trocaMobile');
  private readonly lateral = viewChild(MatSidenav);
  private trocaAberta = false;
  private readonly breakpoint = toSignal(inject(BreakpointObserver).observe('(max-width: 900px)'));
  protected readonly mobile = computed(() => this.breakpoint()?.matches ?? false);
  private readonly preferenciaCompacta = signal(this.lerPreferencia());
  protected readonly compact = computed(() => this.contexto.ativo() || this.preferenciaCompacta());
  protected readonly contextualOculto = signal(false);
  protected readonly paginas = paginasEmpresa;
  protected readonly limparSelecaoContextual = {
    com_registro: null, com_pagina: null, gestao_usuarios_id: null, gestao_usuarios_pagina: null,
    audit_id: null, audit_pagina: null,
    gestao_chamados_id: null, gestao_chamados_pagina: null, gestao_atividades_pagina: null,
  };

  protected readonly rotulo = rotulo;
  protected readonly cadastro = cadastro;
  protected readonly tipos = tipos;
  protected readonly drawer = signal(false);
  protected readonly grupos = [
    { nome: 'Plataforma', itens: [
      { label: 'Empresas', rota: '/v2/empresas', icon: 'building' },
      { label: 'Dashboard', rota: '/v2/dashboard', icon: 'layout-dashboard' },
      { label: 'Biblioteca', rota: '/v2/biblioteca', icon: 'archive' },
      { label: 'Leads', rota: '/v2/leads', icon: 'mail' },
      { label: 'Adoção', rota: '/v2/adocao', icon: 'chart-funnel' },
      { label: 'Chamados', rota: '/v2/chamados', icon: 'lifebuoy' },
      { label: 'Atividades', rota: '/v2/atividades', icon: 'timeline' },
    ] },
    { nome: 'Comercial', itens: [
      { label: 'Visão comercial', rota: '/v2/comercial', icon: 'layout-dashboard' },
      { label: 'Experimentação', rota: '/v2/experimentacao', icon: 'sparkles' },
      { label: 'Planos', rota: '/v2/planos', icon: 'credit-card' },
      { label: 'Contratações', rota: '/v2/contratacoes', icon: 'file-description' },
      { label: 'Pagamentos', rota: '/v2/pagamentos', icon: 'receipt-2' },
      { label: 'Cupons e benefícios', rota: '/v2/beneficios', icon: 'ticket' },
    ] },
    { nome: 'Administração', itens: [
      { label: 'Auditoria', rota: '/v2/auditoria', icon: 'file-description' },
      { label: 'Administradores', rota: '/v2/administradores', icon: 'users' },
      { label: 'Notificações', rota: '/v2/notificacoes', icon: 'bell-ringing' },
      { label: 'Configurações', rota: '/v2/configuracoes', icon: 'adjustments-cog' },
    ] },
    { nome: 'Ferramentas', itens: [
      { label: 'Landing Analytics', rota: '/v2/landing-acessos', icon: 'world-www' },
      { label: 'Demo SmartCalc', rota: '/v2/demo-smartcalc', icon: 'chart-bar' },
    ] },
  ];

  constructor() {
    this.router.events.pipe(
      filter(evento => evento instanceof NavigationEnd),
      map(evento => evento.urlAfterRedirects.split(/[?#]/, 1)[0]),
      distinctUntilChanged(),
      takeUntilDestroyed(),
    ).subscribe(() => this.drawer.set(false));

    effect(() => {
      if (!this.contexto.ativo()) this.contextualOculto.set(false);
      if (!this.mobile()) {
        this.drawer.set(false);
        const lateral = this.lateral();
        if (lateral && !lateral.opened) void lateral.open();
      }
    });
  }

  protected alternarMenu(): void {
    if (this.mobile()) {
      this.drawer.update(aberto => !aberto);
    } else if (this.contexto.ativo()) {
      this.contextualOculto.update(oculto => !oculto);
    } else {
      this.preferenciaCompacta.update(compacto => !compacto);
      try {
        this.document.defaultView?.sessionStorage.setItem(PREFERENCIA_MENU, String(this.preferenciaCompacta()));
      } catch { /* A preferência em memória continua disponível. */ }
    }
  }

  protected restaurarFocoMenu(): void {
    if (this.mobile() && !this.trocaAberta) this.acionador()?.nativeElement.focus();
  }

  protected fecharComEscape(evento: Event): void {
    if (!this.mobile() || !this.drawer()) return;
    evento.preventDefault();
    evento.stopPropagation();
    this.drawer.set(false);
  }

  protected async trocar(veioDaGaveta = false): Promise<void> {
    const id = this.contexto.id();
    if (id === null || this.trocaAberta) return;
    this.trocaAberta = true;
    if (veioDaGaveta) {
      const fechando = this.lateral()?.close();
      this.drawer.set(false);
      await fechando;
      if (this.destroyRef.destroyed || this.contexto.id() !== id) {
        this.trocaAberta = false;
        return;
      }
    }
    this.painel.abrir<TrocarEmpresaComponent, number, number>(TrocarEmpresaComponent, { data: id }).afterClosed().pipe(takeUntilDestroyed(this.destroyRef)).subscribe(destino => {
      this.trocaAberta = false;
      if (veioDaGaveta) (this.trocaMobile() ?? this.acionador())?.nativeElement.focus();
      if (!destino || this.contexto.id() !== id) return;
      void this.router.navigate(['/v2/empresas', destino, this.contexto.pagina().rota], { queryParamsHandling: 'merge', queryParams: this.limparSelecaoContextual });
    });
  }

  private lerPreferencia(): boolean {
    try {
      return this.document.defaultView?.sessionStorage.getItem(PREFERENCIA_MENU) === 'true';
    } catch {
      return false;
    }
  }
}
