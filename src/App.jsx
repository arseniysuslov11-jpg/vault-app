
import React, { useEffect, useRef, useState } from 'react';
import {
  Zap, User, Package, Clock3, Gavel, Gift,
  CheckSquare, Users, X, Lock
} from 'lucide-react';
import './style.css';

const API_URL = 'https://meticulous-illumination-production-71ca8854.up.railway.app';

const rarity = {
  common: ['ОБЫЧНЫЕ', '#999999'],
  rare: ['РЕДКИЕ', '#65a9dc'],
  epic: ['ЭПИЧЕСКИЕ', '#9b86e8'],
  legendary: ['ЛЕГЕНДАРНЫЕ', '#d5b66c'],
  mythic: ['МИФИЧЕСКИЕ', '#e77b9d']
};

const previewWatches = [
  ['Casio', 'G-Shock'], ['Tissot', 'PRX'],
  ['Seiko', 'Presage'], ['Omega', 'Seamaster'],
  ['Rolex', 'Submariner'], ['Cartier', 'Santos'],
  ['Hamilton', 'Khaki'], ['Patek Philippe', 'Nautilus']
];

function WatchCard({ watch, winner = false }) {
  return (
    <div className={`reel-card ${winner ? 'winner' : ''}`}>
      <div className="watch-art">
        <div className="watch-strap" />
        <div className="watch-face">
          <span>✦</span>
          <i />
        </div>
      </div>
      <strong>{watch.name}</strong>
      <small>{watch.brand}</small>
    </div>
  );
}

