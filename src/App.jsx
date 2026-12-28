import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import Globe from './Globe';
import Tunnel, { SCREENS, pAt, HALF_WIN, CAP_SHIFT } from './Tunnel';
import SignalFeed from './SignalFeed';
import { shared, tunnelShared, LOW } from './shared';
import { PRODUCTS, WORDS, CAT_COLORS, SERVICES, PROCESS, WHY, CONTACT, IDEA_STEPS } from './products';

const clamp01 = (t) => Math.min(1, Math.max(0, t));
const fade = (p, a, b, c, d) => {
  const i = Math.min(1, Math.max(0, (p - a) / (b - a || 1)));
  const o = Math.min(1, Math.max(0, (d - p) / (d - c || 1)));
  return i * o;
};

function ProductCard({ p, i }) {
  const inner = (
    <>
      <div className="card-cover">
        <img src={p.cover} alt={p.name} loading="lazy" />
      </div>
      <div className="card-body">
        <div className="card-title-row">
          <h3>{p.name}</h3>
          <span className="card-arrow">↗</span>
        </div>
        <p>{p.desc}</p>
        <div className="card-meta">
          <span className="card-cat" style={{ '--cat': CAT_COLORS[p.cat] }}>{p.cat}</span>
          {p.link && <span className="card-live"><i />CANLI</span>}
        </div>
      </div>
    </>
  );
  return p.link ? (
    <a className="card reveal" href={p.link} target="_blank" rel="noreferrer" style={{ '--d': `${(i % 4) * 80}ms` }}>{inner}</a>
  ) : (
    <div className="card reveal" style={{ '--d': `${(i % 4) * 80}ms` }}>{inner}</div>
  );
}

function IdeaForm() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [idea, setIdea] = useState('');
  const [state, setState] = useState('idle'); // idle | sending | done | error

  const send = async (e) => {
    e.preventDefault();
    setState('sending');
    try {
      const r = await fetch('https://formsubmit.co/ajax/lux.studio.tr@gmail.com', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          _subject: `Yeni Üretim Fikri — ${name || 'Adsız'}`,
          name: name || 'Belirtilmedi',
          email,
          idea,
        }),
      });
      setState(r.ok ? 'done' : 'error');
      if (r.ok) { setName(''); setEmail(''); setIdea(''); }
    } catch {
      setState('error');
    }
  };

  if (state === 'done') {
    return (
      <div className="idea-form reveal idea-done">
        <div className="idea-done-icon">✓</div>
        <h3>Fikrin ulaştı!</h3>
        <p>Üretime alırsak <b>{email || 'mailine'}</b> haber vereceğiz.</p>
        <button className="btn btn-ghost" onClick={() => setState('idle')}>Yeni fikir gönder</button>
      </div>
    );
  }

  return (
    <form className="idea-form reveal" onSubmit={send}>
      <input
        type="text" placeholder="Adın (isteğe bağlı)" value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <input
        type="email" placeholder="E-posta adresin" value={email}
        onChange={(e) => setEmail(e.target.value)} required
      />
      <textarea
        placeholder="İhtiyacın olan site veya aracı anlat…" value={idea}
        onChange={(e) => setIdea(e.target.value)} rows={3} required
      />
      <button type="submit" className="btn btn-primary" disabled={state === 'sending'}>
        {state === 'sending' ? 'Gönderiliyor…' : 'Fikrini Gönder'} <span>↗</span>
      </button>
      <span className="idea-note">
        {state === 'error'
          ? 'Gönderilemedi — WhatsApp üzerinden de yazabilirsin.'
          : 'Fikrin mailimize düşer. Üretirsek haber e-postana gelir.'}
      </span>
      {state === 'error' && (
        <a className="btn btn-ghost" href={`${CONTACT.whatsapp}?text=${encodeURIComponent(`Fikir: ${idea}`)}`} target="_blank" rel="noreferrer">
          WhatsApp'tan Gönder ↗
        </a>
      )}
    </form>
  );
}

