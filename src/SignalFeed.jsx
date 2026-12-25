import { useEffect, useRef, useState } from 'react';
import { CITIES } from './cities';
import { shared } from './shared';

const NAMES = [
  'Ahmet Y.', 'Mehmet K.', 'Ayşe D.', 'Fatma S.', 'Emre T.', 'Zeynep A.',
  'Burak Ö.', 'Elif N.', 'Can B.', 'Merve Ç.', 'Yusuf G.', 'Selin P.',
  'Okan R.', 'Deniz U.', 'Hakan V.', 'İrem L.',
];
const ACTIONS = [
  'sisteme bağlandı', 'yeni kayıt oluşturdu', 'sinyal gönderdi',
  'çevrimiçi oldu', 'oturum açtı', 'veri senkronize etti',
];

export default function SignalFeed() {
  const [items, setItems] = useState([]);
  const [visible, setVisible] = useState(false);
  const idRef = useRef(0);

  useEffect(() => {
    const iv = setInterval(() => {
      const p = shared.progress;
      setVisible(p > 0.62 && p < 0.97);
      if (p <= 0.62 || p >= 0.97) return;
      const city = CITIES[Math.floor(Math.random() * CITIES.length)];
      shared.flashes[city.name] = performance.now();
      const entry = {
        id: idRef.current++,
        city: city.name,
        name: NAMES[Math.floor(Math.random() * NAMES.length)],
        action: ACTIONS[Math.floor(Math.random() * ACTIONS.length)],
        time: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      };
      setItems((prev) => [entry, ...prev].slice(0, 5));
    }, 1300);
    return () => clearInterval(iv);
  }, []);

  return (
    <div className={`feed ${visible ? 'show' : ''}`}>
      <div className="feed-head">
        <span className="live-dot" />
        <span>CANLI SİNYAL AKIŞI</span>
      </div>
      {items.map((it) => (
        <div className="toast" key={it.id}>
          <div className="toast-dot" />
          <div className="toast-body">
            <div className="toast-line">
              <b>{it.name}</b>
              <span className="toast-city">{it.city}</span>
            </div>
            <div className="toast-sub">
              {it.action} <span>· {it.time}</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
