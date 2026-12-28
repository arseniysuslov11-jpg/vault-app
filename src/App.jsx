import React, { useEffect, useRef, useState } from 'react';
import {
  Zap, User, Package, Gavel, Gift, X, Lock, RefreshCw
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
  { name: 'Rolex Submariner', brand: 'ROLEX', price: 12500, rarity: 'legendary' },
  { name: 'Omega Seamaster', brand: 'OMEGA', price: 6800, rarity: 'epic' },
  { name: 'Tissot PRX', brand: 'TISSOT', price: 650, rarity: 'rare' },
  { name: 'Casio G-Shock', brand: 'CASIO', price: 120, rarity: 'common' },
  { name: 'Patek Philippe Nautilus', brand: 'PATEK PHILIPPE', price: 85000, rarity: 'mythic' },
  { name: 'Seiko Presage', brand: 'SEIKO', price: 850, rarity: 'rare' },
  { name: 'Cartier Santos', brand: 'CARTIER', price: 7200, rarity: 'epic' },
  { name: 'Audemars Piguet Royal Oak', brand: 'AP', price: 42000, rarity: 'legendary' }
];

function WatchArt({ large = false }) {
  return (
    <div className={`watch-art ${large ? 'large' : ''}`}>
      <div className="watch-strap">
        <div className="strap-line" />
      </div>
      <div className="watch-case">
        <div className="watch-face">
          <div className="watch-marker marker-12" />
          <div className="watch-marker marker-3" />
          <div className="watch-marker marker-6" />
          <div className="watch-marker marker-9" />
          <div className="watch-hand hand-hour" />
          <div className="watch-hand hand-minute" />
          <div className="watch-center" />
        </div>
      </div>
    </div>
  );
}

function WatchCard({ watch }) {
  const [rarityName, rarityColor] = rarity[watch.rarity] || rarity.common;

  return (
    <div className="watch-card">
      <div className="watch-card-art"><WatchArt /></div>
      <div className="watch-card-info">
        <span className="watch-brand">{watch.brand}</span>
        <strong>{watch.name}</strong>
        <span className="watch-price">
          ${Number(watch.price || 0).toLocaleString('en-US')}
        </span>
        <span className="rarity-label" style={{ color: rarityColor }}>
          {rarityName}
        </span>
      </div>
    </div>
  );
}

