import { Component, inject } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink, RouterOutlet } from '@angular/router';
import { EmpresaContexto } from './empresa-contexto';
import { V2CabecalhoPagina } from './v2-cabecalho-pagina';
import { V2Estado, mensagemErro } from './v2-ui';

@Component({
  selector: 'app-v2-contexto',
  imports: [RouterOutlet, RouterLink, NgTemplateOutlet, V2CabecalhoPagina, V2Estado],
  templateUrl: './contexto.component.html',
  styleUrl: './contexto.component.scss',
})
export class ContextoComponent {
  protected readonly contexto = inject(EmpresaContexto);
  protected readonly erro = mensagemErro;
}
