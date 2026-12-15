import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { V2CabecalhoPagina } from '../v2-cabecalho-pagina';
import { V2Secao } from '../v2-ui';

@Component({
  imports: [MatButtonModule, RouterLink, V2CabecalhoPagina, V2Secao],
  styleUrl: './global.scss',
  template: `
    <app-v2-cabecalho-pagina contexto="Administração" titulo="Configurações" />
    <div class="grupos-v2">
      <app-v2-secao titulo="Acesso administrativo">
        <a mat-button routerLink="/v2/administradores">Gerenciar administradores</a>
        <a mat-button routerLink="/v2/minha-conta">Minha conta</a>
        <a mat-button routerLink="/v2/auditoria">Consultar auditoria</a>
      </app-v2-secao>
      <app-v2-secao titulo="Comunicação">
        <a mat-button routerLink="/v2/notificacoes">Gerenciar notificações</a>
      </app-v2-secao>
    </div>
  `,
})
export class ConfiguracoesComponent {}