export default function App() {
  const [player, setPlayer] = useState(null);
  const [energy, setEnergy] = useState(0);
  const [balance, setBalance] = useState(0);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [opening, setOpening] = useState(false);
  const [rolling, setRolling] = useState(false);
  const [result, setResult] = useState(null);
  const [tab, setTab] = useState('cases');
  const [track, setTrack] = useState([]);
  const [position, setPosition] = useState(0);

  const tg = window.Telegram?.WebApp;
  const viewportRef = useRef(null);
  const winnerRef = useRef(null);

  useEffect(() => {
    let alive = true;

    async function login() {
      if (!tg?.initData) {
        setStatus('error');
        setError('Открой VAULT через Telegram');
        return;
      }

      try {
        tg.ready();
        tg.expand();

        const response = await fetch(`${API_URL}/api/auth/telegram`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ initData: tg.initData })
        });

        const data = await response.json();
        if (!response.ok || !data.ok) throw new Error(data.message || data.error);

        if (!alive) return;
        setPlayer(data.player);
        setEnergy(Number(data.player.energy || 0));
        setBalance(Number(data.player.balance || 0));
        setStatus('ready');
      } catch (e) {
        if (!alive) return;
        setError(e.message || 'Ошибка авторизации');
        setStatus('error');
      }
    }

    login();
    return () => { alive = false; };
  }, []);

  async function openCase() {
    if (opening || rolling || status !== 'ready' || energy < 1) return;

    setOpening(true);
    setError('');
    setResult(null);

    try {
      const response = await fetch(`${API_URL}/api/game/open-case`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ initData: tg.initData })
      });

      const data = await response.json();
      if (!response.ok || !data.ok) {
        throw new Error(data.message || data.error || 'Ошибка открытия');
      }

      const won = data.watch;
      const items = Array.from({ length:  thirty }, () => {
        const sample = previewWatches[Math.floor(Math.random() * previewWatches.length)];
        return { brand: sample[0], name: sample[1] };
      });

      items[25] = { brand: won.brand, name: won.name, winner: true };
      setTrack(items);
      setEnergy(Number(data.player.energy));
      setBalance(Number(data.player.balance ?? balance));
      setPlayer(p => ({ ...p, ...data.player }));

      setPosition(0);
      setRolling(true);
      setOpening(false);

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          const viewport = viewportRef.current;
          const card = winnerRef.current;
          if (!viewport || !card) return;

          const center = card.offsetLeft + card.offsetWidth / 2;
          const target = center - viewport.clientWidth / 2;
          setPosition(-target);
        });
      });

      setTimeout(() => {
        setResult(won);
        setRolling(false);
        tg?.HapticFeedback?.notificationOccurred('success');
      }, 5200);
    } catch (e) {
      setError(e.message || 'Не удалось открыть кейс');
      setOpening(false);
      tg?.HapticFeedback?.notificationOccurred('error');
    }
  }

  const nav = [
    ['cases', Package, 'Кейсы'],
    ['collection', Clock3, 'Коллекция'],
    ['auction', Gavel, 'Аукцион'],
    ['shop', Gift, 'Магазин'],
    ['profile', User, 'Профиль']
  ];

  return (
    <main className="app">
      <header className="topbar">
        <div className="logo">VAULT<span>.</span></div>
        <div className="top-actions">
          <div className="balance"><span>＄</span>{balance.toLocaleString('en-US')}</div>
          <button className="profile-button" onClick={() => setTab('profile')}>
            <User size={19}/>
          </button>
        </div>
      </header>

      <section className="energy-panel">
        <div><Zap size={17}/><b>{energy} / 50</b></div>
        <span>ЭНЕРГИЯ</span>
        <div className="energy-bar"><i style={{ width: `${Math.min(100, energy * 2)}%` }}/></div>
      </section>

      {tab === 'cases' && (
        <section className="case-screen">
          <div className="intro">
            <span>ВАША КОЛЛЕКЦИЯ НАЧИНАЕТСЯ ЗДЕСЬ</span>
            <h1>Открывай. Находи. Собирай.</h1>
          </div>

          <div className="case-heading">
            <div><b>VAULT CASE</b><small>COLLECTOR EDITION</small></div>
            <span>⚡ 1</span>
          </div>

          <div className="reel-window" ref={viewportRef}>
            <div className="reel-pointer"/>
            <div className="reel-track" style={{
              transform: `translateX(${position}px)`,
              transition: rolling ? 'transform 5s cubic-bezier(.08,.72,.08,1)' : 'none'
            }}>
              {track.length === 0
                ? previewWatches.map((w, i) => <WatchCard key={i} watch={{brand:w[0],name:w[1]}}/>)
                : track.map((w, i) => (
                    <div ref={i === 25 ? winnerRef : null} key={i}>
                      <WatchCard watch={w} winner={i === 25}/>
                    </div>
                  ))}
            </div>
          </div>

          <div className="reel-hint">▼ ВАША НАХОДКА ▼</div>

          <button className="open-button" disabled={opening || rolling || status !== 'ready' || energy < 1} onClick={openCase}>
            {status === 'loading' ? 'ЗАГРУЗКА...' :
             status === 'error' ? 'НЕТ СОЕДИНЕНИЯ' :
             opening ? 'ПОДГОТОВКА...' :
             rolling ? 'РУЛЕТКА КРУТИТСЯ...' :
             energy < 1 ? 'НЕТ ЭНЕРГИИ' : 'ОТКРЫТЬ КЕЙС'}
          </button>

          <div className="regen"><Clock3 size={13}/> +1 энергия каждые 2 минуты</div>
          {error && <div className="error">{error}</div>}
        </section>
      )}

      {tab !== 'cases' && (
        <section className="other-screen">
          <span>VAULT / {tab.toUpperCase()}</span>
          <h2>{nav.find(n => n[0] === tab)?.[2]}</h2>
          {tab === 'shop' ? (
            <p>Премиальные наборы и предметы за Telegram Stars. Скоро здесь появится каталог.</p>
          ) : tab === 'profile' ? (
            <>
              <div className="profile-avatar"><User size={34}/></div>
              <h3>{player?.first_name || 'Коллекционер'}</h3>
              <p>Уровень {player?.level || 1}</p>
              <p>Баланс: ${balance.toLocaleString('en-US')}</p>
              <p>Энергия: {energy}/50</p>
            </>
          ) : (
            <p>Этот раздел подключим к серверу следующим этапом.</p>
          )}
        </section>
      )}

      <nav className="bottom-nav">
        {nav.map(([id, Icon, label]) => (
          <button key={id} className={tab === id ? 'nav-item active' : 'nav-item'} onClick={() => setTab(id)}>
            <Icon size={19}/>
            <span>{label}</span>
          </button>
        ))}
      </nav>

      {result && (
        <div className="result-overlay">
          <div className="result-card">
            <button className="close-result" onClick={() => setResult(null)}><X/></button>
            <div className="result-rarity" style={{color:rarity[result.rarity]?.[1]}}>
              {rarity[result.rarity]?.[0] || result.rarity}
            </div>
            <div className="result-watch"><div className="watch-art large"><div className="watch-strap"/><div className="watch-face"><span>✦</span><i/></div></div></div>
            <small>{result.brand}</small>
            <h2>{result.name}</h2>
            <p>{({excellent:'Отличное состояние',worn:'Есть следы носки',heavily_worn:'Сильно изношены'})[result.condition] || result.condition}</p>
            <h2>${Number(result.price).toLocaleString('en-US')}</h2>
            <code>{result.serial_number}</code>
            <button className="open-button" onClick={() => setResult(null)}>В КОЛЛЕКЦИЮ</button>
          </div>
        </div>
      )}
    </main>
  );
}
