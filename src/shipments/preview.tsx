import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource-variable/plus-jakarta-sans';
import '../styles.css';
import { LoadingIndicator } from '../components/LoadingIndicator';
import { ShipmentList } from './ShipmentList';

const root = ReactDOM.createRoot(document.getElementById('root')!);
if (import.meta.env.DEV) {
  const shipments = [
    { id: 'preview-1', code: 'OH-DEMO00000001', recipientName: 'Lucía Fernández', status: 'PENDING', priority: 'NORMAL' },
    { id: 'preview-2', code: 'OH-DEMO00000002', recipientName: 'Taller de cerámica — María Elena Rodríguez', status: 'IN_ROUTE', priority: 'HIGH' },
    { id: 'preview-3', code: 'OH-DEMO00000003', recipientName: 'Librería del Puerto', status: 'DELIVERED', priority: 'NORMAL' },
  ].map(item => ({ ...item, createdAt: '2026-12-29T12:00:00Z', customer: { displayName: 'Cliente de demostración' },
    senderName: 'Equipo de expedición', recipientPhone: null,
    pickupStreet: 'Dirección de retiro de ejemplo', pickupNumber: '101', pickupLocality: 'Maldonado', pickupDepartment: 'Maldonado',
    deliveryStreet: 'Dirección de entrega de ejemplo', deliveryNumber: '202', deliveryLocality: 'Montevideo', deliveryDepartment: 'Montevideo',
    requestedPickupAt: null, requestedDeliveryAt: null, pickedUpAt: null, receipt: null, packages: [{ description: 'Caja de productos de demostración' }]
  }));
  async function request<T>(path: string, init?: RequestInit): Promise<T> {
    if (init?.signal?.aborted) throw new DOMException('Cancelado', 'AbortError');
    const url = new URL(path, 'http://preview.local');
    const params = url.searchParams;
    if (url.pathname === '/api/shipments') {
      const items = shipments.filter(item =>
        (!params.get('recipient') || item.recipientName.toLocaleLowerCase().includes(params.get('recipient')!.toLocaleLowerCase())) &&
        (!params.get('code') || item.code.includes(params.get('code')!.toUpperCase())) &&
        (!params.get('status') || item.status === params.get('status')) &&
        (!params.get('priority') || item.priority === params.get('priority')) &&
        (!params.get('from') || Date.parse(item.createdAt) >= Date.parse(params.get('from')!)) &&
        (!params.get('to') || Date.parse(item.createdAt) <= Date.parse(params.get('to')!)));
      return { items, totalPages: items.length ? 1 : 0 } as T;
    }
    const identifier = decodeURIComponent(url.pathname.split('/').at(-1)!);
    const found = shipments.find(item => item.id === identifier || item.code === identifier);
    if (!found) throw Object.assign(new Error('No disponible'), { status: 404 });
    return { ...found } as T;
  }
  root.render(<React.StrictMode><main className="content">
    <header><p className="eyebrow">Ohana Envíos</p><h1 style={{ fontSize: 'clamp(28px, 4vw, 44px)' }}>Tus envíos, a mano.</h1></header>
    <aside style={{ marginBlock: 24, color: 'var(--muted)' }}><strong>Vista previa local · Datos ficticios</strong>
      <p>Probá los filtros y abrí «Ver detalle». Esta vista es de consulta y no se conecta a la API.</p></aside>
    <details style={{ marginBottom: 24 }}><summary>Ver animación de carga</summary><LoadingIndicator label="Preparando tus envíos…" /></details>
    <ShipmentList request={request} downloadReceipt={async () => {}} own readOnly />
  </main></React.StrictMode>);
} else {
  root.render(<main><h1>Vista previa disponible solo en desarrollo</h1></main>);
}
