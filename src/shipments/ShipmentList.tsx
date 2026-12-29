import './shipments.css';
import { LoadingIndicator } from '../components/LoadingIndicator';
import { ShipmentOverview } from './ShipmentOverview';
import { createPortal } from 'react-dom';
import { RescheduleProposals } from './RescheduleProposals';
import { ShipmentRescheduling } from './ShipmentRescheduling';
import { ShipmentIncidents } from './ShipmentIncidents';
import { DeliveryEvidence } from './DeliveryEvidence';
import { ShipmentDelivery } from './ShipmentDelivery';
import { useEffect, useRef, useId, useState, type FormEvent } from 'react';
import { ShipmentHistory } from './ShipmentHistory';
import { ShipmentAssignment } from './ShipmentAssignment';
import { ShipmentCustody } from './ShipmentCustody';
import { ShipmentPickup } from './ShipmentPickup';
import { directShipmentCode } from './code-search';
import { shipmentStatuses as statuses } from './statuses';
import { ShipmentLabel } from './ShipmentLabel';

type Summary = { id: string; code: string; recipientName: string; status: string; priority: string; createdAt: string; customer: { displayName: string } };
type Detail = Summary & { senderName: string; recipientPhone: string | null; pickupStreet: string; pickupNumber: string; pickupLocality: string; pickupDepartment: string; deliveryStreet: string; deliveryNumber: string; deliveryLocality: string; deliveryDepartment: string; requestedPickupAt: string | null; requestedDeliveryAt: string | null; pickedUpAt: string | null; receipt: { id: string; version: number } | null; assignedCourier?: { id: string; displayName: string } | null; packages: { description: string | null }[]; notes?: string | null };
type Request = <T>(path: string, init?: RequestInit) => Promise<T>;
const empty = { code: '', customer: '', recipient: '', responsible: '', status: '', priority: '', from: '', to: '' };

