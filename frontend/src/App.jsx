import { useState } from 'react';
import { ArrowRight, ArrowUpRight, BriefcaseBusiness, CalendarDays, ChevronLeft, ChevronRight, CircleHelp, Clock3, Home, Instagram, MapPin, Menu, MessageCircle, Phone, Quote, Scissors, Smile, Sparkles, Star, Users, X } from 'lucide-react';
import { site } from '../../shared/site.js';
import { Brand, External, Reveal, SectionHeading, WhatsApp } from './ui.jsx';
import { BookingForm, ContactForm } from './Forms.jsx';
import { Reels, ClientCounter } from './Social.jsx';

const links = [['Services', 'services'], ['How it works', 'how-it-works'], ['See the work', 'work'], ['Contact', 'contact']];
const benefits = [
  [Home, 'We come to your door', 'At home, at work or at a private residence across Bangalore.'],
  [BriefcaseBusiness, 'Professional equipment', 'We bring our own tools, cape and everything needed for your cut.'],
  [MessageCircle, 'Free hair consultation', 'Get advice on a cut or style that suits your hair and routine.'],
  [Users, 'Men, women & kids', 'Appointments for every age, with the same care for every client.'],
  [Scissors, 'Trendy cuts for boys', 'Modern fades, textured crops and styles they’ll be excited to wear.'],
  [Star, site.clientCount + '+ happy clients', 'Personal service for clients across Bangalore.'],
];
const serviceIcons = { scissors: Scissors, sparkles: Sparkles, comb: Scissors, smile: Smile, message: CircleHelp };
const steps = [
  [CalendarDays, 'Book your visit', 'Choose a service, date and time. We’ll reach out to confirm your appointment.'],
  [MapPin, 'We come to you', 'We arrive at your address with professional tools and set up in your space.'],
  [Sparkles, 'Enjoy your fresh cut', 'Get a look you feel good in, with tips on how to style it at home.'],
];

function Header() {
  const [open, setOpen] = useState(false);
  return <header className="site-header" onKeyDown={(event) => {
    if (event.key === 'Escape' && open) {
      setOpen(false);
      event.currentTarget.querySelector('.menu-toggle')?.focus();
    }
  }}>
    <div className="shell nav-inner">
      <Brand />
      <button type="button" className="icon-button menu-toggle" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open}
        aria-controls="main-nav" onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
      <nav className={open ? 'navigation open' : 'navigation'} id="main-nav" aria-label="Main navigation">
        {links.map(([label, id]) => <a key={id} href={'#' + id} onClick={() => setOpen(false)}>{label}</a>)}
        <a className="button button-primary mobile-book" href="#booking" onClick={() => setOpen(false)}>Book a visit <ArrowUpRight size={16} /></a>
      </nav>
      <a className="button button-primary nav-book" href="#booking">Book a visit <ArrowUpRight size={16} /></a>
    </div>
  </header>;
}

function Hero() {
  return <>
    <section className="hero" aria-labelledby="hero-heading">
      <div className="shell hero-inner">
        <div className="hero-content">
          <p className="eyebrow">{site.tagline}</p>
          <h1 id="hero-heading">The barber who<br />comes to you.</h1>
          <p>Professional haircuts and grooming for men, women and kids, right at your doorstep in Bangalore.</p>
          <div className="hero-actions">
            <a className="button button-primary" href="#booking">Book an appointment <ArrowUpRight size={18} /></a>
            <WhatsApp />
          </div>
          <span className="barber-stripe" aria-hidden="true" />
        </div>
        <figure className="hero-media">
          <img src="/images/hero.webp" alt="Editorial illustration of a barber trimming a client’s hair with clippers" fetchPriority="high" width="1536" height="1024" />
        </figure>
      </div>
    </section>
    <div className="trust-band">
      <div className="shell trust-items">
        <span><MapPin size={19} />All across Bangalore</span>
        <span><Scissors size={19} />Home, office & private visits</span>
        <span><Star size={19} />{site.clientCount}+ satisfied clients</span>
      </div>
    </div>
  </>;
}

function Benefits() {
  return <section id="why" className="section shell">
    <Reveal><SectionHeading label="Why Hills Boy Cut" title="Salon-quality care," italic="where you are." /></Reveal>
    <div className="benefit-grid">
      {benefits.map(([Icon, title, copy]) => <Reveal key={title} className="benefit">
        <span className="tile-icon"><Icon size={21} /></span><div><h3>{title}</h3><p>{copy}</p></div>
      </Reveal>)}
    </div>
  </section>;
}

function Price({ value }) {
  return <span className="price">{value === 0 ? 'Free' : 'Starting from ₹' + (value == null ? '___' : value.toLocaleString('en-IN'))}</span>;
}

