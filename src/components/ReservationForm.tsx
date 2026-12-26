// Reserva demostrable: horarios alineados con la cocina, lunes cerrado,
// domingo solo comidas y confirmación simulada clara. No envía datos reales.
import { useMemo, useRef, useState } from 'react';

interface Props {
  minParty: number;
  maxParty: number;
  whatsappFallback: boolean;
  emailFallback: string;
  whatsappUrl?: string;
}

const slots = (from: number, to: number) => {
  const out: string[] = [];
  for (let m = from; m <= to; m += 30) out.push(`${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`);
  return out;
};
// Última reserva 30 min antes del cierre de cocina.
function timesFor(dateStr: string): { times: string[]; closed: boolean; note: string } {
  if (!dateStr) return { times: [...slots(13 * 60, 15 * 60 + 30), ...slots(20 * 60, 23 * 60)], closed: false, note: 'Elige fecha para ver las horas de ese día.' };
  const day = new Date(`${dateStr}T12:00:00`).getDay();
  if (day === 1) return { times: [], closed: true, note: 'Los lunes cerramos. Elige otro día.' };
  if (day === 0) return { times: slots(13 * 60, 16 * 60 + 30), closed: false, note: 'Domingo: solo comidas, 13:00–17:00.' };
  if (day === 5 || day === 6) return { times: [...slots(13 * 60, 16 * 60), ...slots(20 * 60, 23 * 60 + 30)], closed: false, note: 'Viernes y sábado: comidas hasta 16:30 y cenas hasta 00:00.' };
  return { times: [...slots(13 * 60, 15 * 60 + 30), ...slots(20 * 60, 23 * 60)], closed: false, note: 'Comidas 13:00–16:00 · cenas 20:00–23:30.' };
}

