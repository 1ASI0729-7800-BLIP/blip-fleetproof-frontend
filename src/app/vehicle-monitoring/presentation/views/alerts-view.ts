import {
  Component,
  computed,
  inject,
  signal,
  ChangeDetectionStrategy,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { RouterLink } from "@angular/router";
import { UI_IMPORTS } from "../../../shared/presentation/ui-imports";
import { StateMessage } from "../../../shared/presentation/components/state-message";
import { LanguageStore } from "../../../shared/application/language.store";
import { VehicleStore } from "../../../vehicle-information/application/vehicle.store";
import { AlertStore } from "../../application/alert.store";
import { TelemetryApi, TelemetryReadingData } from "../../../vehicle-telemetry/infrastructure/telemetry-api";
@Component({
  imports: [...UI_IMPORTS, FormsModule, RouterLink, StateMessage],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: ` <div class="page-heading">
      <div>
        <h1>{{ "nav.alerts" | translate }}</h1>
        <p>{{ "alerts.subtitle" | translate }}</p>
      </div>
    </div>
    <div class="toolbar">
      <mat-form-field appearance="outline"
        ><mat-label>{{ "common.status" | translate }}</mat-label
        ><mat-select [ngModel]="filter()" (ngModelChange)="filter.set($event)"
          ><mat-option value="all">{{ "common.all" | translate }}</mat-option
          ><mat-option value="open">{{ "alerts.open" | translate }}</mat-option
          ><mat-option value="reviewed">{{
            "alerts.reviewed" | translate
          }}</mat-option></mat-select
        ></mat-form-field
      >
    </div>
    <section class="section">
      <app-state-message
        [loading]="store.loading()"
        [error]="store.error()"
        [empty]="!filtered().length"
        (retry)="load()"
      />
      @for (a of filtered(); track a.id) {
        <div class="source-row">
          <lucide-icon
            [name]="a.type === 'telemetry' ? 'activity' : (a.type === 'technical' ? 'alert-triangle' : 'bell')"
            size="21"
            [style.color]="a.type === 'telemetry' ? '#b3363e' : (a.type === 'technical' ? '#b38125' : '#087f8c')"
          />
          <div style="flex:1">
            <h3>
              {{ plate(a.vehicleId) }} · {{ "alerts." + a.type | translate }}
            </h3>
            <p>{{ a.messageKey | translate }}</p>
            @if (telemetryFor(a.id); as reading) {
              <div class="telemetry-detail">
                <div class="telemetry-risk"><lucide-icon name="alert-triangle" size="17" /><strong>{{ riskLabel(reading.risks[0]) | translate }}</strong></div>
                <div><small>{{ "telemetry.temperature" | translate }}</small><b>{{ reading.engineTemperatureCelsius }} °C</b><span>{{ "telemetry.allowedRange" | translate }}: {{ reading.minimumTemperatureThreshold }}–{{ reading.maximumTemperatureThreshold }} °C</span></div>
                <div><small>{{ "telemetry.speed" | translate }}</small><b>{{ reading.gpsSpeedKph }} km/h</b><span>{{ "telemetry.maximum" | translate }}: {{ reading.maximumSpeedThreshold }} km/h</span></div>
                <div><small>{{ "telemetry.battery" | translate }}</small><b>{{ reading.vehicleBatteryVoltage }} V</b><span>{{ "telemetry.minimum" | translate }}: {{ reading.minimumBatteryThreshold }} V</span></div>
              </div>
            }
            <p>{{ language.date(a.createdAt) }}</p>
            <span
              [class]="
                'badge status-' + (a.status === 'open' ? 'open' : 'complete')
              "
              >{{ "alerts." + a.status | translate }}</span
            >
          </div>
          <div class="actions">
            @if (a.reportId) {
              <a mat-stroked-button [routerLink]="['/reports', a.reportId]">{{ "common.view" | translate }}</a>
            } @else {
              <a mat-stroked-button routerLink="/telemetry">{{ "telemetry.viewTelemetry" | translate }}</a>
            }
            @if (a.status === "open") {
              <button
                mat-button
                (click)="store.acknowledge(a)"
                [disabled]="store.saving()"
              >
                {{ "alerts.acknowledge" | translate }}
              </button>
            }
          </div>
        </div>
      }
    </section>`,
  styles: [`
    .telemetry-detail { display:grid; grid-template-columns:1.25fr repeat(3,1fr); gap:.65rem; margin:.75rem 0; }
    .telemetry-detail>div { display:flex; flex-direction:column; gap:.2rem; min-width:0; padding:.7rem .8rem; border:1px solid #dce6ec; border-radius:.65rem; background:#f7fafb; }
    .telemetry-detail small,.telemetry-detail span { color:#52677b; font-size:.72rem; }.telemetry-detail b { color:#16324f; }
    .telemetry-detail .telemetry-risk { flex-direction:row; align-items:center; background:#fdebec; border-color:#efc8cc; color:#a02d35; }.telemetry-risk b { color:#a02d35; }
    @media(max-width:900px){.telemetry-detail{grid-template-columns:1fr 1fr}} @media(max-width:560px){.telemetry-detail{grid-template-columns:1fr}}
  `],
})
export class AlertsView {
  readonly store = inject(AlertStore);
  readonly vehicles = inject(VehicleStore);
  readonly language = inject(LanguageStore);
  readonly filter = signal("all");
  private readonly telemetryApi = inject(TelemetryApi);
  readonly telemetry = signal<TelemetryReadingData[]>([]);
  readonly filtered = computed(() =>
    [...this.store.items()]
      .filter((a) => this.filter() === "all" || a.status === this.filter())
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  );
  constructor() {
    void this.load();
  }
  async load(): Promise<void> {
    await Promise.all([this.store.loadForUser(), this.vehicles.loadForUser()]);
    try { this.telemetry.set(await this.telemetryApi.list(undefined, 200)); }
    catch { this.telemetry.set([]); }
  }
  plate(id: number): string {
    return this.vehicles.items().find((v) => v.id === id)?.plate || "—";
  }
  telemetryFor(alertId: number): TelemetryReadingData | undefined {
    return this.telemetry().find((reading) => reading.alertId === alertId);
  }
  riskLabel(risk: string | undefined): string {
    return risk ? `telemetry.risks.${risk}` : "telemetry.critical";
  }
}