function Services({ onService, onLocation }) {
  return <section id="services" className="section region">
    <div className="shell">
      <Reveal><SectionHeading label="The service menu" title="Good hair." italic="Your place." copy="Find the right cut, shape or style for your next appointment." /></Reveal>
      <div className="service-grid">
        {site.services.map((service) => {
          const Icon = serviceIcons[service.icon] || Scissors;
          return <Reveal key={service.id} className={'service-card' + (service.image ? ' image-card' : '')}>
            {service.image && <img src={service.image} alt={service.alt} width="512" height="720" loading="lazy" />}
            <div className="service-body">
              {!service.image && <Icon size={24} className="service-icon" />}
              <h3>{service.name}</h3>
              <p>{service.description}</p>
              <div className="service-bottom"><Price value={service.price} />
                <a className="icon-button" href="#booking" aria-label={'Book ' + service.name} onClick={() => onService(service.id)}><ArrowUpRight size={18} /></a>
              </div>
            </div>
          </Reveal>;
        })}
      </div>
      <div className="visit-grid">
        {site.locations.map((location) => <a href="#booking" className="visit-option" key={location.id} onClick={() => onLocation(location.id)}>
          <div><h3>{location.name} visit</h3><p>{location.description}</p><Price value={site.visitPrices[location.id]} /></div><ArrowUpRight size={18} />
        </a>)}
      </div>
    </div>
  </section>;
}

function How() {
  return <section id="how-it-works" className="section shell">
    <Reveal><SectionHeading label="How it works" title="From booking" italic="to fresh cut." /></Reveal>
    <div className="step-grid">{steps.map(([Icon, title, copy], index) => <Reveal className="step" key={title}>
      <div className="step-marker"><Icon size={23} /><span>Step {index + 1}</span></div>
      <h3>{title}</h3><p>{copy}</p>
    </Reveal>)}</div>
    <a className="text-link mt-8" href="#booking">Book your visit <ArrowRight size={17} /></a>
  </section>;
}

function Testimonials() {
  const [index, setIndex] = useState(0);
  const count = site.reviews.length;
  const review = site.reviews[index];
  return <section className="section shell review-section" id="reviews">
    <Reveal>
      <SectionHeading label="Client feedback" title="Across" italic="Bangalore." />
      <div className="client-count"><ClientCounter count={site.clientCount} /><span>Satisfied clients</span></div>
    </Reveal>
    {review && <div className="review-card" aria-roledescription="carousel" aria-label="Client reviews">
      <Quote size={24} className="service-icon" aria-hidden="true" />
      <div aria-live="polite">
        {site.reviewsAreExamples && <p className="sample-label">Sample review</p>}
        <blockquote>“{review.quote}”</blockquote>
        <p className="review-name">{review.name}</p>
      </div>
      {count > 1 && <div className="review-controls">
        <span>{index + 1} / {count}</span>
        <div><button className="icon-button" type="button" aria-label="Previous review" onClick={() => setIndex((index + count - 1) % count)}><ChevronLeft size={20} /></button>
          <button className="icon-button" type="button" aria-label="Next review" onClick={() => setIndex((index + 1) % count)}><ChevronRight size={20} /></button></div>
      </div>}
    </div>}
  </section>;
}

function Area() {
  return <section className="section region area-section" id="area">
    <div className="shell area-layout">
      <Reveal><SectionHeading label="Service area" title="Serving all of" italic="Bangalore." copy="Book at your home, office or any private residence across the city." /></Reveal>
      <div className="area-list" aria-label="Some Bangalore neighbourhoods we visit">{site.areas.map((area) => <span key={area}><MapPin size={16} />{area}</span>)}</div>
    </div>
  </section>;
}

function Contact() {
  return <section id="contact" className="shell section split-section">
    <div>
      <SectionHeading label="Contact" title="Let’s" italic="talk hair." copy="Ask about availability, a style or a visit to your neighbourhood." />
      <div className="contact-links">
        <WhatsApp className="text-link">Chat on WhatsApp</WhatsApp>
        <a className="text-link" href={'tel:' + site.phone.replace(/\s/g, '')}><Phone size={17} />{site.phone}</a>
        <a className="text-link" href={site.instagram} rel="noopener noreferrer" target="_blank"><Instagram size={17} />{site.instagramHandle}</a>
      </div>
    </div>
    <ContactForm />
  </section>;
}

function Footer() {
  return <footer className="footer"><div className="shell">
    <div className="footer-main"><div><Brand /><p>{site.tagline}</p></div>
      <nav aria-label="Footer navigation">{links.map(([label, id]) => <a key={id} href={'#' + id}>{label}</a>)}</nav>
      <div className="footer-social"><External href={site.instagram}>Instagram</External><WhatsApp className="text-link">WhatsApp</WhatsApp></div>
    </div>
    <div className="footer-bottom"><p>© {new Date().getFullYear()} {site.name}. All rights reserved.</p><a href="/admin">Owner login</a></div>
  </div></footer>;
}

export default function App() {
  const [selection, setSelection] = useState({});
  return <>
    <a href="#main" className="skip-link">Skip to content</a><div id="top" />
    <Header />
    <main id="main">
      <Hero /><Benefits />
      <Services onService={(service) => setSelection({ service })} onLocation={(location) => setSelection({ location })} />
      <How /><Reels /><Testimonials /><Area />
      <section id="booking" className="shell section split-section booking-section">
        <div><SectionHeading label="Appointments" title="Book your" italic="next cut." copy="Share your details and a preferred time. We’ll get in touch to confirm your visit." />
          <div className="booking-note"><Clock3 size={19} /><p>All time slots are in Indian Standard Time.</p></div>
          <div className="booking-note"><MapPin size={19} /><p>Home, office and private residence visits across Bangalore.</p></div>
        </div>
        <BookingForm selection={selection} />
      </section>
      <div className="region"><Contact /></div>
    </main>
    <Footer /><WhatsApp className="floating-chat"><span className="sr-only">WhatsApp Hills Boy Cut</span></WhatsApp>
  </>;
}
