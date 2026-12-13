import { useEffect, useState } from 'react';
import { ArrowUpRight, CircleCheck } from 'lucide-react';
import { site, slotLabel } from '../../shared/site.js';
import { limits, todayInBangalore, validateForm, validateSchedule } from '../../shared/validation.js';
import { api } from './api.js';
import { Field, WhatsApp } from './ui.jsx';

function useForm(kind, initial) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState('');
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);

  function field(name) {
    return { name, value: values[name], onChange: (event) => {
      const { value } = event.target;
      setValues((current) => ({ ...current, [name]: value, ...(name === 'date' ? { slot: '' } : {}) }));
      setErrors((current) => ({ ...current, [name]: undefined, ...(name === 'date' ? { slot: undefined } : {}) }));
    } };
  }

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    setNotice('');
    setResult(null);
    const { errors: localErrors } = validateForm(kind, values);
    if (Object.keys(localErrors).length) {
      setErrors(localErrors);
      setNotice('Please check the highlighted fields.');
      form.elements.namedItem(Object.keys(localErrors)[0])?.focus();
      return;
    }
    setBusy(true);
    try {
      const response = await api(kind === 'booking' ? '/bookings' : '/contact', {
        method: 'POST', body: { ...values, website: new FormData(form).get('website') },
      });
      setResult(response);
      setErrors({});
      setValues(initial);
    } catch (error) {
      setErrors(error.fields || {});
      setNotice(error.message);
      if (error.fields) form.elements.namedItem(Object.keys(error.fields)[0])?.focus();
    } finally {
      setBusy(false);
    }
  }
  return { values, setValues, errors, notice, result, busy, field, submit };
}

function Honeypot() {
  return <div className="hidden" hidden><label>Website <input name="website" type="text" tabIndex="-1" autoComplete="off" /></label></div>;
}

function Feedback({ result, notice }) {
  return <>
    {notice && <p className="notice error" role="alert">{notice}</p>}
    {result && <div className="notice success">
      <p role="status"><CircleCheck size={18} />{result.message}</p>
      {result.whatsapp && <WhatsApp className="text-link" href={result.whatsapp}>Ask about this booking on WhatsApp</WhatsApp>}
    </div>}
  </>;
}

const bookingInitial = { name: '', phone: '', email: '', service: '', location: '', address: '', date: '', slot: '', people: '1', notes: '' };

export function BookingForm({ selection }) {
  const { values, setValues, errors, notice, result, busy, field, submit } = useForm('booking', bookingInitial);
  const [availability, setAvailability] = useState(null);
  const slotError = errors.slot;
  useEffect(() => {
    setValues((current) => ({ ...current, ...selection }));
  }, [selection, setValues]);

  useEffect(() => {
    if (!values.date || validateSchedule(values.date, site.slots[0]).date) return;
    const controller = new AbortController();
    const date = values.date;
    api('/availability?date=' + encodeURIComponent(date), { signal: controller.signal })
      .then(({ slots }) => {
        setAvailability({ date, slots });
        setValues((previous) => previous.date === date && previous.slot && !slots.includes(previous.slot)
          ? { ...previous, slot: '' }
          : previous);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setAvailability({ date, slots: site.slots.filter((slot) => !validateSchedule(date, slot).slot), unverified: true });
        }
      });
    return () => controller.abort();
  }, [values.date, slotError, setValues]);

  const current = availability?.date === values.date ? availability : null;
  return <form className="form-card" aria-label="Book an appointment" noValidate onSubmit={submit}>
    <div className="form-grid">
      <Field label="Full name" error={errors.name}><input {...field('name')} autoComplete="name" maxLength={limits.name} required placeholder="Your name" /></Field>
      <Field label="Phone number" error={errors.phone}><input {...field('phone')} type="tel" autoComplete="tel" maxLength={limits.phone} required placeholder="+91" /></Field>
      <Field label="Email" error={errors.email} optional><input {...field('email')} type="email" autoComplete="email" maxLength={limits.email} placeholder="you@example.com" /></Field>
      <Field label="Service" error={errors.service}><select {...field('service')} required><option value="">Select a service</option>
        {site.services.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
      </select></Field>
      <Field label="Location type" error={errors.location}><select {...field('location')} required><option value="">Select a location</option>
        {site.locations.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
      </select></Field>
      <Field label="Number of people" error={errors.people}><input {...field('people')} type="number" min="1" max={limits.people} required /></Field>
      <Field label="Full address" error={errors.address} full><textarea {...field('address')} rows="2" autoComplete="street-address" maxLength={limits.address} required placeholder="Building, street, neighbourhood and PIN code" /></Field>
      <Field label="Preferred date" error={errors.date}><input {...field('date')} type="date" min={todayInBangalore()} required /></Field>
      <Field label="Preferred time (IST)" error={errors.slot}><select {...field('slot')} required disabled={!current?.slots?.length}>
        <option value="">{!values.date || errors.date ? 'Choose a valid date first' : !current ? 'Checking availability…' : current.slots.length ? 'Select a time' : 'No slots available'}</option>
        {current?.slots.map((slot) => <option key={slot} value={slot}>{slotLabel(slot)}</option>)}
      </select></Field>
      {current?.unverified && <p className="field-full muted">Live availability is temporarily unavailable. We’ll check your slot when you submit.</p>}
      <Field label="Notes" error={errors.notes} optional full><textarea {...field('notes')} maxLength={limits.notes} rows="2" placeholder="Anything we should know before the visit?" /></Field>
    </div>
    <Honeypot />
    <Feedback notice={notice} result={result} />
    <button className="button button-primary form-submit" type="submit" disabled={busy}>{busy ? 'Sending request…' : 'Request appointment'}<ArrowUpRight size={18} /></button>
  </form>;
}

const contactInitial = { name: '', phone: '', message: '' };
export function ContactForm() {
  const { errors, notice, result, busy, field, submit } = useForm('contact', contactInitial);
  return <form className="form-card" aria-label="Send a message" noValidate onSubmit={submit}>
    <div className="form-grid">
      <Field label="Name" error={errors.name}><input {...field('name')} autoComplete="name" maxLength={limits.name} required placeholder="Your name" /></Field>
      <Field label="Phone number" error={errors.phone}><input {...field('phone')} type="tel" autoComplete="tel" maxLength={limits.phone} required placeholder="+91" /></Field>
      <Field label="Message" error={errors.message} full><textarea {...field('message')} maxLength={limits.message} required rows="4" placeholder="How can we help?" /></Field>
    </div>
    <Honeypot />
    <Feedback notice={notice} result={result} />
    <button className="button button-primary form-submit" type="submit" disabled={busy}>{busy ? 'Sending…' : 'Send message'}<ArrowUpRight size={18} /></button>
  </form>;
}
