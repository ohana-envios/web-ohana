import { LoadingIndicator } from './components/LoadingIndicator';
import { useEffect, useRef, useState } from 'react';
import type { AdminRegistrationDraft, RegistrationsSource } from './registrations';

const empty: AdminRegistrationDraft = { displayName: '', type: 'PERSON', phone: '', email: '' };
export function AdminCustomerRegistration({ source, onCreated }: { source: RegistrationsSource; onCreated: (id: string) => void }) {
  const [open, setOpen] = useState(false); const [draft, setDraft] = useState(empty);
  const [review, setReview] = useState(false); const [busy, setBusy] = useState(false); const [message, setMessage] = useState('');
  const pending = useRef<AbortController | null>(null); useEffect(() => () => pending.current?.abort(), []);
  async function save() {
    if (busy) return; const controller = new AbortController(); pending.current = controller; setBusy(true); setMessage('');
    try { const result = await source.registerByAdmin(draft, controller.signal); if (!controller.signal.aborted) { setDraft(empty); setReview(false); setOpen(false); setMessage(`Invitación solicitada para ${draft.email.trim()}. Pedile al cliente que revise su correo.`); onCreated(result.id); } }
    catch (error) {
      if (controller.signal.aborted) return;
      const status = typeof error === 'object' && error !== null && 'status' in error ? error.status : undefined;
      if (status === 403) setMessage('Tu cuenta necesita permiso para enviar invitaciones.');
      else if (status === 409) setMessage('Ya hay una ficha o identidad con ese correo. Revisá el acceso desde Clientes.');
      else setMessage('No pudimos confirmar el envío del correo. Reintentá con los mismos datos para continuar el alta.');
    }
    finally { if (!controller.signal.aborted) setBusy(false); }
  }
  return <section className="panel user-access-form"><h2>Registrar cliente</h2>
    <p>El cliente recibirá un correo para activar su cuenta. En el primer ingreso, ZITADEL le pedirá configurar el segundo factor.</p>
    {message && <p role="status">{message}</p>}
    {!open ? <button className="users-button" type="button" onClick={() => { setMessage(''); setOpen(true); }}>Nuevo cliente</button> : <>
      {review ? <><p>Nombre: {draft.displayName}</p><p>Tipo: {draft.type === 'PERSON' ? 'Persona' : 'Empresa'}</p><p>Correo: {draft.email || 'Sin informar'}</p><p>Teléfono: {draft.phone || 'Sin informar'}</p></> : <>
        <div className="users-field"><label htmlFor="new-customer-name">Nombre o razón comercial</label><input id="new-customer-name" maxLength={120} value={draft.displayName} onChange={e => setDraft({ ...draft, displayName: e.target.value })} /></div>
        <div className="users-field"><label htmlFor="new-customer-type">Tipo de cliente</label><select id="new-customer-type" value={draft.type} onChange={e => setDraft({ ...draft, type: e.target.value === 'COMPANY' ? 'COMPANY' : 'PERSON' })}><option value="PERSON">Persona</option><option value="COMPANY">Empresa</option></select></div>
        <div className="users-field"><label htmlFor="new-customer-email">Correo de acceso</label><input id="new-customer-email" type="email" maxLength={254} value={draft.email} onChange={e => setDraft({ ...draft, email: e.target.value })} /></div>
        <div className="users-field"><label htmlFor="new-customer-phone">Teléfono (opcional)</label><input id="new-customer-phone" type="tel" maxLength={40} value={draft.phone} onChange={e => setDraft({ ...draft, phone: e.target.value })} /></div>
      </>}
      <button className="users-button" type="button" disabled={busy} onClick={() => { setOpen(false); setReview(false); setMessage(''); }}>Cancelar</button>
      {review && <button className="users-button" type="button" disabled={busy} onClick={() => setReview(false)}>Volver a editar</button>}
      <button className="users-button" type="button" disabled={busy || !draft.displayName.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email.trim())} onClick={() => review ? void save() : setReview(true)}>{busy ? <><LoadingIndicator compact label="Guardando cliente…" /> Guardando…</> : review ? 'Crear cliente y enviar invitación' : 'Revisar alta'}</button>
    </>}
  </section>;
}
