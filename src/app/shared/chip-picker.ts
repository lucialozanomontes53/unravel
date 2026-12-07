// Selector de "chips" reutilizable: selección simple o múltiple y opción de añadir propias.
import { ChangeDetectionStrategy, Component, inject, input, model, output, signal } from '@angular/core';
import { I18n } from '../core/i18n';

@Component({
  selector: 'app-chip-picker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="chips" role="group" [attr.aria-label]="label()">
      @for (opt of options(); track opt) {
        <button type="button" class="chip" [class.on]="isOn(opt)" [attr.aria-pressed]="isOn(opt)" (click)="toggle(opt)">
          {{ i18n.label(opt) }}
        </button>
      }
      @if (allowAdd()) {
        @if (adding()) {
          <input class="chip-input" [placeholder]="addPlaceholder() || i18n.t('chips.placeholder')" #inp
                 (keydown.enter)="$event.preventDefault(); add(inp.value)" (blur)="add(inp.value)" autofocus />
        } @else {
          <button type="button" class="chip add" (click)="adding.set(true)">{{ i18n.t('chips.add') }}</button>
        }
      }
    </div>
  `,
  styles: `
    .chips { display: flex; flex-wrap: wrap; gap: .5rem; }
    .chip-input { border: 1px solid var(--line); border-radius: 999px; padding: .45rem .9rem; font: inherit; min-width: 9rem; }
    .add { color: var(--muted); border-style: dashed; }
  `,
})
export class ChipPicker {
  readonly options = input.required<readonly string[]>();
  readonly multiple = input(false);
  readonly allowAdd = input(true);
  readonly label = input('');
  readonly addPlaceholder = input('');
  protected readonly i18n = inject(I18n);
  readonly selected = model<string[]>([]);
  readonly added = output<string>();
  protected readonly adding = signal(false);

  protected isOn(opt: string): boolean {
    return this.selected().includes(opt);
  }

  protected toggle(opt: string): void {
    const on = this.isOn(opt);
    if (this.multiple()) {
      this.selected.update((s) => (on ? s.filter((x) => x !== opt) : [...s, opt]));
    } else {
      this.selected.set(on ? [] : [opt]);
    }
  }

  protected add(value: string): void {
    const v = value.trim();
    this.adding.set(false);
    if (!v) return;
    this.added.emit(v);
    if (!this.isOn(v)) this.toggle(v);
  }
}
