import { Children, cloneElement, useId } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, MessageCircle, Scissors } from 'lucide-react';
import { site, whatsappLink } from '../../shared/site.js';

export const chat = whatsappLink(site.whatsapp, 'Hi Hills Boy Cut! I’d like to ask about a home-visit haircut in Bangalore.');

export function Brand({ href = '#top' }) {
  return <a className="brand" href={href}><span className="brand-mark"><Scissors size={22} /></span><span>HILLS BOY <span className="brand-cut">CUT</span></span></a>;
}

export function WhatsApp({ className = 'button button-outline', children = 'WhatsApp Me', href = chat }) {
  return <a className={className} href={href} target="_blank" rel="noopener noreferrer"><MessageCircle size={18} />{children}</a>;
}

export function External({ href, children, className = 'text-link' }) {
  return <a className={className} href={href} target="_blank" rel="noopener noreferrer">{children}<ArrowUpRight size={17} /></a>;
}

export function SectionHeading({ label, title, italic, copy }) {
  return <div className="section-heading">
    <p className="eyebrow">{label}</p>
    <h2>{title}{italic && <> {italic}</>}</h2>
    {copy && <p className="muted">{copy}</p>}
  </div>;
}

export function Reveal({ children, className, ...props }) {
  return <motion.div className={className} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, amount: 0.12 }} transition={{ duration: 0.48 }} {...props}>{children}</motion.div>;
}

export function Field({ label, error, optional, full, children }) {
  const id = useId();
  return <div className={'field' + (full ? ' field-full' : '')}>
    <label htmlFor={id}>{label}{optional && <small> (optional)</small>}</label>
    {cloneElement(Children.only(children), { id, 'aria-invalid': !!error, 'aria-describedby': error ? id + '-error' : undefined })}
    {error && <small className="field-error" id={id + '-error'}>{error}</small>}
  </div>;
}
