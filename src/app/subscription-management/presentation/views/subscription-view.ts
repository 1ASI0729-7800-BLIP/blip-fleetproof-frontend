import { ChangeDetectionStrategy, Component, computed, inject, signal, TemplateRef, viewChild } from "@angular/core";
import { MatDialog, MatDialogModule, MatDialogRef } from "@angular/material/dialog";
import { RouterLink } from "@angular/router";
import { toDataURL } from "qrcode";
import { IamStore } from "../../../iam/application/iam.store";
import { UI_IMPORTS } from "../../../shared/presentation/ui-imports";
import { VehicleStore } from "../../../vehicle-information/application/vehicle.store";
import { BUSINESS_MINIMUM, monitoringPlans, MonitoringPlan } from "../../domain/model/monitoring-plan";
import { SubscriptionStore } from "../../application/subscription.store";

@Component({
  imports: [...UI_IMPORTS, MatDialogModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-heading"><div><h1>{{ "nav.subscription" | translate }}</h1><p>{{ "subscription.perPlateSubtitle" | translate }}</p></div></div>
    @if (store.loading() || vehicles.loading()) {
      <p role="status">{{ "common.loading" | translate }}</p>
    } @else if (store.error() === 'common.loadError' || vehicles.error()) {
      <p role="alert">{{ "common.loadError" | translate }}</p><button mat-stroked-button (click)="load()">{{ "common.retry" | translate }}</button>
    } @else {
      @if (company()) {
        <aside class="business-note"><strong>{{ "subscription.businessDiscount" | translate }}</strong><p>{{ (discounted() ? "subscription.discountApplied" : "subscription.discountMinimum") | translate: { minimum: minimum, registered: vehicles.items().length } }}</p></aside>
      }
      <section class="section">
        <h2>{{ "subscription.platePlans" | translate }}</h2>
        @if (linked().length) {
          <div class="table-scroll"><table><thead><tr><th>{{ "vehicle.plate" | translate }}</th><th>{{ "subscription.reportFrequency" | translate }}</th><th>{{ "subscription.amountPerPlate" | translate }}</th><th>{{ "common.status" | translate }}</th><th>{{ "common.actions" | translate }}</th></tr></thead><tbody>
          @for (subscription of linked(); track subscription.id) {
            <tr><td><strong>{{ plate(subscription.vehicleId!) }}</strong></td><td>{{ ("subscription." + subscription.plan) | translate }}</td><td>S/ {{ subscription.amount | number: '1.2-2' }}</td><td>{{ (subscription.active ? "subscription.active" : "subscription.inactive") | translate }}</td><td><button mat-button (click)="selectVehicle(subscription.vehicleId!)">{{ "subscription.changePlatePlan" | translate }}</button></td></tr>
          }
          </tbody></table></div>
        } @else { <p>{{ "subscription.noPlatePlans" | translate }}</p> }
        @if (unassigned()) { <p class="notice">{{ "subscription.assignLegacy" | translate }}</p> }
        <a mat-button routerLink="/monitoring">{{ "subscription.openMonitoring" | translate }}</a>
      </section>
      <section class="plans" aria-labelledby="monitoring-plans">
        <h2 id="monitoring-plans">{{ "subscription.choosePlatePlan" | translate }}</h2>
        <p>{{ "subscription.frequencyHelp" | translate }}</p>
        @if (!vehicles.items().length) {
          <p>{{ "subscription.registerFirst" | translate }}</p><a mat-flat-button routerLink="/vehicles">{{ "nav.vehicles" | translate }}</a>
        } @else {
          <mat-form-field appearance="outline"><mat-label>{{ "vehicle.plate" | translate }}</mat-label><mat-select [value]="selectedVehicleId()" (selectionChange)="selectVehicle($event.value)">
            @for (vehicle of vehicles.items(); track vehicle.id) { <mat-option [value]="vehicle.id">{{ vehicle.plate }} · {{ vehicle.brand }}</mat-option> }
          </mat-select></mat-form-field>
          <div class="plan-grid">
          @for (plan of plans(); track plan.frequency) {
            <article class="plan-card" [class.current-plan]="selectedSubscription()?.active && selectedSubscription()?.plan === plan.frequency">
              <h3>{{ ("subscription." + plan.frequency) | translate }}</h3>
              <p><strong>S/ {{ plan.amount | number: '1.2-2' }}</strong> / {{ "subscription.perPlate" | translate }}</p>
              <p>{{ ("subscription.period." + plan.frequency) | translate }}</p>
              <p>{{ ("subscription.delivery." + plan.frequency) | translate }}</p>
              <button mat-flat-button (click)="openPayment(plan)" [disabled]="!selectedVehicleId() || generatingQr() || store.saving() || (selectedSubscription()?.active && selectedSubscription()?.plan === plan.frequency && selectedSubscription()?.amount === plan.amount)">{{ (selectedSubscription()?.active && selectedSubscription()?.plan === plan.frequency && selectedSubscription()?.amount === plan.amount ? "subscription.currentPlan" : "subscription.choosePlan") | translate }}</button>
            </article>
          }
          </div>
        }
        @if (qrError()) { <p role="alert">{{ "subscription.qrError" | translate }}</p> }
        @if (activated()) { <p role="status">{{ "subscription.plateActivated" | translate }}</p> }
      </section>
    }
    <ng-template #payment>
      @if (paymentPlan(); as plan) {
        <h2 mat-dialog-title>{{ "subscription.paymentTitle" | translate }} · {{ plate(paymentVehicleId()) }}</h2>
        <mat-dialog-content><p><strong>S/ {{ plan.amount | number: '1.2-2' }}</strong> · {{ ("subscription." + plan.frequency) | translate }}</p><p>{{ ("subscription.delivery." + plan.frequency) | translate }}</p><img class="payment-qr" [src]="qr()" width="220" height="220" [alt]="'subscription.qrAlt' | translate" />
        @if (store.error() === 'common.saveError') { <p role="alert">{{ "subscription.checkoutError" | translate }}</p> }</mat-dialog-content>
        <mat-dialog-actions align="end"><button mat-button (click)="cancelPayment()" [disabled]="store.saving()">{{ "subscription.cancelPayment" | translate }}</button><button mat-flat-button (click)="confirmPayment()" [disabled]="store.saving()">{{ (store.saving() ? "common.loading" : "subscription.confirmPayment") | translate }}</button></mat-dialog-actions>
      }
    </ng-template>
  `,
  styles: [`
    .plans { margin-top: 1.5rem; } .plan-grid { display:grid; gap:1rem; grid-template-columns:repeat(auto-fit,minmax(min(100%,15rem),1fr)); }
    .plan-card { padding:1.25rem; border:1px solid #dce6ec; border-radius: .75rem; background:white; } .plan-card h3 { margin-top:0; } .plan-card strong { font-size:1.5rem; color:#16324f; }
    .current-plan { border:2px solid #087f8c; background:#f1faf9; } .business-note { padding:1rem; border-left:4px solid #087f8c; background:#edf7f8; margin-bottom:1.5rem; border-radius:.5rem; } .business-note p { margin-bottom:0; }
    .payment-qr { display:block; margin:1rem auto; max-width:100%; height:auto; } mat-form-field { width:min(100%,28rem); } .section h2 { padding:1rem; }
  `],
})
export class SubscriptionView {
  readonly store = inject(SubscriptionStore);
  readonly vehicles = inject(VehicleStore);
  private readonly iam = inject(IamStore);
  private readonly dialog = inject(MatDialog);
  private readonly payment = viewChild.required<TemplateRef<unknown>>("payment");
  private paymentRef?: MatDialogRef<unknown>;
  readonly minimum = BUSINESS_MINIMUM;
  readonly selectedVehicleId = signal<number | null>(null);
  readonly paymentVehicleId = signal(0);
  readonly paymentPlan = signal<MonitoringPlan | null>(null);
  readonly qr = signal(""); readonly generatingQr = signal(false); readonly qrError = signal(false); readonly activated = signal(false);
  readonly company = computed(() => this.iam.user()?.accountType === "company");
  readonly discounted = computed(() => this.company() && this.vehicles.items().length >= this.minimum);
  readonly plans = computed(() => monitoringPlans(this.company(), this.vehicles.items().length));
  readonly linked = computed(() => this.store.items().filter(s => !!s.vehicleId));
  readonly unassigned = computed(() => this.store.items().some(s => !s.vehicleId));
  readonly selectedSubscription = computed(() => this.store.forVehicle(this.selectedVehicleId() ?? 0));
  constructor() { void this.load(); }
  plate(id: number): string { return this.vehicles.items().find(v => v.id === id)?.plate ?? String(id); }
  selectVehicle(id: number): void { this.selectedVehicleId.set(id); this.activated.set(false); }
  async openPayment(plan: MonitoringPlan): Promise<void> {
    const vehicleId = this.selectedVehicleId();
    if (!vehicleId || !this.vehicles.items().some(v => v.id === vehicleId) || this.generatingQr() || this.paymentRef || this.store.saving()) return;
    this.generatingQr.set(true); this.qrError.set(false); this.activated.set(false);
    try {
      this.qr.set(await toDataURL(JSON.stringify({type:"FleetProof monitoring payment",vehicleId,plate:this.plate(vehicleId),frequency:plan.frequency,currency:"PEN",amount:plan.amount}),{width:220,margin:4}));
      this.paymentVehicleId.set(vehicleId); this.paymentPlan.set(plan);
      this.paymentRef = this.dialog.open(this.payment(),{width:"440px",maxWidth:"95vw",disableClose:true});
    } catch { this.qrError.set(true); } finally { this.generatingQr.set(false); }
  }
  cancelPayment(): void { if (!this.store.saving()) { this.store.error.set(null); this.closePayment(); } }
  async confirmPayment(): Promise<void> {
    const plan = this.paymentPlan();
    if (plan && await this.store.activate(plan,this.paymentVehicleId())) { this.activated.set(true); this.closePayment(); await this.store.loadForUser(); }
  }
  private closePayment(): void { this.paymentRef?.close(); this.paymentRef=undefined; }
  async load(): Promise<void> {
    if (!this.iam.user()) return;
    await Promise.all([this.store.loadForUser(),this.vehicles.loadForUser()]);
    if (!this.selectedVehicleId() && this.vehicles.items().length) this.selectedVehicleId.set(this.vehicles.items()[0].id);
  }
}