export default function ReservationForm({ minParty, maxParty, whatsappFallback, emailFallback, whatsappUrl }: Props) {
  const [form, setForm] = useState({ name: '', email: '', phone: '', date: '', time: '', party: '2', notes: '' });
  const [status, setStatus] = useState<'idle' | 'done'>('idle');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const headingRef = useRef<HTMLHeadingElement>(null);
  const { times, closed, note } = useMemo(() => timesFor(form.date), [form.date]);
  const today = new Date(); const max = new Date(); max.setDate(max.getDate() + 30);
  const iso = (d: Date) => d.toISOString().split('T')[0];

  const set = (field: string, value: string) => {
    setForm((p) => ({ ...p, [field]: value, ...(field === 'date' ? { time: '' } : {}) }));
    setErrors((p) => { const n = { ...p }; delete n[field]; return n; });
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!form.name.trim()) errs.name = 'Nombre requerido';
    if (!form.email.includes('@')) errs.email = 'Email válido requerido';
    if (!form.phone.trim()) errs.phone = 'Teléfono requerido';
    if (!form.date) errs.date = 'Fecha requerida';
    if (closed) errs.date = 'Los lunes cerramos';
    if (!form.time) errs.time = 'Hora requerida';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setStatus('done');
    setTimeout(() => headingRef.current?.focus(), 50);
  };
  const mailto = `mailto:${emailFallback}?subject=${encodeURIComponent('Solicitud de reserva — demostración Marea')}&body=${encodeURIComponent(`Hola, quiero solicitar una mesa para ${form.party} personas el ${form.date} a las ${form.time}. Nombre: ${form.name}. Notas: ${form.notes}. (Mensaje de demostración: esta web no lo envía automáticamente. Tú decides si enviar este mensaje.)`)}`;
  const inputCls = (err?: string) => `w-full px-4 py-3 rounded-xl bg-ground border text-ink placeholder-muted focus:outline-none focus:ring-2 focus:ring-accent ${err ? 'border-[#7c2d12]' : 'border-ink/25'}`;

  if (status === 'done') {
    return (
      <div role="status" aria-live="polite" className="bg-ground-alt rounded-2xl p-8 border border-ink/20">
        <h3 ref={headingRef} tabIndex={-1} className="font-display text-2xl font-bold text-ink mb-2">Así se vería tu confirmación</h3>
        <p className="text-ink">Mesa para {form.party} personas el {form.date} a las {form.time}, a nombre de {form.name}.</p>
        <p className="text-muted mt-2">En la web real recibirías confirmación inmediata por email o WhatsApp, con recordatorio y opción de cancelar. Aquí es una simulación de la demo: no se ha enviado ningún dato.</p>
        <div className="mt-6 flex flex-wrap gap-4 items-center">
          <a href={mailto} className="btn-square">Solicitar reserva por email</a>
          <button type="button" onClick={() => setStatus('idle')} className="min-h-[44px] text-accent font-medium underline underline-offset-4">Modificar la solicitud</button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="bg-ground-alt p-6 md:p-8 border border-ink/15 rounded-2xl" noValidate>
      <div className="grid md:grid-cols-2 gap-4 mb-4">
        <div>
          <label htmlFor="res-name" className="block text-sm text-ink mb-1">Nombre *</label>
          <input id="res-name" value={form.name} onChange={(e) => set('name', e.target.value)} className={inputCls(errors.name)} placeholder="Tu nombre" autoComplete="name" />
          {errors.name && <p className="text-[#7c2d12] text-xs mt-1 font-medium">{errors.name}</p>}
        </div>
        <div>
          <label htmlFor="res-email" className="block text-sm text-ink mb-1">Email *</label>
          <input id="res-email" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} className={inputCls(errors.email)} placeholder="tu@email.com" autoComplete="email" />
          {errors.email && <p className="text-[#7c2d12] text-xs mt-1 font-medium">{errors.email}</p>}
        </div>
        <div>
          <label htmlFor="res-phone" className="block text-sm text-ink mb-1">Teléfono *</label>
          <input id="res-phone" type="tel" value={form.phone} onChange={(e) => set('phone', e.target.value)} className={inputCls(errors.phone)} placeholder="+34 600 000 000" autoComplete="tel" />
          {errors.phone && <p className="text-[#7c2d12] text-xs mt-1 font-medium">{errors.phone}</p>}
        </div>
        <div>
          <label htmlFor="res-party" className="block text-sm text-ink mb-1">Personas *</label>
          <select id="res-party" value={form.party} onChange={(e) => set('party', e.target.value)} className={inputCls()}>
            {Array.from({ length: maxParty - minParty + 1 }, (_, i) => minParty + i).map((n) => (
              <option key={n} value={n}>{n} {n === 1 ? 'persona' : 'personas'}</option>
            ))}
            <option value="grupo">Grupo de más de 8 / evento</option>
          </select>
          {form.party === 'grupo' && <p className="text-sm text-muted mt-1">Para grupos y eventos te contactamos para cerrar menú y horario.</p>}
        </div>
        <div>
          <label htmlFor="res-date" className="block text-sm text-ink mb-1">Fecha *</label>
          <input id="res-date" type="date" value={form.date} min={iso(today)} max={iso(max)} onChange={(e) => set('date', e.target.value)} className={inputCls(errors.date)} />
          {errors.date && <p className="text-[#7c2d12] text-xs mt-1 font-medium">{errors.date}</p>}
        </div>
        <div>
          <label htmlFor="res-time" className="block text-sm text-ink mb-1">Hora *</label>
          <select id="res-time" value={form.time} disabled={closed} onChange={(e) => set('time', e.target.value)} className={inputCls(errors.time)}>
            <option value="">{closed ? 'Cerrado los lunes' : 'Selecciona hora'}</option>
            {times.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <p className="text-xs text-muted mt-1">{note}</p>
          {errors.time && <p className="text-[#7c2d12] text-xs mt-1 font-medium">{errors.time}</p>}
        </div>
      </div>
      <div className="mb-6">
        <label htmlFor="res-notes" className="block text-sm text-ink mb-1">Notas (alergias, celebración, terraza…)</label>
        <textarea id="res-notes" value={form.notes} onChange={(e) => set('notes', e.target.value)} rows={3} className={`${inputCls()} resize-none`} placeholder="¿Alguna petición especial?" />
      </div>
      <button type="submit" className="w-full bg-accent text-ground font-semibold py-4 rounded-xl text-lg min-h-[44px]">Ver cómo quedaría mi reserva</button>
      <p className="text-sm text-muted mt-4">Cancelación gratuita de ejemplo hasta 3 horas antes. En la demo no se envía ningún dato.</p>
      <div className="mt-4 pt-4 border-t border-ink/15 text-center space-y-2">
        {whatsappFallback && whatsappUrl && (
          <p className="text-sm text-muted">¿Prefieres WhatsApp? <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="text-accent font-medium underline underline-offset-4">Reservar por WhatsApp</a></p>
        )}
        <p className="text-sm text-muted">O escríbenos a <a href={`mailto:${emailFallback}`} className="text-accent font-medium underline underline-offset-4">{emailFallback}</a></p>
      </div>
    </form>
  );
}
