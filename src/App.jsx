

import React, { useEffect, useRef, useState } from 'react';
import {
  Zap, User, Package, Gavel, Gift, X, Lock,
  RefreshCw, ChevronDown, ChevronUp, Check, Coins
} from 'lucide-react';
import './style.css';

const API_URL = 'https://meticulous-illumination-production-71ca8854.up.railway.app';

const rarity = {
  common: ['ОБЫЧНЫЕ', '#858e98'],
  rare: ['РЕДКИЕ', '#9baab8'],
  epic: ['ЭПИЧЕСКИЕ', '#a8b4c0'],
  legendary: ['ЛЕГЕНДАРНЫЕ', '#c5cdd5'],
  mythic: ['МИФИЧЕСКИЕ', '#eef1f4']
};

// Визуальный ассортимент рулетки. Это не результат открытия и не влияет на выпадение.
const REEL_CATALOG = [
  { brand: 'CASIO', name: 'Vintage A168', rarity: 'common' },
  { brand: 'TIMEX', name: 'Weekender', rarity: 'common' },
  { brand: 'SEIKO', name: '5 Sports', rarity: 'rare' },
  { brand: 'CITIZEN', name: 'Eco-Drive', rarity: 'rare' },
  { brand: 'TISSOT', name: 'PRX Powermatic', rarity: 'epic' },
  { brand: 'HAMILTON', name: 'Khaki Field', rarity: 'epic' },
  { brand: 'LONGINES', name: 'HydroConquest', rarity: 'legendary' },
  { brand: 'OMEGA', name: 'Seamaster', rarity: 'legendary' },
  { brand: 'ROLEX', name: 'Submariner', rarity: 'mythic' },
  { brand: 'AUDEMARS PIGUET', name: 'Royal Oak', rarity: 'mythic' }
];

const makeReelLane = laneIndex => {
  const length = 30;
  const stopIndex = 24;
  const items = Array.from({ length }, (_, index) => {
    const item = REEL_CATALOG[Math.floor(Math.random() * REEL_CATALOG.length)];
    return { ...item, reelKey: `reel-${laneIndex}-${index}` };
  });
  return { items, stopIndex, reelKey: `lane-${laneIndex}` };
};



const money = value =>
  Number(value || 0).toLocaleString('en-US');