export default function App() {
  const nav = useRef();
  const space = useRef();
  const sec1 = useRef();
  const sec2 = useRef();
  const sec3 = useRef();
  const sec4 = useRef();
  const altRef = useRef();
  const barRef = useRef();
  const statRef = useRef();
  const wordRefs = useRef([]);
  const wordIdx = useRef();
  const dimRef = useRef();
  const tunnelSpace = useRef();
  const capRefs = useRef([]);
  const tunnelCv = useRef();
  const flashRef = useRef();
  const cvWrapRef = useRef();
  const shareToast = useRef();
  const [menuOpen, setMenuOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [loadPct, setLoadPct] = useState(0);
  const [globeOn, setGlobeOn] = useState(true);
  const [tunOn, setTunOn] = useState(false);

  // dunya dokulari yuklenmeden sayfa acilmasin
  useEffect(() => {
    const TEX = ['/textures/earth-day-8k.jpg', '/textures/earth-night-8k.jpg', '/textures/earth-normal.jpg', '/textures/earth-specular.jpg', '/textures/earth-clouds.png'];
    const t0 = performance.now();
    let done = 0;
    const finish = () => {
      setLoadPct(100);
      const wait = Math.max(0, 900 - (performance.now() - t0));
      setTimeout(() => setReady(true), wait);
    };
    const tick = () => { ++done === TEX.length ? finish() : setLoadPct(Math.round((done / TEX.length) * 100)); };
    TEX.forEach((u) => new THREE.TextureLoader().load(u, tick, undefined, tick));
    const fail = setTimeout(finish, 9000); // guvenlik: 9sn sonra ne olursa olsun ac
    return () => clearTimeout(fail);
  }, []);

  const shareSite = async () => {
    const data = {
      title: 'NED Studio — Dijital Ürün Stüdyosu',
      text: 'Fikirden ürüne: web siteleri, uygulamalar ve AI araçları üreten bağımsız stüdyo.',
      url: window.location.origin,
    };
    if (navigator.share) { try { await navigator.share(data); return; } catch { return; } }
    try { await navigator.clipboard.writeText(data.url); } catch { /* yok */ }
    const el = shareToast.current;
    if (el) {
      el.classList.add('show');
      clearTimeout(el._t);
      el._t = setTimeout(() => el.classList.remove('show'), 2200);
    }
  };

  useEffect(() => {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);
    const onScroll = () => {
      const h = space.current ? space.current.offsetHeight : 1;
      const max = Math.max(1, h - window.innerHeight);
      const rawT = Math.min(1, Math.max(0, window.scrollY / max));
      // son kuyruk hızlandırılsın: %78'den sonra progress ivmelenir, boş bekleme kısalır
      shared.rawProgress = rawT <= 0.78 ? rawT : Math.min(1, rawT + 0.9 * (rawT - 0.78) * (rawT - 0.78));
      if (tunnelSpace.current) {
        const top = tunnelSpace.current.offsetTop;
        const th = tunnelSpace.current.offsetHeight - window.innerHeight;
        tunnelShared.raw = Math.min(1, Math.max(0, (window.scrollY - top) / Math.max(1, th)));
      }
      const tr = tunnelShared.raw;
      setGlobeOn(tr <= 0.07);   // dunya gorunmuyorsa render'i durdur
      setTunOn(tr > 0 && tr < 1); // tunel sadece ekrandayken render edilsin
      if (nav.current) nav.current.classList.toggle('scrolled', window.scrollY > 40);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  useEffect(() => {
    let raf;
    const t0 = performance.now();
    const tick = () => {
      const p = shared.progress;
      if (sec1.current) {
        sec1.current.style.opacity = fade(p, -0.01, 0, 0.11, 0.15);
        sec1.current.style.transform = `translateY(${p * -60}px)`;
      }
      const wStarts = [0.17, 0.225, 0.28, 0.335];
      const wDur = 0.05;
      let shown = 0;
      wordRefs.current.forEach((el, i) => {
        if (!el) return;
        const wp = Math.min(1, Math.max(0, (p - wStarts[i]) / wDur));
        const e = wp * wp * (3 - 2 * wp);
        if (wp >= 1) shown++;
        const dir = i % 2 === 0 ? -1 : 1;
        el.style.opacity = e;
        el.style.transform = `translateX(${dir * (1 - e) * 80}px)`;
      });
      if (sec2.current) sec2.current.style.opacity = fade(p, 0.14, 0.17, 0.43, 0.47);
      if (wordIdx.current) wordIdx.current.textContent = `0${shown} / 0${WORDS.length}`;

      if (sec3.current) sec3.current.style.opacity = fade(p, 0.44, 0.5, 0.6, 0.66);
      if (sec4.current) sec4.current.style.opacity = fade(p, 0.66, 0.74, 0.94, 0.99);
      if (altRef.current) {
        const pb = Math.min(1, Math.max(0, (p - 0.42) / 0.58));
        const e = pb * pb * (3 - 2 * pb);
        const dist = 3.15 + (1.62 - 3.15) * e;
        altRef.current.textContent = `${Math.max(0, Math.round((dist - 1) * 6371)).toLocaleString('tr-TR')} km`;
      }
      if (barRef.current) barRef.current.style.width = `${Math.round(Math.min(1, Math.max(0, (p - 0.42) / 0.58)) * 100)}%`;
      if (statRef.current && p > 0.62) {
        const s = Math.floor((performance.now() - t0) / 900);
        statRef.current.textContent = (1500 + s * 13).toLocaleString('tr-TR');
      }
      if (dimRef.current) dimRef.current.style.opacity = Math.min(0.85, Math.max(0, (p - 0.86) / 0.14) * 0.85);

      const tp = tunnelShared.progress;
      // sinematik geçiş: tünel canvas'ı blur+zoom ile belirir, warp flaşı patlar
      if (tunnelCv.current) {
        const e = clamp01(tp / 0.055);
        tunnelCv.current.style.opacity = e;
        tunnelCv.current.style.transform = `scale(${1.18 - e * 0.18})`;
        tunnelCv.current.style.filter = e >= 1 ? 'none' : `blur(${(1 - e) * 14}px) brightness(${0.4 + e * 0.6})`;
      }
      if (flashRef.current) flashRef.current.style.opacity = 0;
      // tünel sahnesi tamamen kapladıktan sonra globe canvas'ını gizle
      if (cvWrapRef.current) cvWrapRef.current.style.opacity = 1 - clamp01((tp - 0.07) / 0.06);
      capRefs.current.forEach((el, i) => {
        if (!el) return;
        const pc = pAt(i) - CAP_SHIFT;
        const e = fade(tp, pc - HALF_WIN * 0.95, pc - HALF_WIN * 0.4, pc + HALF_WIN * 0.5, pc + HALF_WIN * 0.95);
        el.style.opacity = Math.max(0, e);
        el.style.transform = `translateY(${(1 - Math.min(1, Math.max(0, e))) * 26}px)`;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && e.target.classList.add('in-view')),
      { threshold: 0.12 }
    );
    document.querySelectorAll('.reveal').forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <>
      <div className={`loader${ready ? ' done' : ''}`}>
        <img src="/logos/nedstudio.png" alt="NED Studio" className="loader-logo" />
        <div className="loader-name">NED&nbsp;STUDIO</div>
        <div className="loader-bar"><i style={{ width: `${loadPct}%` }} /></div>
        <div className="loader-pct">{loadPct}%</div>
      </div>
      <nav className="nav" ref={nav}>
        <a className="nav-brand" href="#top" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
          <img src="/logos/nedstudio.png" alt="NED Studio" />
          <span>NED<b>STUDIO</b></span>
        </a>
        <div className="nav-links">
          <a href="#hizmetler">Hizmetler</a>
          <a href="#urunler">Ürünler</a>
          <a href="#surec">Süreç</a>
          <a href="#hakkimizda">Hakkımızda</a>
          <a href="#fikir">Fikrin Var mı?</a>
          <a href="#iletisim" className="nav-cta">İletişim</a>
          <button className="nav-share" onClick={shareSite} title="Siteyi paylaş" aria-label="Siteyi paylaş">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.59 13.51l6.83 3.98M15.41 6.51l-6.82 3.98"/></svg>
            <span>Paylaş</span>
          </button>
          <button className="nav-burger" onClick={() => setMenuOpen(!menuOpen)} aria-label="Menü">
            {menuOpen ? '✕' : '☰'}
          </button>
        </div>
        <div className={`nav-dim${menuOpen ? ' open' : ''}`} onClick={() => setMenuOpen(false)} />
        <div className={`nav-menu${menuOpen ? ' open' : ''}`}>
          <div className="nav-menu-head">MENÜ</div>
          <a href="#hizmetler" onClick={() => setMenuOpen(false)}>Hizmetler</a>
          <a href="#urunler" onClick={() => setMenuOpen(false)}>Ürünler</a>
          <a href="#surec" onClick={() => setMenuOpen(false)}>Süreç</a>
          <a href="#hakkimizda" onClick={() => setMenuOpen(false)}>Hakkımızda</a>
          <a href="#fikir" onClick={() => setMenuOpen(false)}>Fikrin Var mı?</a>
          <a href="#iletisim" onClick={() => setMenuOpen(false)}>İletişim</a>
          <button className="nav-menu-share" onClick={() => { setMenuOpen(false); shareSite(); }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.59 13.51l6.83 3.98M15.41 6.51l-6.82 3.98"/></svg>
            Siteyi Paylaş
          </button>
        </div>
      </nav>

      <div className="canvas-wrap" id="top" ref={cvWrapRef}>
        <Canvas camera={{ position: [-3.7, 2, 6.4], fov: 42, near: 0.01, far: 300 }} dpr={LOW ? [1, 1.5] : [1, 2.5]} gl={{ antialias: !LOW, powerPreference: 'high-performance' }} frameloop={globeOn ? 'always' : 'never'}>
          <color attach="background" args={['#000000']} />
          <Globe />
        </Canvas>
      </div>
      <div ref={dimRef} className="canvas-dim" />

      <section ref={sec1} className="overlay hero">
        <img className="hero-logo" src="/logos/nedstudio.png" alt="NED Studio" />
        <div className="brand">NED STUDIO</div>
        <h1>
          FİKİRDEN ÜRÜNE
          <br />
          <span className="accent">DİJİTAL STÜDYO</span>
        </h1>
        <p>Web siteleri, uygulamalar ve yapay zekâ araçları — Türkiye'den dünyaya.</p>
        <div className="scroll-cue">
          <span>KEŞFETMEK İÇİN KAYDIR</span>
          <div className="cue-line"><div className="cue-dot" /></div>
        </div>
      </section>

      <section ref={sec2} className="overlay words" style={{ opacity: 0 }}>
        <div className="words-inner">
          <div className="hud-label">NE YAPIYORUZ</div>
          <div className="words-stack">
            {WORDS.map((w, i) => (
              <div
                key={w}
                className={`word-row ${i % 2 ? 'right' : 'left'}`}
                ref={(el) => (wordRefs.current[i] = el)}
                style={{ opacity: 0 }}
              >
                <span className="word-num mono">0{i + 1}</span>
                <span className="word">{w}</span>
              </div>
            ))}
          </div>
          <div ref={wordIdx} className="word-idx mono">00 / 0{WORDS.length}</div>
        </div>
      </section>

      <section ref={sec3} className="overlay hud" style={{ opacity: 0 }}>
        <div className="hud-box">
          <div className="hud-label">KONUM</div>
          <div className="hud-target">TÜRKİYE</div>
          <div className="hud-coord">38.9° K · 35.4° D</div>
          <div className="hud-row">
            <span>İRTİFA</span>
            <span ref={altRef} className="mono">13 000 km</span>
          </div>
          <div className="hud-bar"><div ref={barRef} className="hud-bar-fill" /></div>
        </div>
      </section>

      <section ref={sec4} className="overlay live" style={{ opacity: 0 }}>
        <div className="live-left">
          <div className="hud-label">AĞ DURUMU</div>
          <h2>KULLANICILARIMIZ<br /><span className="accent">CANLI</span></h2>
          <p className="live-sub">Ürünlerimiz Türkiye'nin dört bir yanında aktif.</p>
          <div className="stat">
            <span ref={statRef} className="stat-num mono">1 500</span>
            <span className="stat-label">çevrimiçi kullanıcı</span>
          </div>
        </div>
      </section>

      <SignalFeed />
      <div className="vignette" />
      <div className="grain" />

      <div ref={space} className="scroll-space" />

      <div ref={tunnelSpace} className="tunnel-space">
        <div className="tunnel-sticky">
          <div ref={tunnelCv} className="tunnel-cv" style={{ opacity: 0 }}>
            <Canvas camera={{ position: [0, 0, 7.5], fov: 58, near: 0.1, far: 220 }} dpr={LOW ? [1, 1.4] : [1, 2]} gl={{ antialias: !LOW, powerPreference: 'high-performance' }} frameloop={tunOn ? 'always' : 'never'}>
              <color attach="background" args={['#02040a']} />
              <Tunnel />
            </Canvas>
          </div>
          <div ref={flashRef} style={{ display: 'none' }} />
          {SCREENS.map((p, i) => (
            <div
              key={p.name}
              ref={(el) => (capRefs.current[i] = el)}
              className={`tunnel-cap ${i % 2 === 0 ? 'right' : 'left'}`}
              style={{ opacity: 0 }}
            >
              <span className="tunnel-cap-num mono">0{i + 1}</span>
              <h3>{p.name}</h3>
              <span className="tunnel-cap-cat">{p.cat}</span>
              <p>{p.desc}</p>
              {p.link && <a href={p.link} target="_blank" rel="noreferrer" className="tunnel-cap-link">Siteyi Aç ↗</a>}
            </div>
          ))}
          <div className="vignette" />
        </div>
      </div>

      <main className="page-content">
        <section id="urunler" className="products">
          <div className="section-head">
            <div className="hud-label">PORTFÖY</div>
            <h2>ÜRÜNLERİMİZ <span className="accent">· {PRODUCTS.filter((p) => !p.client).length}</span></h2>
            <p>Geliştirdiğimiz web siteleri, uygulamalar ve araçlar.</p>
          </div>
          <div className="marquee">
            <div className="marquee-track">
              {[...PRODUCTS, ...PRODUCTS].map((p, i) => (
                <span key={i}>{p.name}<i>✦</i></span>
              ))}
            </div>
          </div>
          <div className="grid prod-grid">
            {PRODUCTS.filter((p) => !p.client).map((p, i) => <ProductCard key={p.name} p={p} i={i} />)}
          </div>
          <div className="section-head client-head">
            <div className="hud-label">REFERANSLAR</div>
            <h3>MÜŞTERİ <span className="accent">PROJELERİ</span></h3>
            <p>Müşterilerimiz için tasarlayıp geliştirdiğimiz kurumsal siteler.</p>
          </div>
          <div className="grid client-grid">
            {PRODUCTS.filter((p) => p.client).map((p, i) => <ProductCard key={p.name} p={p} i={i} />)}
          </div>
        </section>

        <section id="hizmetler" className="services">
          <div className="section-head">
            <div className="hud-label">HİZMETLER</div>
            <h2>NE <span className="accent">YAPIYORUZ</span></h2>
            <p>Tek çatı altında dört uzmanlık — fikirden canlı ürüne.</p>
          </div>
          <div className="services-grid">
            {SERVICES.map((s, i) => (
              <div key={s.title} className="service-card reveal" style={{ '--d': `${(i % 4) * 90}ms` }}>
                <div className="service-icon">{s.icon}</div>
                <h3>{s.title}</h3>
                <p>{s.desc}</p>
                <ul>
                  {s.feats.map((f) => <li key={f}>{f}</li>)}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section id="surec" className="process">
          <div className="section-head">
            <div className="hud-label">SÜREÇ</div>
            <h2>NASIL <span className="accent">ÇALIŞIYORUZ</span></h2>
          </div>
          <div className="process-track">
            {PROCESS.map((s, i) => (
              <div key={s.num} className="process-step reveal" style={{ '--d': `${i * 110}ms` }}>
                <span className="process-num mono">{s.num}</span>
                <h3>{s.title}</h3>
                <p>{s.desc}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="why">
          <div className="why-inner">
            <div className="hud-label">NEDEN NED STUDIO</div>
            <div className="why-grid">
              {WHY.map((w, i) => (
                <div key={w.k} className="why-item reveal" style={{ '--d': `${i * 70}ms` }}>
                  <span className="why-k">{w.k}</span>
                  <span className="why-v">{w.v}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="fikir" className="idea">
          <div className="idea-inner">
            <div className="idea-left">
              <div className="hud-label">SENDEN GELSİN</div>
              <h2>FİKRİN VAR MI?<br /><span className="accent">BURADA ÜRETİYORUZ</span></h2>
              <p className="idea-sub">
                İnsanların ihtiyacı olan siteleri ve araçları üretiyoruz. Bir fikrin mi var?
                Bize bildir — aklımıza yatarsa gerçeğe dönüştürelim.
              </p>
              <div className="idea-steps">
                {IDEA_STEPS.map((s, i) => (
                  <div key={s.num} className="idea-step reveal" style={{ '--d': `${i * 110}ms` }}>
                    <span className="idea-step-num mono">{s.num}</span>
                    <div>
                      <h4>{s.title}</h4>
                      <p>{s.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <IdeaForm />
          </div>
        </section>

        <section className="cta">
          <div className="cta-box reveal">
            <div className="hud-label">PROJEN Mİ VAR?</div>
            <h2>BİRLİKTE <span className="accent">YAPALIM</span></h2>
            <p>Fikrini anlat — 24 saat içinde dönüş yapalım.</p>
            <div className="cta-btns">
              <a className="btn btn-primary" href={CONTACT.whatsapp} target="_blank" rel="noreferrer">
                WhatsApp'tan Yaz <span>↗</span>
              </a>
              <a className="btn btn-ghost" href="#urunler">Ürünleri İncele</a>
              <button className="btn btn-ghost" onClick={shareSite}>Siteyi Paylaş ↗</button>
            </div>
          </div>
        </section>

        <section id="hakkimizda" className="about">
          <div className="about-inner">
            <div className="stat-box reveal">
              <span className="stat-num mono">{PRODUCTS.length}+</span>
              <span className="stat-label">canlı ürün</span>
            </div>
            <div className="stat-box reveal" style={{ '--d': '100ms' }}>
              <span className="stat-num mono">4</span>
              <span className="stat-label">uzmanlık alanı</span>
            </div>
            <div className="stat-box reveal" style={{ '--d': '200ms' }}>
              <span className="stat-num mono">TR→WW</span>
              <span className="stat-label">Türkiye'den dünyaya</span>
            </div>
          </div>
          <p className="about-text reveal">
            NED Studio; web tasarımı, uygulama geliştirme, yapay zekâ ve içerik üretimi alanlarında
            çalışan bağımsız bir dijital stüdyodur. Her ürünümüzü fikirden yayına kadar kendimiz tasarlıyor ve geliştiriyoruz.
          </p>
        </section>

        <footer id="iletisim">
          <div className="foot-grid">
            <div className="foot-col foot-brand">
              <img src="/logos/nedstudio.png" alt="NED Studio" />
              <div className="foot-name">NED<b>STUDIO</b></div>
              <p>Dijital ürünler tasarlıyor<br />ve geliştiriyoruz.</p>
            </div>
            <div className="foot-col">
              <div className="foot-h">ÜRÜNLER</div>
              {PRODUCTS.filter((p) => p.link).map((p) => (
                <a key={p.name} href={p.link} target="_blank" rel="noreferrer">{p.name} <span>↗</span></a>
              ))}
            </div>
            <div className="foot-col">
              <div className="foot-h">STÜDYO</div>
              <a href="#hizmetler">Hizmetler</a>
              <a href="#surec">Süreç</a>
              <a href="#urunler">Ürünler</a>
              <a href="#hakkimizda">Hakkımızda</a>
            </div>
            <div className="foot-col">
              <div className="foot-h">İLETİŞİM</div>
              <a href={CONTACT.whatsapp} target="_blank" rel="noreferrer">WhatsApp ↗</a>
              <a href="#top">Yukarı Dön ↑</a>
            </div>
          </div>
          <div className="foot-copy">© 2026 NED Studio — Tüm hakları saklıdır.</div>
        </footer>
      </main>

      <div ref={shareToast} className="share-toast">Link kopyalandı ✓</div>
    </>
  );
}
