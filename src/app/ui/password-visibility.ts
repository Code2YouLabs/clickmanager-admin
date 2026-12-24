import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { DesignSystemIconsModule } from '../shared/design-system-icons.module';

@Component({
  selector: 'button[appPasswordVisibility]',
  exportAs: 'passwordVisibility',
  imports: [DesignSystemIconsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'password-visibility',
    type: 'button',
    '[attr.aria-label]': 'action()',
    '[attr.title]': 'action()',
    '(click)': 'toggle()',
  },
  template: `<i-tabler [name]="visible() ? 'eye-off' : 'eye'" aria-hidden="true" />`,
  styles: `
    :host {
      display: inline-grid;
      place-items: center;
      inline-size: 40px;
      block-size: 36px;
      padding: 0;
      border: 0;
      border-radius: 8px;
      background: transparent;
      color: var(--mat-sys-on-surface-variant);
      cursor: pointer;
    }

    :host(:hover) {
      background: var(--mat-sys-surface-container-highest);
    }

    :host(:focus-visible) {
      outline: 2px solid var(--admin-primary);
      outline-offset: -3px;
    }

    i-tabler {
      inline-size: 18px;
      block-size: 18px;
    }
  `,
})
export class PasswordVisibilityComponent {
  readonly label = input.required<string>({ alias: 'appPasswordVisibility' });
  private readonly shown = signal(false);
  readonly visible = this.shown.asReadonly();
  protected readonly action = computed(() => `${this.visible() ? 'Ocultar' : 'Mostrar'} ${this.label()}`);

  protected toggle(): void {
    this.shown.update(visible => !visible);
  }
}