export function ShipmentList({ request, downloadReceipt, own = false, readOnly = false, canChangeStatus = false, onCustodyUpdated, initialShipmentId }: { request: Request; downloadReceipt: (id: string) => Promise<void>; own?: boolean; readOnly?: boolean; canChangeStatus?: boolean; onCustodyUpdated?: () => void; initialShipmentId?: string }) {
  const [draft, setDraft] = useState(empty); const [query, setQuery] = useState(empty); const [page, setPage] = useState(1);
  const [items, setItems] = useState<Summary[]>([]); const [pages, setPages] = useState(0); const [detail, setDetail] = useState<Detail | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const isDetailOpen = detail !== null;
  useEffect(() => {
    if (!isDetailOpen) return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialog.showModal();
    return () => {
      dialog.close();
      document.body.style.overflow = previousOverflow;
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, [isDetailOpen]);
  const [uploading, setUploading] = useState(false);
  const [changingStatus, setChangingStatus] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [statusObservation, setStatusObservation] = useState('');
  const [historyRevision, setHistoryRevision] = useState(0);
  const [directResult, setDirectResult] = useState(false);
  async function uploadReceipt(item: Detail, file: File) {
    if (file.size > 5 * 1024 * 1024 || !['application/pdf', 'image/png', 'image/jpeg'].includes(file.type)) { setError('Elegí un PDF, PNG o JPG de hasta 5 MB.'); return; }
    if (item.receipt && !window.confirm('¿Reemplazar el comprobante? El anterior quedará conservado en el historial.')) return;
    const body = new FormData(); body.append('receipt', file); if (item.receipt) body.append('version', String(item.receipt.version));
    setUploading(true); setError('');
    try { const result = await request<{ receipt: { id: string; version: number } }>(`/api/shipments/${encodeURIComponent(item.id)}/receipt`, { method: item.receipt ? 'PATCH' : 'POST', body }); setDetail({ ...item, receipt: result.receipt }); setHistoryRevision((v) => v + 1); }
    catch { setError('No se pudo guardar el comprobante. Recargá el envío e intentá de nuevo.'); } finally { setUploading(false); }
  }
  const [loadingMessage, setLoadingMessage] = useState('Cargando envíos…');
  const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  useEffect(() => {
    const controller = new AbortController(); setLoadingMessage('Cargando envíos…'); setLoading(true); setError('');
    const params = new URLSearchParams({ page: String(page) });
    for (const [key, value] of Object.entries(query)) if (value) params.set(key, key === 'from' || key === 'to' ? new Date(value).toISOString() : value);
    request<{ items: Summary[]; totalPages: number }>(`/api/shipments?${params}`, { signal: controller.signal }).then((result) => { setItems(result.items); setPages(result.totalPages); }).catch(() => { if (!controller.signal.aborted) { setItems([]); setPages(0); setError('No se pudieron cargar los envíos.'); } }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [request, query, page]);
  async function changeStatus(item: Detail, status: 'IN_ROUTE' | 'IN_DEPOT') {
    if (!window.confirm(`¿Marcar como ${statuses[status]}? Esto no registra una transferencia de custodia.`)) return;
    setChangingStatus(true); setError('');
    try { await request(`/api/shipments/${encodeURIComponent(item.id)}/status`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status, expectedStatus: item.status, observation: statusObservation }) }); setDetail({ ...item, status }); setItems((items) => items.map((entry) => entry.id === item.id ? { ...entry, status } : entry)); setStatusObservation(''); setHistoryRevision((v) => v + 1); }
    catch { setError('No se pudo cambiar el estado. Recargá el envío e intentá de nuevo.'); } finally { setChangingStatus(false); }
  }
  async function cancelShipment(item: Detail) {
    if (!cancelReason.trim() || !window.confirm('¿Confirmás la cancelación de este envío?')) return;
    setChangingStatus(true); setError('');
    try { await request(`/api/shipments/${encodeURIComponent(item.id)}/cancel`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ expectedStatus: item.status, reason: cancelReason }) }); setDetail({ ...item, status: 'CANCELED' }); setItems((items) => items.map((entry) => entry.id === item.id ? { ...entry, status: 'CANCELED' } : entry)); setCancelReason(''); setHistoryRevision((v) => v + 1); }
    catch { setError('No se pudo cancelar. Revisá el estado y recargá el envío.'); } finally { setChangingStatus(false); }
  }
  async function open(id: string) {
    setLoadingMessage('Abriendo el envío…');
    setError(''); setCancelReason(''); setStatusObservation(''); setLoading(true);
    try { setDetail(await request<Detail>(`/api/shipments/${encodeURIComponent(id)}`)); }
    catch (reason) { setError(typeof reason === 'object' && reason !== null && 'status' in reason && reason.status === 404 ? 'Este envío no está disponible para tu consulta.' : 'No se pudo cargar el envío. Intentá de nuevo.'); } finally { setLoading(false); }
  }
  useEffect(() => { if (initialShipmentId) void open(initialShipmentId); }, [initialShipmentId]);
  async function search() {
    setLoadingMessage('Buscando envíos…');
    if (draft.from && draft.to && new Date(draft.from) > new Date(draft.to)) { setError('La fecha inicial debe ser anterior a la final.'); return; }
    const code = directShipmentCode(draft);
    if (!code) { setDirectResult(false); setPage(1); setQuery({ ...draft }); return; }
    setDirectResult(true); setLoading(true); setError(''); setItems([]); setPages(0);
    try { const found = await request<Detail>(`/api/shipments/by-code/${encodeURIComponent(code)}`); setItems([found]); setPages(1); setDetail(found); }
    catch (reason) { setError(typeof reason === 'object' && reason !== null && 'status' in reason && reason.status === 404 ? 'No se encontraron envíos.' : 'No se pudo realizar la búsqueda.'); }
    finally { setLoading(false); }
  }
  const detailView = detail ? <section className="panel shipment-screen shipment-modal-panel"><button className="shipment-modal-close" type="button" aria-label="Cerrar detalle" onClick={() => setDetail(null)}>×</button><header className="shipment-detail-header">
      <h2 id={titleId}>Envío <span className="shipment-code">{detail.code}</span></h2>
      <div className="shipment-detail-meta">
        <span className="shipment-status" data-status={detail.status}>{statuses[detail.status] ?? detail.status}</span>
        <span>Prioridad {detail.priority === 'HIGH' ? 'alta' : 'normal'}</span>
      </div>
    </header>
    {loading && <LoadingIndicator compact label="Actualizando el envío…" />}
    {uploading && <LoadingIndicator compact label="Guardando comprobante…" />}
    <ShipmentOverview shipment={detail} />
    {!own && !readOnly && ['PENDING', 'ASSIGNED'].includes(detail.status) && <section><label>Motivo de cancelación<input maxLength={500} value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} /></label><button type="button" disabled={changingStatus || !cancelReason.trim()} onClick={() => void cancelShipment(detail)}>Cancelar envío antes del retiro</button></section>}
    {canChangeStatus && (['PICKED_UP', 'IN_ROUTE', 'IN_DEPOT'].includes(detail.status) || (detail.status === 'RESCHEDULED' && !!detail.pickedUpAt)) && <div><p>Cambiar estado operativo (no modifica la custodia).</p><label>Observación opcional<input maxLength={1000} value={statusObservation} onChange={(e) => setStatusObservation(e.target.value)} /></label>{detail.status !== 'IN_ROUTE' && <button type="button" disabled={changingStatus} onClick={() => void changeStatus(detail, 'IN_ROUTE')}>Marcar en ruta</button>}{detail.status !== 'IN_DEPOT' && <button type="button" disabled={changingStatus} onClick={() => void changeStatus(detail, 'IN_DEPOT')}>Marcar en depósito</button>}</div>}
    {!readOnly && <ShipmentLabel key={detail.id} id={detail.id} request={request} />}
    {own && canChangeStatus && (detail.status === 'ASSIGNED' || (detail.status === 'RESCHEDULED' && !detail.pickedUpAt)) && <ShipmentPickup key={detail.id} id={detail.id} request={request} onComplete={() => { setDetail({ ...detail, status: 'PICKED_UP', pickedUpAt: new Date().toISOString() }); setItems((items) => items.map((item) => item.id === detail.id ? { ...item, status: 'PICKED_UP' } : item)); setHistoryRevision((v) => v + 1); onCustodyUpdated?.(); }} />}
    {own && canChangeStatus && (['PICKED_UP', 'IN_ROUTE', 'IN_DEPOT'].includes(detail.status) || (detail.status === 'RESCHEDULED' && !!detail.pickedUpAt)) && <ShipmentDelivery id={detail.id} request={request} onComplete={() => { setDetail({ ...detail, status: 'DELIVERED' }); setItems((items) => items.map((item) => item.id === detail.id ? { ...item, status: 'DELIVERED' } : item)); setHistoryRevision((v) => v + 1); onCustodyUpdated?.(); }} />}
    {canChangeStatus && detail.status === 'DELIVERED' && <DeliveryEvidence id={detail.id} request={request} />}
    {canChangeStatus && !own && !['DELIVERED', 'CANCELED'].includes(detail.status) && <ShipmentRescheduling id={detail.id} request={request} onUpdated={() => { void open(detail.id); setHistoryRevision((v) => v + 1); }} />}
    {canChangeStatus && own && !['DELIVERED', 'CANCELED'].includes(detail.status) && <RescheduleProposals id={detail.id} request={request} admin={false} />}
    {canChangeStatus && <ShipmentIncidents key={detail.id} id={detail.id} request={request} admin={!own} closed={['DELIVERED', 'CANCELED'].includes(detail.status)} onUpdated={() => setHistoryRevision((v) => v + 1)} />}
    {canChangeStatus && <ShipmentCustody key={`${detail.id}-${historyRevision}`} id={detail.id} request={request} onUpdated={() => { setHistoryRevision((v) => v + 1); onCustodyUpdated?.(); }} />}
    {!own && detail.notes && <p>Observaciones: {detail.notes}</p>}{!readOnly && <>{detail.receipt && <button type="button" onClick={() => void downloadReceipt(detail.id).catch(() => setError('No se pudo descargar el comprobante.'))}>Descargar comprobante</button>}<label>{detail.receipt ? 'Reemplazar comprobante' : 'Adjuntar comprobante'} (PDF, PNG o JPG, hasta 5 MB)<input type="file" disabled={uploading} accept="application/pdf,image/png,image/jpeg" onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ''; if (file) void uploadReceipt(detail, file); }} /></label><p>Adjuntar un comprobante no confirma el pago.</p>{!own && <ShipmentAssignment id={detail.id} current={detail.assignedCourier ?? null} request={request} onUpdated={() => { void open(detail.id); setHistoryRevision((v) => v + 1); }} />}<ShipmentHistory id={detail.id} request={request} revision={historyRevision} basic={own} /></>}{readOnly && !own && <ShipmentHistory id={detail.id} request={request} revision={historyRevision} />}{error && <p role="alert">{error}</p>}</section> : null;
  return <><section className="panel shipment-screen"><h2>{own ? 'Mis envíos' : 'Consultar envíos'}</h2><form className="shipment-filters" onSubmit={(event: FormEvent) => { event.preventDefault(); void search(); }}>
    {([['code', 'Código'], ...(!own ? [['customer', 'Cliente'], ['responsible', 'Repartidor']] as const : []), ['recipient', 'Destinatario']] as const).map(([key, label]) => <label key={key}>{label}<input maxLength={120} value={draft[key]} onChange={(event) => setDraft({ ...draft, [key]: event.target.value })} /></label>)}
    <label>Estado<select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value })}><option value="">Todos</option>{Object.entries(statuses).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
    <label>Prioridad<select value={draft.priority} onChange={(event) => setDraft({ ...draft, priority: event.target.value })}><option value="">Todas</option><option value="NORMAL">Normal</option><option value="HIGH">Alta</option></select></label>
    <label>Registrado desde<input type="datetime-local" value={draft.from} onChange={(event) => setDraft({ ...draft, from: event.target.value })} /></label><label>Registrado hasta<input type="datetime-local" value={draft.to} onChange={(event) => setDraft({ ...draft, to: event.target.value })} /></label>
    <div className="shipment-filter-actions"><button className="primary-button" type="submit" disabled={loading}>Buscar</button> <button type="button" disabled={loading} onClick={() => { setDirectResult(false); setDraft(empty); setQuery({ ...empty }); setPage(1); setError(''); }}>Limpiar filtros</button></div>
  </form>{error && <div><p role="alert">{error}</p><button type="button" disabled={loading} onClick={() => void search()}>Reintentar consulta</button></div>}{loading ? <LoadingIndicator label={loadingMessage} /> : items.length === 0 ? (!error && <p>No se encontraron envíos.</p>) : <ul className="shipment-results">{items.map((item) => (
    <li className="shipment-result" key={item.id}>
      <div className="shipment-result-info">
        <strong className="shipment-code">{item.code}</strong>
        <span className="shipment-recipient">{item.recipientName}</span>
      </div>
      <span className="shipment-status" data-status={item.status}>{statuses[item.status] ?? item.status}</span>
      <button type="button" aria-label={`Ver detalle de ${item.code}`} onClick={() => void open(item.id)}>Ver detalle</button>
    </li>
  ))}</ul>}
    <nav className="shipment-pagination" aria-label="Páginas de envíos">
    <button type="button" disabled={directResult || page <= 1} onClick={() => setPage(page - 1)}>Anterior</button> Página {directResult ? 1 : page} de {Math.max(1, pages)} <button type="button" disabled={directResult || page >= pages} onClick={() => setPage(page + 1)}>Siguiente</button>
    </nav>
  </section>
    {detailView && createPortal(
      <dialog ref={dialogRef} className="shipment-modal" aria-labelledby={titleId}
        onCancel={(event) => { event.preventDefault(); setDetail(null); }}
        onClick={(event) => { if (event.target === event.currentTarget) setDetail(null); }}>
        {detailView}
      </dialog>, document.body)}
  </>;
}
