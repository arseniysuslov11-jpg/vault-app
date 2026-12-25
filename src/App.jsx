
import React, { useEffect, useState } from 'react';
import {
  Zap,
  User,
  Package,
  ChevronDown,
  Clock3,
  Plus
} from 'lucide-react';

const API_URL = 'https://meticulous-illumination-production-71ca8854.up.railway.app';

const watches = [
  {
    name: 'Rolex Submariner',
    brand: 'ROLEX',
    price: 12500,
    rarity: 'LEGENDARY',
    color: '#d5b66c'
  },
  {
    name: 'Omega Seamaster',
    brand: 'OMEGA',
    price: 5800,
    rarity: 'EPIC',
    color: '#9b86e8'
  },
  {
    name: 'Tissot PRX',
    brand: 'TISSOT',
    price: 650,
    rarity: 'RARE',
    color: '#65a9dc'
  }
];

export default function App() {
  const [player, setPlayer] = useState(null);
  const [energy, setEnergy] = useState(50);
  const [balance, setBalance] = useState(0);
  const [opening, setOpening] = useState(false);
  const [authStatus, setAuthStatus] = useState('loading');
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function authenticate() {
      const tg = window.Telegram?.WebApp;

      if (!tg || !tg.initData) {
        setAuthStatus('error');
        setAuthError('Открой VAULT через Telegram.');
        return;
      }

      try {
        tg.ready();
        tg.expand();

        const response = await fetch(`${API_URL}/api/auth/telegram`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            initData: tg.initData
          })
        });

        const result = await response.json();

        if (!response.ok || !result.ok || !result.player) {
          throw new Error(result.error || 'Не удалось войти в игру.');
        }

        if (cancelled) return;

        setPlayer(result.player);
        setEnergy(Number(result.player.energy ?? 50));
        setBalance(Number(result.player.balance ?? 0));
        setAuthStatus('success');
      } catch (error) {
        if (cancelled) return;

        setAuthError(error.message || 'Ошибка соединения с сервером.');
        setAuthStatus('error');
      }
    }

    authenticate();

    return () => {
      cancelled = true;
    };
  }, []);

  function openCase() {
    if (energy < 1 || opening || authStatus !== 'success') return;

    setEnergy(value => value - 1);
    setOpening(true);

    setTimeout(() => {
      setOpening(false);
      alert('Это пока демонстрационное открытие. Настоящую систему выпадения подключим следующим этапом.');
    }, 1200);
  }

  return (
    <main className="app">
      <header className="topbar">
        <div className="logo">VAULT<span>.</span></div>
        <button className="profile" title="Профиль">
          <User size={19} />
        </button>
      </header>

      {authStatus === 'loading' && (
        <div className="energy-note">
          Подключаем твой игровой профиль...
        </div>
      )}

      {authStatus === 'error' && (
        <div className="energy-note">
          {authError}
        </div>
      )}

      {authStatus === 'success' && (
        <div className="energy-note">
          Игрок: {player.first_name || 'Коллекционер'}
          {' · '}Уровень {player.level}
        </div>
      )}

      <section className="stats">
        <div className="stat">
          <Zap size={17} color="#f4c75e" />
          <div>
            <strong>{energy}/50</strong>
            <small>ЭНЕРГИЯ</small>
          </div>
          <Plus size={16} />
        </div>

        <div className="stat">
          <strong>${balance.toLocaleString('en-US')}</strong>
          <small>БАЛАНС</small>
        </div>
      </section>

      <section className="case-section">
        <div className="eyebrow">ВАША КОЛЛЕКЦИЯ НАЧИНАЕТСЯ ЗДЕСЬ</div>
        <h1>Открывай.<br />Находи. Собирай.</h1>
        <p className="subtitle">
          Каждые часы имеют свою историю.
        </p>

        <div className="case">
          <div className="case-glow" />
          <div className="case-icon">V</div>
          <div className="case-label">VAULT CASE</div>
          <div className="case-description">COLLECTOR EDITION</div>
        </div>

        <div className="case-info">
          <div>
            <strong>Стандартный кейс</strong>
            <small>Случайные часы из коллекции</small>
          </div>
          <span>⚡ 1</span>
        </div>

        <button
          className="open-button"
          onClick={openCase}
          disabled={energy < 1 || opening || authStatus !== 'success'}
        >
          {authStatus === 'loading'
            ? 'ЗАГРУЗКА...'
            : opening
              ? 'ОТКРЫВАЕМ...'
              : 'ОТКРЫТЬ КЕЙС'}
        </button>

        <div className="energy-note">
          <Clock3 size={14} />
          +1 энергия каждые 2 минуты
        </div>
      </section>

      <section className="preview">
        <div className="section-heading">
          <div>
            <small>ПОСМОТРИ, ЧТО МОЖНО НАЙТИ</small>
            <h2>Возможные находки</h2>
          </div>
          <ChevronDown size={18} />
        </div>

        <div className="watch-list">
          {watches.map(watch => (
            <div className="watch-row" key={watch.name}>
              <div className="watch-placeholder">⌚</div>
              <div className="watch-details">
                <strong>{watch.name}</strong>
                <small>{watch.brand} · {watch.rarity}</small>
              </div>
              <strong className="watch-price">
                ${watch.price.toLocaleString('en-US')}
              </strong>
            </div>
          ))}
        </div>
      </section>

      <nav className="bottom-nav">
        <div className="nav-item active">
          <Package size={20} />
          <span>Кейсы</span>
        </div>
        <div className="nav-item">
          <Clock3 size={20} />
          <span>Коллекция</span>
        </div>
        <div className="nav-item">
          <User size={20} />
          <span>Профиль</span>
        </div>
      </nav>
    </main>
  );
}