function WatchArt({ large = false, rarityKey }) {
  const accent = rarity[rarityKey]?.[1] || '#c8b47e';
  return (
    <div className={`watch-art ${large ? 'large' : ''}`} style={{ '--watch-rarity': accent }}>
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
  const [rarityName, rarityColor] =
    rarity[watch.rarity] || rarity.common;

  return (
    <div className="watch-card">
      <div className="watch-card-art">
        <WatchArt />
      </div>
      <div className="watch-card-info">
        <span className="watch-brand">{watch.brand}</span>
        <strong>{watch.name}</strong>
        <span className="watch-price">${money(watch.price)}</span>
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
  const [batchResults, setBatchResults] = useState([]);
  const [keepIds, setKeepIds] = useState([]);

  const [batchExpanded, setBatchExpanded] = useState(true);
  const [featuredWatch, setFeaturedWatch] = useState(null);

  const [selectedCount, setSelectedCount] = useState(1);
  const [error, setError] = useState('');
  const [saleLoading, setSaleLoading] = useState(false);
  const [buyingEnergy, setBuyingEnergy] = useState(false);

  const [reelLanes, setReelLanes] = useState([]);
  const [pendingResults, setPendingResults] = useState([]);
  const reelTrackRefs = useRef([]);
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
        setError(err.message || 'Ошибка подключения');
      } finally {
        setLoading(false);
      }
    }

    authenticate();
  }, []);

  useEffect(() => {
    if (!rolling) return;

    const frame = requestAnimationFrame(() => {
      reelTrackRefs.current.forEach(track => {
        if (!track) return;
        const windowEl = track.parentElement;
        const target = track.children[24];
        if (!windowEl || !target) return;
        const windowRect = windowEl.getBoundingClientRect();
        const targetRect = target.getBoundingClientRect();
        const shift = (windowRect.left + windowRect.width / 2) -
          (targetRect.left + targetRect.width / 2);
        track.style.transform = `translate3d(${shift}px, 0, 0)`;
      });
    });

    const timer = setTimeout(() => {
      setRolling(false);
      setBatchResults(pendingResults);
      setBatchExpanded(true);
      setReelLanes([]);
      setPendingResults([]);
      reelTrackRefs.current = [];
    }, 7000);

    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, [rolling, pendingResults]);

  const openCases = async () => {
    if (opening || rolling || batchResults.length > 0) return;

    if (energy < selectedCount) {
      setError('Недостаточно энергии для такого количества открытий');
      return;
    }

    setOpening(true);
    setError('');
    setFeaturedWatch(null);
    setReelLanes([]);
    setPendingResults([]);

    try {
      const response = await fetch(`${API_URL}/api/game/open-case`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          initData: telegram?.initData,
          count: selectedCount
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || data.error || 'Ошибка открытия');
      }

      if (!Array.isArray(data.watches) || data.watches.length !== selectedCount) {
        throw new Error('Сервер вернул некорректный результат');
      }

      setEnergy(data.player?.energy ?? Math.max(0, energy - selectedCount));
      setBalance(data.player?.balance ?? balance);
      setPlayer(data.player || player);

      // Результат выбирает сервер. Сортировка и визуальная лента не меняют выпадение.
      const sortedWatches = [...data.watches].sort(
        (a, b) => Number(b.price || 0) - Number(a.price || 0)
      );
      const lanes = sortedWatches.map((_, laneIndex) => makeReelLane(laneIndex));

      setKeepIds(sortedWatches.map(watch => String(watch.id)));
      setPendingResults(sortedWatches);
      setReelLanes(lanes);
      setBatchResults([]);
      setBatchExpanded(true);
      setOpening(false);
      setRolling(true);
    } catch (err) {
      setError(err.message || 'Не удалось открыть кейсы');
      setOpening(false);
    }
  };

  const energyPrice = Math.round(Number(balance || 0) * 25) / 100;
  const canBuyEnergy = energy <= 40 && balance >= energyPrice && energyPrice > 0;

  const buyEnergy = async () => {
    if (buyingEnergy || !canBuyEnergy) return;

    setBuyingEnergy(true);
    setError('');

    try {
      const response = await fetch(`${API_URL}/api/game/buy-energy`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ initData: telegram?.initData })
      });

      const data = await response.json();

      if (!response.ok || !data.ok) {
        const messages = {
          INSUFFICIENT_BALANCE: 'Недостаточно средств',
          ENERGY_CAP: 'У вас слишком много энергии для покупки',
          PLAYER_NOT_FOUND: 'Игрок не найден'
        };
        throw new Error(messages[data.error] || data.message || 'Не удалось купить энергию');
      }

      const updatedPlayer = data.player || {};
      setPlayer(current => ({ ...current, ...updatedPlayer }));
      setEnergy(updatedPlayer.energy ?? data.energy ?? energy + 10);
      setBalance(updatedPlayer.balance ?? data.balance ?? balance - energyPrice);
    } catch (err) {
      setError(err.message || 'Не удалось купить энергию');
    } finally {
      setBuyingEnergy(false);
    }
  };

  const toggleKeep = id => {
    const key = String(id);

    setKeepIds(current =>
      current.includes(key)
        ? current.filter(item => item !== key)
        : [...current, key]
    );
  };

  const sellWatches = async ids => {
    if (!ids.length) return null;

    const response = await fetch(`${API_URL}/api/game/sell-watches`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        initData: telegram?.initData,
        watchIds: ids
      })
    });

    const data = await response.json();

    if (!response.ok || !data.ok) {
      throw new Error(data.message || 'Не удалось продать часы');
    }

    setBalance(data.balance);
    return data;
  };

  const finishBatch = async () => {
    if (saleLoading || batchResults.length === 0) return;

    setSaleLoading(true);
    setError('');

    try {
      const kept = batchResults.filter(watch =>
        keepIds.includes(String(watch.id))
      );

      const sold = batchResults.filter(watch =>
        !keepIds.includes(String(watch.id))
      );

      if (sold.length) {
        await sellWatches(sold.map(watch => String(watch.id)));
      }

      if (kept.length === 0) {
        setBatchResults([]);
        setKeepIds([]);
        setFeaturedWatch(null);
        return;
      }

      const sorted = [...kept].sort(
        (a, b) => Number(b.price) - Number(a.price)
      );

      const best = sorted[0];
      const otherKept = sorted.slice(1);

      setCollection(current => [
        ...otherKept,
        ...current
      ]);

      setFeaturedWatch(best);
      setBatchResults([]);
      setKeepIds([]);
      setBatchExpanded(false);
    } catch (err) {
      setError(err.message || 'Ошибка завершения открытия');
    } finally {
      setSaleLoading(false);
    }
  };

  const keepSingleBatchWatch = () => {
    if (batchResults.length !== 1) return;
    setCollection(current => [batchResults[0], ...current]);
    setBatchResults([]);
    setKeepIds([]);
    setBatchExpanded(true);
  };

  const sellSingleBatchWatch = async () => {
    if (batchResults.length !== 1 || saleLoading) return;
    setSaleLoading(true);
    setError('');
    try {
      await sellWatches([String(batchResults[0].id)]);
      setBatchResults([]);
      setKeepIds([]);
      setBatchExpanded(true);
    } catch (err) {
      setError(err.message || 'Не удалось продать часы');
    } finally {
      setSaleLoading(false);
    }
  };

  const addFeaturedToCollection = () => {
    if (!featuredWatch) return;

    setCollection(current => [featuredWatch, ...current]);
    setFeaturedWatch(null);
  };

  const sellFeatured = async () => {
    if (!featuredWatch || saleLoading) return;

    setSaleLoading(true);
    setError('');

    try {
      await sellWatches([String(featuredWatch.id)]);
      setFeaturedWatch(null);
    } catch (err) {
      setError(err.message || 'Не удалось продать часы');
    } finally {
      setSaleLoading(false);
    }
  };

  const tabs = [
    { id: 'cases', label: 'Кейсы', icon: Package },
    { id: 'collection', label: 'Коллекция', icon: Gift },
    { id: 'auction', label: 'Аукцион', icon: Gavel },
    { id: 'shop', label: 'Магазин', icon: Lock },
    { id: 'profile', label: 'Профиль', icon: User }
  ];

  const keptTotal = batchResults
    .filter(watch => keepIds.includes(String(watch.id)))
    .reduce((sum, watch) => sum + Number(watch.price || 0), 0);

  const batchTotal = batchResults.reduce(
    (sum, watch) => sum + Number(watch.price || 0),
    0
  );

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
        <button className="brand" onClick={() => setActiveTab('cases')}>
          VAULT<span>.</span>
        </button>

        <div className="top-stats">
          <div className="stat">
            <Zap size={15} />
            <strong>{energy}</strong>
          </div>

          <div className="stat balance">
            <span className="coin">$</span>
            <strong>{money(balance)}</strong>
          </div>

          <button className="avatar" onClick={() => setActiveTab('profile')}>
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
        <section className={`case-screen ${rolling ? 'roulette-active' : ''} ${batchResults.length > 0 ? 'batch-active' : ''}`}>
          <div className="section-heading">
            <span className="eyebrow">ВАШЕ ХРАНИЛИЩЕ</span>
            <h1>Коллекция начинается здесь</h1>
            <p>Откройте кейс и найдите следующие часы.</p>
          </div>

          {featuredWatch ? (
            <div className="featured-result">
              <span className="eyebrow">ЛУЧШАЯ НАХОДКА</span>
              <div className="featured-art">
                <WatchArt large />
              </div>
              <span className="watch-brand">{featuredWatch.brand}</span>
              <h2>{featuredWatch.name}</h2>
              <strong className="featured-price">
                ${money(featuredWatch.price)}
              </strong>
              <span
                className="rarity-label"
                style={{
                  color: rarity[featuredWatch.rarity]?.[1] || '#999'
                }}
              >
                {rarity[featuredWatch.rarity]?.[0] || 'ОБЫЧНЫЕ'}
              </span>

              <div className="featured-actions">
                <button
                  className="open-button"
                  onClick={addFeaturedToCollection}
                >
                  <Package size={16} />
                  В КОЛЛЕКЦИЮ
                </button>

                <button
                  className="sell-button"
                  onClick={sellFeatured}
                  disabled={saleLoading}
                >
                  <Coins size={16} />
                  {saleLoading ? 'ПРОДАЖА...' : `ПРОДАТЬ ЗА $${money(featuredWatch.price)}`}
                </button>
              </div>
            </div>
          ) : (
            <>
              {!rolling && (
                <div className="case-display">
                  <div className="case-glow" />
                  <WatchArt large />
                  <div className="case-caption">
                    <span>VAULT COLLECTION</span>
                    <strong>CLASSIC CASE</strong>
                  </div>
                </div>
              )}

              {rolling && (
                <div className={`roulette-panel ${reelLanes.length === 1 ? 'single-reel' : 'multi-reel'}`}>

                  <div className="roulette-heading">
                    <span className="eyebrow">ИДЁТ ОТКРЫТИЕ</span>
                    <strong>Ваши часы определяются</strong>
                  </div>

                  <div className={`roulette-grid ${reelLanes.length === 1 ? 'one-lane' : 'many-lanes'}`}>
                    {reelLanes.map((lane, laneIndex) => (
                      <div className="roulette-lane" key={`lane-${laneIndex}`}>
                        <div className="roulette-pointer" />
                        <div className="roulette-window">
                          <div
                            className={`roulette-track ${rolling ? 'rolling' : ''}`}
                            ref={element => { reelTrackRefs.current[laneIndex] = element; }}
                          >
                            {lane.items.map((watch, itemIndex) => {
                              const [rarityName, rarityColor] = rarity[watch.rarity] || rarity.common;
                              return (
                                <div
                                  className="roulette-item"
                                  key={watch.reelKey || `${laneIndex}-${itemIndex}`}
                                  style={{ '--rarity-color': rarityColor }}
                                >
                                  <div className="roulette-watch-art">
                                    <WatchArt rarityKey={watch.rarity} />
                                  </div>
                                  <div className="roulette-watch-info">
                                    <span>{watch.brand}</span>
                                    <strong>{watch.name}</strong>
                                    <b>{rarityName}</b>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                        {reelLanes.length > 1 && (
                          <span className="roulette-number">КЕЙС {laneIndex + 1}</span>
                        )}
                      </div>
                    ))}
                  </div>

                  <p className="case-note">Часы, названия и редкость видны. Стоимость находки откроется после остановки.</p>
                </div>
              )}

              <div className="opening-controls">
                <div className="energy-info">
                  <span><Zap size={14} /> ЭНЕРГИЯ</span>
                  <strong>{energy} / 50</strong>
                </div>

                <div className="energy-purchase">
                  <button
                    className="buy-energy-button"
                    onClick={buyEnergy}
                    disabled={!canBuyEnergy || buyingEnergy || opening || rolling}
                  >
                    <Zap size={15} />
                    {buyingEnergy ? 'ПОКУПКА...' : 'КУПИТЬ +10 ЭНЕРГИИ'}
                    <span>${money(energyPrice)}</span>
                  </button>
                  <p className="case-note">
                    Стоимость: 25% текущего баланса · максимум 50 энергии
                  </p>
                </div>

                <div className="quantity-selector">
                  {[1, 3, 5, 10].map(count => (
                    <button
                      key={count}
                      className={selectedCount === count ? 'selected' : ''}
                      onClick={() => setSelectedCount(count)}
                      disabled={opening || rolling || batchResults.length > 0}
                    >
                      {count}x
                    </button>
                  ))}
                </div>

                <button
                  className="open-button"
                  onClick={openCases}
                  disabled={opening || rolling || energy < selectedCount}
                >
                  {opening || rolling ? (
                    <>
                      <RefreshCw size={17} className="spin" />
                      {opening ? 'ПОДГОТАВЛИВАЕМ...' : 'РУЛЕТКА КРУТИТСЯ...'}
                    </>
                  ) : (
                    `ОТКРЫТЬ ${selectedCount} КЕЙС${selectedCount === 1 ? '' : ''}`
                  )}
                </button>

                <p className="case-note">
                  {selectedCount} {selectedCount === 1 ? 'кейс' : 'кейса'} ·
                  расход энергии: {selectedCount}
                </p>
              </div>
            </>
          )}

          {batchResults.length > 0 && (
            <div className="batch-panel">
              <div className="batch-header">
                <div>
                  <span className="eyebrow">ВАШИ НАХОДКИ</span>
                  <h2>Открыто часов: {batchResults.length}</h2>
                </div>

                <button
                  className="collapse-button"
                  onClick={() => setBatchExpanded(value => !value)}
                >
                  {batchExpanded ? <ChevronUp /> : <ChevronDown />}
                </button>
              </div>

              <div className="batch-summary">
                <span>Общая стоимость</span>
                <strong>${money(batchTotal)}</strong>
              </div>

              {batchExpanded && (
                <div className="batch-list">
                  {[...batchResults]
                    .sort((a, b) => Number(b.price || 0) - Number(a.price || 0))
                    .map((watch, index) => {
                    const id = String(watch.id);
                    const checked = keepIds.includes(id);
                    const color = rarity[watch.rarity]?.[1] || '#999';

                    return (
                      <div className="batch-watch" key={id || index}>
                        <div className="batch-watch-art">
                          <WatchArt />
                        </div>

                        <div className="batch-watch-info">
                          <span className="watch-brand">{watch.brand}</span>
                          <strong>{watch.name}</strong>
                          <span style={{ color }}>
                            {rarity[watch.rarity]?.[0] || 'ОБЫЧНЫЕ'}
                          </span>
                          <b>${money(watch.price)}</b>
                        </div>

                        {batchResults.length > 1 && (
                          <button
                            className={`keep-button ${checked ? 'kept' : ''}`}
                            onClick={() => toggleKeep(id)}
                            aria-label={checked ? 'Убрать из коллекции' : 'Оставить в коллекции'}
                          >
                            {checked ? <Check size={18} /> : <Package size={18} />}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="batch-footer">
                {batchResults.length === 1 ? (
                  <div className="batch-actions">
                    <button
                      className="open-button"
                      onClick={keepSingleBatchWatch}
                    >
                      <Package size={16} /> В КОЛЛЕКЦИЮ
                    </button>
                    <button
                      className="sell-button"
                      onClick={sellSingleBatchWatch}
                      disabled={saleLoading}
                    >
                      <Coins size={16} />
                      {saleLoading ? 'ПРОДАЖА...' : `ПРОДАТЬ ЗА $${money(batchResults[0].price)}`}
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="batch-keep-total">
                      <span>Оставляете</span>
                      <strong>${money(keptTotal)}</strong>
                    </div>
                    <button
                      className="open-button"
                      onClick={finishBatch}
                      disabled={saleLoading}
                    >
                      {saleLoading
                        ? 'ОБРАБОТКА...'
                        : `ПРОДАТЬ ОСТАЛЬНЫЕ И ОСТАВИТЬ ${keepIds.length}`}
                    </button>
                    <p className="case-note">
                      Неотмеченные часы будут проданы, деньги поступят на баланс.
                    </p>
                  </>
                )}
              </div>
            </div>
          )}
        </section>
      )}

      {activeTab === 'collection' && (
        <section className="content-screen">
          <span className="eyebrow">ВАШИ НАХОДКИ</span>
          <h1>Коллекция</h1>
          <p className="muted">Сохранено часов: {collection.length}</p>

          {collection.length === 0 ? (
            <div className="empty-state">
              <Package size={35} />
              <strong>Коллекция пока пуста</strong>
              <span>Оставьте часы после открытия кейса.</span>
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
          <p className="muted">@{tgUser?.username || 'vault_user'}</p>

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
              <strong>{money(balance)}</strong>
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