export default function App() {
  const [player, setPlayer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [opening, setOpening] = useState(false);
  const [rolling, setRolling] = useState(false);
  const [energy, setEnergy] = useState(0);
  const [balance, setBalance] = useState(0);
  const [activeTab, setActiveTab] = useState('cases');
  const [collection, setCollection] = useState([]);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [position, setPosition] = useState(0);

  const [reelItems, setReelItems] = useState(() =>
    Array.from(
      { length: 40 },
      (_, index) => previewWatches[index % previewWatches.length]
    )
  );

  const [winnerIndex, setWinnerIndex] = useState(35);

  const trackRef = useRef(null);
  const winnerRef = useRef(null);

  const telegram = window.Telegram?.WebApp;
  const tgUser = telegram?.initDataUnsafe?.user;

  useEffect(() => {
    telegram?.ready();
    telegram?.expand();

    async function authenticate() {
      try {
        if (!telegram?.initData) {
          setError('Открой VAULT через Telegram');
          return;
        }

        const response = await fetch(`${API_URL}/api/auth/telegram`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ initData: telegram.initData })
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || 'Ошибка авторизации');
        }

        const currentPlayer = data.player || data;

        setPlayer(currentPlayer);
        setEnergy(currentPlayer.energy ?? 0);
        setBalance(currentPlayer.balance ?? 0);
      } catch (err) {
        setError(err.message || 'Не удалось подключиться к серверу');
      } finally {
        setLoading(false);
      }
    }

    authenticate();
  }, []);

  useEffect(() => {
    if (!rolling || !reelItems.length) return;

    const timerId = window.setTimeout(() => {
      setRolling(false);
      setResult(reelItems[winnerIndex]);
    }, 5300);

    const frameId = requestAnimationFrame(() => {
      if (!trackRef.current || !winnerRef.current) {
        setRolling(false);
        return;
      }

      const track = trackRef.current;
      const winner = winnerRef.current;

      const target =
        winner.offsetLeft -
        track.parentElement.offsetWidth / 2 +
        winner.offsetWidth / 2;

      setPosition(-target);
    });

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(timerId);
    };
  }, [rolling, reelItems, winnerIndex]);

  const openCase = async () => {
    if (opening || rolling || energy < 1) return;

    setOpening(true);
    setError('');
    setResult(null);
    setRolling(false);
    setPosition(0);

    try {
      const response = await fetch(`${API_URL}/api/game/open-case`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          initData: telegram?.initData
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Не удалось открыть кейс');
      }

      const watch = data.watch || data.result?.watch;
      const updatedPlayer = data.player || data.result?.player;

      if (!watch) {
        throw new Error('Сервер не вернул найденные часы');
      }

      if (updatedPlayer) {
        setPlayer(updatedPlayer);
        setEnergy(updatedPlayer.energy ?? Math.max(0, energy - 1));
        setBalance(updatedPlayer.balance ?? balance);
      } else {
        setEnergy(value => Math.max(0, value - 1));
      }

      const winningPosition = 35;

      const items = Array.from({ length: 40 }, () =>
        previewWatches[
          Math.floor(Math.random() * previewWatches.length)
        ]
      );

      items[winningPosition] = watch;

      setCollection(current => [watch, ...current]);
      setWinnerIndex(winningPosition);
      setReelItems(items);
      setPosition(0);

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setOpening(false);
          setRolling(true);
        });
      });
    } catch (err) {
      setOpening(false);
      setRolling(false);
      setError(err.message || 'Ошибка открытия');
    }
  };

  const tabs = [
    { id: 'cases', label: 'Кейсы', icon: Package },
    { id: 'collection', label: 'Коллекция', icon: Gift },
    { id: 'auction', label: 'Аукцион', icon: Gavel },
    { id: 'shop', label: 'Магазин', icon: Lock },
    { id: 'profile', label: 'Профиль', icon: User }
  ];

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="vault-logo">VAULT</div>
        <div className="loader" />
        <span>Подключение к хранилищу</span>
      </div>
    );
  }

  return (
    <main className="app">
      <header className="topbar">
        <button
          className="brand"
          onClick={() => setActiveTab('cases')}
        >
          VAULT<span>.</span>
        </button>

        <div className="top-stats">
          <div className="stat">
            <Zap size={15} />
            <strong>{energy}</strong>
          </div>

          <div className="stat balance">
            <span className="coin">$</span>
            <strong>{Number(balance).toLocaleString('en-US')}</strong>
          </div>

          <button
            className="avatar"
            onClick={() => setActiveTab('profile')}
          >
            {(tgUser?.first_name || 'V').slice(0, 1).toUpperCase()}
          </button>
        </div>
      </header>

      {error && (
        <div className="error-message">
          <span>{error}</span>
          <button onClick={() => setError('')}>
            <X size={15} />
          </button>
        </div>
      )}

      {activeTab === 'cases' && (
        <section className="case-screen">
          <div className="section-heading">
            <span className="eyebrow">ВАШЕ ХРАНИЛИЩЕ</span>
            <h1>Коллекция начинается здесь</h1>
            <p>Откройте кейс и найдите следующие часы.</p>
          </div>

          <div className="case-display">
            <div className="case-glow" />
            <WatchArt large />
            <div className="case-caption">
              <span>VAULT COLLECTION</span>
              <strong>CLASSIC CASE</strong>
            </div>
          </div>

          <div className="reel-section">
            <div className="reel-heading">
              <span>ЛЕНТА НАХОДОК</span>
              <span className="reel-status">
                {rolling ? 'ПОИСК...' : 'ГОТОВО К ОТКРЫТИЮ'}
              </span>
            </div>

            <div className="reel-window">
              <div className="reel-pointer" />

              <div
                className={`reel-track ${rolling ? 'rolling' : ''}`}
                ref={trackRef}
                style={{
                  transform: `translateX(${position}px)`
                }}
              >
                {reelItems.map((watch, index) => (
                  <div
                    className="reel-item"
                    key={`${index}-${watch.name}`}
                    ref={index === winnerIndex ? winnerRef : null}
                  >
                    <WatchArt />
                    <span>{watch.brand}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="opening-controls">
            <div className="energy-info">
              <span>
                <Zap size={14} /> ЭНЕРГИЯ
              </span>
              <strong>{energy} / 50</strong>
            </div>

            <button
              className="open-button"
              onClick={openCase}
              disabled={opening || rolling || energy < 1}
            >
              {opening ? (
                <>
                  <RefreshCw size={17} className="spin" />
                  ОТКРЫВАЕМ...
                </>
              ) : rolling ? (
                'ПОИСК ЧАСОВ...'
              ) : (
                'ОТКРЫТЬ КЕЙС'
              )}
            </button>

            <p className="case-note">
              Одно открытие расходует 1 единицу энергии
            </p>
          </div>

          {result && (
            <div className="result-overlay">
              <div className="result-modal">
                <button
                  className="close-result"
                  onClick={() => setResult(null)}
                >
                  <X size={19} />
                </button>

                <span className="eyebrow">НОВАЯ НАХОДКА</span>

                <div className="result-watch">
                  <WatchArt large />
                </div>

                <h2>{result.name}</h2>
                <p className="result-brand">{result.brand}</p>

                <strong className="result-price">
                  ${Number(result.price || 0).toLocaleString('en-US')}
                </strong>

                <span
                  className="result-rarity"
                  style={{
                    color: rarity[result.rarity]?.[1] || '#999'
                  }}
                >
                  {rarity[result.rarity]?.[0] || 'ОБЫЧНЫЕ'}
                </span>

                <button
                  className="open-button"
                  onClick={() => setResult(null)}
                >
                  ПРОДОЛЖИТЬ
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {activeTab === 'collection' && (
        <section className="content-screen">
          <span className="eyebrow">ВАШИ НАХОДКИ</span>
          <h1>Коллекция</h1>
          <p className="muted">
            Найдено часов: {collection.length}
          </p>

          {collection.length === 0 ? (
            <div className="empty-state">
              <Package size={35} />
              <strong>Коллекция пока пуста</strong>
              <span>Откройте первый кейс, чтобы найти часы.</span>
            </div>
          ) : (
            <div className="collection-grid">
              {collection.map((watch, index) => (
                <WatchCard
                  watch={watch}
                  key={watch.id || `${watch.name}-${index}`}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {activeTab === 'auction' && (
        <section className="content-screen">
          <span className="eyebrow">ТОРГОВАЯ ПЛОЩАДКА</span>
          <h1>Аукцион</h1>

          <div className="empty-state">
            <Gavel size={35} />
            <strong>Аукцион скоро откроется</strong>
            <span>
              Здесь появятся предложения других коллекционеров.
            </span>
          </div>
        </section>
      )}

      {activeTab === 'shop' && (
        <section className="content-screen">
          <span className="eyebrow">VAULT STORE</span>
          <h1>Магазин</h1>

          <div className="empty-state">
            <Gift size={35} />
            <strong>Магазин готовится к открытию</strong>
            <span>
              Здесь появятся предметы и оформление профиля.
            </span>
          </div>
        </section>
      )}

      {activeTab === 'profile' && (
        <section className="content-screen profile-screen">
          <span className="eyebrow">ЛИЧНОЕ ДЕЛО</span>

          <div className="profile-avatar">
            {(tgUser?.first_name || 'V').slice(0, 1).toUpperCase()}
          </div>

          <h1>{tgUser?.first_name || 'Коллекционер'}</h1>
          <p className="muted">
            @{tgUser?.username || 'vault_user'}
          </p>

          <div className="profile-stats">
            <div>
              <strong>{player?.level ?? 1}</strong>
              <span>Уровень</span>
            </div>

            <div>
              <strong>{collection.length}</strong>
              <span>Часы</span>
            </div>

            <div>
              <strong>{Number(balance).toLocaleString('en-US')}</strong>
              <span>Баланс</span>
            </div>
          </div>

          <div className="profile-row">
            <span>Энергия</span>
            <strong>{energy} / 50</strong>
          </div>

          <div className="profile-row">
            <span>Опыт</span>
            <strong>{player?.experience ?? 0} XP</strong>
          </div>
        </section>
      )}

      <nav className="bottom-nav">
        {tabs.map(tab => {
          const Icon = tab.icon;

          return (
            <button
              key={tab.id}
              className={activeTab === tab.id ? 'active' : ''}
              onClick={() => setActiveTab(tab.id)}
            >
              <Icon size={19} strokeWidth={1.7} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </main>
  );
}
