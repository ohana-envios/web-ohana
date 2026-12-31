import { useEffect, useRef, useState } from 'react';
import type { CustomersSource } from './customers/types';
import { CustomerDetail } from './customers/CustomerDetail';
import { LoadingIndicator } from './components/LoadingIndicator';
import { ShipmentForm } from './shipments/ShipmentForm';
import { createPortal } from 'react-dom';
import { ShipmentList } from './shipments/ShipmentList';
import { ThemeToggle } from './components/ThemeToggle';
export function SelfCustomerPage({ source, request, downloadReceipt, name, onExit }: { source: CustomersSource; request: <T>(path: string, init?: RequestInit) => Promise<T>; downloadReceipt: (id: string) => Promise<void>; name: string; onExit: () => void }) {
  const [open, setOpen] = useState(false); const [id, setId] = useState<string | null>(null); const [error, setError] = useState(false); const [retry, setRetry] = useState(0);
  const [listing, setListing] = useState(false);
  const [shipmentDialog, setShipmentDialog] = useState(false);
  const createDialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = createDialog.current;
    if (!dialog) return;
    if (shipmentDialog) dialog.showModal();
    else if (dialog.open) dialog.close();
    return () => { if (dialog.open) dialog.close(); };
  }, [shipmentDialog]);
  useEffect(() => { if (!open) return; const controller = new AbortController(); setError(false); setId(null);
    source.get('', controller.signal).then(customer => { if (!controller.signal.aborted) setId(customer.id); }).catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [source, open, retry]);
  return <main className="content customer-portal"><header className="topbar"><div><span className="eyebrow">Ohana Envíos</span><h1>Hola, {name}</h1></div><div className="topbar-actions"><ThemeToggle /><button type="button" onClick={onExit}>Salir</button></div></header>
    {listing ? <><button type="button" className="customer-back" onClick={() => setListing(false)}><span className="customer-back-arrow" aria-hidden="true">←</span><span>Volver a mi cuenta</span></button><ShipmentList request={request} downloadReceipt={downloadReceipt} own /></> : open ? id ? <CustomerDetail id={id} source={source} preview={false} backLabel="Volver a mi cuenta" onBack={() => setOpen(false)} onUpdated={() => {}} /> : <section className="panel customer-message">{error ? <p role="alert">No se pudo cargar tu ficha.</p> : <LoadingIndicator compact label="Cargando tu ficha…" />}{error && <button className="customer-button" type="button" onClick={() => setRetry(n => n + 1)}>Reintentar</button>}<button className="customer-button customer-back" type="button" onClick={() => setOpen(false)}><span className="customer-back-arrow" aria-hidden="true">←</span><span>Volver a mi cuenta</span></button></section> : <section aria-label="Tu cuenta"><div className="customer-hero"><h2>Solicitar un envío</h2>
        <button className="primary-button" onClick={() => setShipmentDialog(true)}>Nuevo envío</button></div>
      <div className="portal-actions">
        <button onClick={() => setListing(true)}>Mis envíos</button>
        <button onClick={() => setOpen(true)}>Mis datos y direcciones</button>
      </div></section>}
    {createPortal(<dialog className="shipment-modal shipment-create-dialog" ref={createDialog} aria-label="Nuevo envío"
      onCancel={(event) => { event.preventDefault(); setShipmentDialog(false); }}
      onClick={(event) => { if (event.target === event.currentTarget) setShipmentDialog(false); }}>
      <section className="panel shipment-screen shipment-create-panel">
        <button className="shipment-modal-close" type="button" aria-label="Cerrar nuevo envío" onClick={() => setShipmentDialog(false)}>×</button>
        <ShipmentForm source={source} request={request} own />
      </section>
    </dialog>, document.body)}
  </main>;
}
