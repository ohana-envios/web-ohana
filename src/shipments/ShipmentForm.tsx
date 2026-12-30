import { LoadingIndicator } from '../components/LoadingIndicator';
import { ShipmentLabel } from './ShipmentLabel';
import { ShipmentOverview } from './ShipmentOverview';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { CustomerDetail, CustomersSource, CustomerSummary } from '../customers/types';
import { AdminCustomerRegistration } from '../AdminCustomerRegistration';
import type { RegistrationsSource } from '../registrations';

type Request = <T>(path: string, init?: RequestInit) => Promise<T>;
type Address = { label: string; street: string; number: string; locality: string; department: string; reference: string; notes: string };
const emptyAddress = (): Address => ({ label: '', street: '', number: '', locality: '', department: '', reference: '', notes: '' });

export function ShipmentForm({ source, request, own = false, onCreated, registrations }: { source: CustomersSource; request: Request; own?: boolean; onCreated?: () => void; registrations?: RegistrationsSource }) {
  const [search, setSearch] = useState(''); const [page, setPage] = useState(1); const [pages, setPages] = useState(0);
  const [customers, setCustomers] = useState<CustomerSummary[]>([]); const [customer, setCustomer] = useState<CustomerDetail | null>(null);
  const [loadingCustomers, setLoadingCustomers] = useState(true);
  const [pickupId, setPickupId] = useState('new'); const [pickup, setPickup] = useState(emptyAddress); const [delivery, setDelivery] = useState(emptyAddress);
  const [saveAddress, setSaveAddress] = useState(false); const [name, setName] = useState(''); const [phone, setPhone] = useState('');
  const [packageDescription, setPackageDescription] = useState(''); const [when, setWhen] = useState(''); const [notes, setNotes] = useState('');
  const [deliveryWhen, setDeliveryWhen] = useState('');
  const [receipt, setReceipt] = useState<File | null>(null);
  const [registerCustomer, setRegisterCustomer] = useState(false);
  const [step, setStep] = useState(1);
  const attempt = useRef<{ key: string; payload: string; receipt: File | null } | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const [uncertain, setUncertain] = useState(false);
  const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [code, setCode] = useState(''); const [createdId, setCreatedId] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    setLoadingCustomers(true);
    if (own) source.get('', controller.signal).then(setCustomer).catch(() => { if (!controller.signal.aborted) setError('No se pudo cargar tu ficha de cliente.'); }).finally(() => { if (!controller.signal.aborted) setLoadingCustomers(false); });
    else source.list({ search, status: 'enabled', page, pageSize: 20 }, controller.signal).then((value) => { setCustomers(value.items); setPages(value.totalPages); }).catch(() => { if (!controller.signal.aborted) setError('No se pudo cargar la lista de clientes.'); }).finally(() => { if (!controller.signal.aborted) setLoadingCustomers(false); });
    return () => controller.abort();
  }, [source, own, search, page]);
  async function choose(id: string, justCreated = false) {
    setCustomer(null); setPickupId('new'); setError('');
    try { setCustomer(await source.get(id, new AbortController().signal)); } catch { setError(justCreated ? 'El cliente fue creado, pero no se pudo cargar su ficha. Buscalo y seleccionalo para continuar.' : 'No se pudo cargar la ficha del cliente.'); }
  }
  async function submit() {
    if (!customer || busy) return;
    if (!attempt.current && (!/^[+\d() .-]+$/.test(phone) || !/\d/.test(phone) || (when && deliveryWhen && new Date(deliveryWhen) < new Date(when)))) { setError('Revisá los datos y las fechas antes de confirmar.'); return; }
    setBusy(true); setError('');
    try {
      const payload = { customerId: customer.id, recipientName: name, recipientPhone: phone, pickup: pickupId === 'new' ? { kind: 'new', address: pickup, save: saveAddress } : { kind: 'saved', id: pickupId }, delivery, packageDescription, requestedPickupAt: when ? new Date(when).toISOString() : '', requestedDeliveryAt: deliveryWhen ? new Date(deliveryWhen).toISOString() : '', notes };
      const current = attempt.current ?? { key: crypto.randomUUID(), payload: JSON.stringify(payload), receipt };
      attempt.current = current;
      const multipart = new FormData(); if (current.receipt) { multipart.append('payload', current.payload); multipart.append('receipt', current.receipt); }
      const headers: Record<string, string> = { 'Idempotency-Key': current.key }; if (!current.receipt) headers['Content-Type'] = 'application/json';
      const result = await request<{ id: string; code: string }>('/api/shipments', { method: 'POST', headers, body: current.receipt ? multipart : current.payload });
      attempt.current = null; setUncertain(false); setCode(result.code); setCreatedId(result.id); onCreated?.();
    } catch (reason) { const status = (reason as { status?: number })?.status; if (!uncertain && status && status >= 400 && status < 500 && status !== 408 && status !== 429) { attempt.current = null; setUncertain(false); setError(reason instanceof Error ? reason.message : 'Revisá los datos del envío.'); } else { setUncertain(true); setError('No pudimos confirmar si se registró el envío. Reintentá para comprobarlo sin crear otro.'); } }
    finally { setBusy(false); }
  }
  function continueStep(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const current = form.current?.querySelector<HTMLElement>(`[data-shipment-step="${step}"]`);
    const invalid = current ? Array.from(current.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>('input, select, textarea')).find((field) => !field.checkValidity()) : undefined;
    if (invalid) { invalid.reportValidity(); return; }
    if (step === 2 && (!/^[+\d() .-]+$/.test(phone) || !/\d/.test(phone))) { setError('Revisá el teléfono del destinatario.'); return; }
    if (step === 2 && when && deliveryWhen && new Date(deliveryWhen) < new Date(when)) { setError('La entrega no puede ser anterior al retiro.'); return; }
    setError(''); setStep((value) => Math.min(value + 1, 4));
  }
  const addressFields = (label: string, value: Address, update: (next: Address) => void) => <fieldset><legend>{label}</legend>{([['street', 'Calle', 160], ['number', 'Número', 30], ['locality', 'Localidad', 80], ['department', 'Departamento', 80], ['reference', 'Referencia', 240]] as const).map(([key, title, max]) => <label key={key}>{title}<input required={key !== 'reference'} maxLength={max} value={value[key]} onChange={(event) => update({ ...value, [key]: event.target.value })} /></label>)}</fieldset>;
  if (uncertain && attempt.current) return <section className="panel"><h2>Registro sin confirmar</h2><p role="alert">{error}</p><p>Código de recuperación para consultar: <strong>OH-{attempt.current.key.toUpperCase()}</strong>. Anotalo antes de salir de esta pantalla.</p><button type="button" disabled={busy} onClick={() => void submit()}>{busy ? 'Comprobando…' : 'Reintentar y comprobar'}</button></section>;
  if (code) return <section className="panel"><h2>Envío registrado</h2><p>El código del envío es <strong>{code}</strong>.</p>{createdId && <ShipmentLabel id={createdId} request={request} />}<button type="button" onClick={() => { setCode(''); setCreatedId(''); setName(''); setPhone(''); setPackageDescription(''); setWhen(''); setDeliveryWhen(''); setReceipt(null); setNotes(''); setPickup(emptyAddress()); setDelivery(emptyAddress()); setPickupId('new'); setSaveAddress(false); }}>Registrar otro envío</button></section>;
  return <section className="panel"><h2>Nuevo envío</h2>{error && <p role="alert">{error}</p>}
    {!own && <div><label>Buscar cliente<input value={search} maxLength={120} onChange={(event) => { setPage(1); setSearch(event.target.value); }} /></label>{loadingCustomers ? <LoadingIndicator compact label="Cargando clientes…" /> : customers.length ? <ul>{customers.map((item) => <li key={item.id}>{item.displayName} <button type="button" onClick={() => void choose(item.id)}>Seleccionar</button></li>)}</ul> : <p>No hay clientes que coincidan con la búsqueda.</p>}<button type="button" disabled={loadingCustomers || page <= 1} onClick={() => setPage(page - 1)}>Anterior</button> Página {page} de {Math.max(pages, 1)} <button type="button" disabled={loadingCustomers || page >= pages} onClick={() => setPage(page + 1)}>Siguiente</button>{registrations && <><button type="button" onClick={() => setRegisterCustomer(!registerCustomer)}>{registerCustomer ? 'Cerrar alta de cliente' : 'Registrar nuevo cliente'}</button>{registerCustomer && <AdminCustomerRegistration source={registrations} onCreated={(id) => { setRegisterCustomer(false); setSearch(''); setPage(1); void choose(id, true); }} />}</>}</div>}
    {own && loadingCustomers && !customer && <LoadingIndicator label="Preparando tu envío…" />}
    {customer && <form className="shipment-create-form" ref={form} onSubmit={continueStep}>
      <p className="shipment-form-customer">Cliente <strong>{customer.displayName}</strong></p>
      <nav className="shipment-steps" aria-label="Progreso del envío">{['Cliente', 'Destino', 'Bultos', 'Revisar'].map((label, index) => <div key={label} className={`shipment-step ${step === index + 1 ? 'active' : ''} ${step > index + 1 ? 'complete' : ''}`} aria-current={step === index + 1 ? 'step' : undefined}><span>{step > index + 1 ? '✓' : index + 1}</span><small>{label}</small></div>)}</nav>
      {step === 1 && <div data-shipment-step="1"><fieldset className="shipment-form-group"><legend>Retiro</legend>
        <label>Dirección de retiro<select value={pickupId} onChange={(event) => setPickupId(event.target.value)}><option value="new">Ingresar una dirección nueva</option>{customer.addresses.filter((address) => address.active !== false).map((address) => <option key={address.id} value={address.id}>{address.street} {address.number}, {address.locality}</option>)}</select></label>
        {pickupId === 'new' && <>{addressFields('Dirección de retiro', pickup, setPickup)}<label className="shipment-checkbox"><input type="checkbox" checked={saveAddress} onChange={(event) => setSaveAddress(event.target.checked)} /> Guardar como dirección habitual</label></>}
      </fieldset></div>}
      {step === 2 && <div data-shipment-step="2"><fieldset className="shipment-form-group"><legend>Entrega</legend>{addressFields('Dirección de entrega', delivery, setDelivery)}</fieldset>
      <fieldset className="shipment-form-group"><legend>Destinatario</legend>
        <label>Nombre<input required autoComplete="name" maxLength={120} value={name} onChange={(event) => setName(event.target.value)} /></label>
        <label>Teléfono<input required type="tel" autoComplete="tel" maxLength={40} value={phone} onChange={(event) => setPhone(event.target.value)} /></label>
      </fieldset>
      <fieldset className="shipment-form-group"><legend>Coordinación</legend>
        <label>Fecha y hora de retiro <span className="shipment-optional">Opcional</span><input type="datetime-local" value={when} onChange={(event) => setWhen(event.target.value)} /></label>
        <label>Fecha y hora de entrega <span className="shipment-optional">Opcional</span><input type="datetime-local" value={deliveryWhen} onChange={(event) => setDeliveryWhen(event.target.value)} /></label>
        <label>Observaciones <span className="shipment-optional">Opcional</span><textarea maxLength={1000} value={notes} onChange={(event) => setNotes(event.target.value)} /></label>
      </fieldset></div>}
      {step === 3 && <div data-shipment-step="3"><fieldset className="shipment-form-group"><legend>Bultos</legend>
        <label>Descripción del paquete<input required maxLength={500} value={packageDescription} onChange={(event) => setPackageDescription(event.target.value)} /></label>
        <label>Comprobante de pago <span className="shipment-optional">Opcional · PDF, PNG o JPG hasta 5 MB</span><input type="file" accept="application/pdf,image/png,image/jpeg" onChange={(event) => { const file = event.target.files?.[0] ?? null; if (file && (file.size > 5 * 1024 * 1024 || !['application/pdf', 'image/png', 'image/jpeg'].includes(file.type))) { event.target.value = ''; setReceipt(null); setError('Elegí un PDF, PNG o JPG de hasta 5 MB.'); } else { setReceipt(file); setError(''); } }} /></label>
        <p className="shipment-form-hint">Adjuntar un comprobante no confirma el pago.</p>
      </fieldset><p className="shipment-form-hint shipment-model-note">El alta actual registra una descripción de paquete. La cantidad, el tamaño y la marca de frágil del prototipo todavía no están disponibles en la API.</p></div>}
      {step === 4 && <section className="shipment-review" data-shipment-step="4" aria-labelledby="shipment-review-title">
        <h3 id="shipment-review-title">Revisá los datos del envío</h3>
        <ShipmentOverview shipment={{ customer, senderName: customer.displayName, recipientName: name, recipientPhone: phone, pickupStreet: pickupId === 'new' ? pickup.street : (customer.addresses.find((address) => address.id === pickupId)?.street ?? ''), pickupNumber: pickupId === 'new' ? pickup.number : (customer.addresses.find((address) => address.id === pickupId)?.number ?? ''), pickupLocality: pickupId === 'new' ? pickup.locality : (customer.addresses.find((address) => address.id === pickupId)?.locality ?? ''), pickupDepartment: pickupId === 'new' ? pickup.department : (customer.addresses.find((address) => address.id === pickupId)?.department ?? ''), deliveryStreet: delivery.street, deliveryNumber: delivery.number, deliveryLocality: delivery.locality, deliveryDepartment: delivery.department, requestedPickupAt: when || null, requestedDeliveryAt: deliveryWhen || null, createdAt: new Date().toISOString(), packages: [{ description: packageDescription }] }} />
        {notes && <p><strong>Observaciones:</strong> {notes}</p>}
        {receipt && <p><strong>Comprobante:</strong> {receipt.name}</p>}
        <div className="shipment-review-actions"><button className="primary-button" type="button" disabled={busy} onClick={() => void submit()}>{busy ? <><LoadingIndicator compact label="Registrando envío…" /> Registrando…</> : 'Confirmar envío'}</button></div>
      </section>}
      <div className="shipment-step-actions">{step > 1 && <button type="button" disabled={busy} onClick={() => setStep((value) => value - 1)}>Atrás</button>}{step < 4 && <button className="primary-button" type="submit">Continuar</button>}</div>
    </form>}
  </section>;
}
