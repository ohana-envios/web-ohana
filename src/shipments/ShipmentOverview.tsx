import type { ReactNode } from 'react';

type Overview = {
  customer: { displayName: string }; senderName: string; recipientName: string; recipientPhone: string | null;
  pickupStreet: string; pickupNumber: string; pickupLocality: string; pickupDepartment: string;
  deliveryStreet: string; deliveryNumber: string; deliveryLocality: string; deliveryDepartment: string;
  createdAt: string; requestedPickupAt: string | null; requestedDeliveryAt: string | null;
  packages: { description: string | null }[];
};
function Icon({ kind }: { kind: 'pin' | 'pickup' | 'box' | 'calendar' }) {
  const paths = {
    pin: <><path d="M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>,
    pickup: <><path d="M3 10 12 3l9 7M5 9v12h14V9M9 21v-8h6v8"/></>,
    box: <><path d="m3 7 9-4 9 4v10l-9 4-9-4Zm0 0 9 4 9-4M12 11v10M7 5l10 4"/></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18M8 15h2M14 15h2"/></>,
  };
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[kind]}</svg>;
}
function Heading({ kind, children }: { kind: 'pin' | 'pickup' | 'box' | 'calendar'; children: ReactNode }) {
  return <h3 className="shipment-section-title"><Icon kind={kind} />{children}</h3>;
}
function place(locality: string, department: string) {
  return locality.toLocaleLowerCase() === department.toLocaleLowerCase() ? locality : locality + ', ' + department;
}
function date(value: string | null) {
  return value ? new Date(value).toLocaleString('es-UY', { dateStyle: 'medium', timeStyle: 'short' }) : 'Sin fecha solicitada';
}
export function ShipmentOverview({ shipment: s }: { shipment: Overview }) {
  return <div className="shipment-overview">
    <section className="shipment-destination">
      <Heading kind="pin">Entrega</Heading>
      <p className="shipment-person">{s.recipientName}</p>
      <p className="shipment-address">{s.deliveryStreet} {s.deliveryNumber}</p>
      <p className="shipment-secondary">{place(s.deliveryLocality, s.deliveryDepartment)}</p>
      <p className="shipment-contact">{s.recipientPhone ? <a href={'tel:' + s.recipientPhone.replace(/[^+\d]/g, '')}>{s.recipientPhone}</a> : 'Teléfono no informado'}</p>
    </section>
    <section className="shipment-origin">
      <Heading kind="pickup">Retiro</Heading>
      <p className="shipment-person">{s.senderName}</p>
      <p className="shipment-address">{s.pickupStreet} {s.pickupNumber}</p>
      <p className="shipment-secondary">{place(s.pickupLocality, s.pickupDepartment)}</p>
      {s.customer.displayName !== s.senderName && <p className="shipment-secondary">Cliente: {s.customer.displayName}</p>}
    </section>
    <section className="shipment-package">
      <Heading kind="box">Contenido del envío</Heading>
      <ul>{s.packages.map((item, index) => <li key={index}>{item.description || 'Bulto sin descripción'}</li>)}</ul>
      {!s.packages.length && <p>Sin descripción del paquete</p>}
    </section>
    <section className="shipment-schedule">
      <Heading kind="calendar">Fechas</Heading>
      <dl>
        <div><dt>Retiro solicitado</dt><dd>{date(s.requestedPickupAt)}</dd></div>
        <div><dt>Entrega solicitada</dt><dd>{date(s.requestedDeliveryAt)}</dd></div>
        <div><dt>Envío registrado</dt><dd>{date(s.createdAt)}</dd></div>
      </dl>
    </section>
  </div>;
}
