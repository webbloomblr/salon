import { useEffect, useRef, useState } from 'react';
import { animate, useInView, useReducedMotion } from 'framer-motion';
import { Instagram, Play } from 'lucide-react';
import { site } from '../../shared/site.js';
import { External, Reveal, SectionHeading } from './ui.jsx';

function reelUrl(value) {
  try {
    const url = new URL(value);
    const match = /^\/reel\/([\w-]+)\/?$/.exec(url.pathname);
    if (url.protocol === 'https:' && ['www.instagram.com', 'instagram.com'].includes(url.hostname) && match) {
      return 'https://www.instagram.com/reel/' + match[1] + '/';
    }
  } catch {
    return '';
  }
  return '';
}

let embedScript;
function processInstagram() {
  if (window.instgrm?.Embeds) {
    window.instgrm.Embeds.process();
    return Promise.resolve();
  }
  if (!embedScript) {
    embedScript = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = '//www.instagram.com/embed.js';
      script.async = true;
      script.onload = resolve;
      script.onerror = () => {
        script.remove();
        reject(new Error('Instagram embed could not load.'));
      };
      document.head.append(script);
    }).catch((error) => {
      embedScript = undefined;
      throw error;
    });
  }
  return embedScript.then(() => window.instgrm?.Embeds?.process());
}

function Reel({ reel }) {
  const url = reelUrl(reel.url);
  const media = useRef(null);
  const container = useRef(null);
  const inView = useInView(media, { once: true, margin: '0px 0px 140px 0px' });
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const mount = container.current;
    if (!inView || !url || !mount) return;

    // Instagram replaces the blockquote with an iframe, so React leaves this container's children alone.
    const blockquote = document.createElement('blockquote');
    blockquote.className = 'instagram-media';
    blockquote.dataset.instgrmPermalink = url;
    blockquote.dataset.instgrmVersion = '14';
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = 'View this Reel on Instagram';
    blockquote.append(link);
    mount.append(blockquote);

    const observer = new MutationObserver(() => {
      if (mount.querySelector('iframe')) setLoaded(true);
    });
    observer.observe(mount, { childList: true, subtree: true });
    // The direct Reel link stays visible if the service is blocked or unavailable.
    processInstagram().catch(() => {});
    return () => {
      observer.disconnect();
      mount.replaceChildren();
    };
  }, [inView, url]);

  return <article className="reel-card">
    <div className={'reel-media' + (url && loaded ? ' reel-media-embedded' : '')} ref={media}>
      {url && <div className={'instagram-slot' + (loaded ? ' embed-ready' : '')} ref={container} />}
      {url && !loaded && <div className="reel-fallback">
        <Instagram size={28} aria-hidden="true" />
        <External href={url}>View this Reel on Instagram</External>
      </div>}
      {!url && <a href={site.instagram} target="_blank" rel="noopener noreferrer" className="reel-preview" aria-label={reel.title + ' on Instagram'}>
        {reel.image && <img src={reel.image} alt="" loading="lazy" width="512" height="720" />}
        <span><Play size={21} fill="currentColor" /></span>
      </a>}
    </div>
    <div className="reel-caption"><h3>{reel.title}</h3><External href={url || site.instagram}>Watch on Instagram</External></div>
  </article>;
}

export function Reels() {
  return <section id="work" className="section region"><div className="shell">
    <div className="section-top">
      <Reveal><SectionHeading label="From Instagram" title="See" italic="the work." /></Reveal>
      <External href={site.instagram}><Instagram size={17} />{site.instagramHandle}</External>
    </div>
    {site.reels.some((reel) => !reelUrl(reel.url)) && <p className="muted reel-note">Visit Instagram for the latest cuts and styles.</p>}
    <div className="reels-grid">{site.reels.map((reel) => <Reel key={reel.title} reel={reel} />)}</div>
  </div></section>;
}

export function ClientCounter({ count }) {
  const ref = useRef(null);
  const visible = useInView(ref, { once: true });
  const reduced = useReducedMotion();
  const [current, setCurrent] = useState(count);
  useEffect(() => {
    if (!visible || reduced) return;
    const controls = animate(0, count, { duration: 0.85, onUpdate: (value) => setCurrent(Math.round(value)) });
    return () => controls.stop();
  }, [count, reduced, visible]);
  return <strong ref={ref}><span className="sr-only">{count} plus</span><span aria-hidden="true">{reduced ? count : current}+</span></strong>;
}
