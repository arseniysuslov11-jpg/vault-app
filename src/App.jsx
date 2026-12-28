
import React, { useEffect, useState } from 'react';
import {
  Zap,
  User,
  Package,
  ChevronDown,
  Clock3,
  Plus,
  X,
  Sparkles
} from 'lucide-react';

const API_URL = 'https://meticulous-illumination-production-71ca8854.up.railway.app';

const rarityInfo = {
  common: { name: 'ОБЫЧНЫЕ', color: '#a5a5a5' },
  rare: { name: 'РЕДКИЕ', color: '#65a9dc' },
  epic: { name: 'ЭПИЧЕСКИЕ', color: '#9b86e8' },
  legendary: { name: 'ЛЕГЕНДАРНЫЕ', color: '#d5b66c' },
  mythic: { name: 'МИФИЧЕСКИЕ', color: '#e77b9d' }
};

const conditionInfo = {
  excellent: 'Отличное состояние',
  worn: 'Есть следы носки',
  heavily_worn: 'Сильно изношены'
};

const money = value =>
  Number(value || 0).toLocaleString('en-US', {
    maximumFractionDigits: 2
  });

export default function App() {
  const [player, setPlayer] = useState(null);
  const [energy, setEnergy] = useState(50);
  const [balance, setBalance] = useState(0);

  const [opening, setOpening] = useState(false);
  const [result, setResult] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');

  const [authStatus, setAuthStatus] = useState('loading');
  const [authError, setAuthError] = useState('');

  const tg = window.Telegram?.WebApp;

  useEffect(() => {
    let cancelled = false;

    async function authenticate() {
      if (!tg?.initData) {
        setAuthStatus('error');
        setAuthError('Открой VAULT через Telegram.');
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

        if (!response.ok || !data.ok || !data.player) {
          throw new Error(data.message || data.error || 'Ошибка авторизации');
        }

        if (cancelled) return;

        setPlayer(data.player);
        setEnergy(Number(data.player.energy ?? 0));
        setBalance(Number(data.player.balance ?? 0));
        setAuthStatus('success');
      } catch (error) {
        if (cancelled) return;

        setAuthError(error.message || 'Ошибка соединения');
        setAuthStatus('error');
      }
    }

    authenticate();

    return () => {
      cancelled = true;
    };
  }, []);

  async function openCase() {
    if (opening || authStatus !== 'success' || energy < 1) return;

    setOpening(true);
    setErrorMessage('');
    setResult(null);

    try {
      const response = await fetch(`${API_URL}/api/game/open-case`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ initData: tg.initData })
      });

      const data = await response.json();

      if (!response.ok || !data.ok) {
        if (data.error === 'INSUFFICIENT_ENERGY') {
          setEnergy(0);
        }

        throw new Error(
          data.message || data.error || 'Не удалось открыть кейс'
        );
      }

      // Сервер уже списал энергию и сохранил часы.
      setEnergy(Number(data.player.energy));
      setBalance(Number(data.player.balance ?? balance));

      setPlayer(previous => ({
        ...previous,
        ...data.player
      }));

      // Небольшая пауза для анимации открытия.
      await new Promise(resolve => setTimeout(resolve, 1100));

      setResult(data.watch);

      if (tg?.HapticFeedback) {
        tg.HapticFeedback.notificationOccurred('success');
      }
    } catch (error) {
      setErrorMessage(error.message || 'Ошибка открытия кейса');

      if (tg?.HapticFeedback) {
        tg.HapticFeedback.notificationOccurred('error');
      }
    } finally {
      setOpening(false);
    }
  }

  function closeResult() {
    setResult(null);
  }

  const rarity = result
    ? rarityInfo[result.rarity] || rarityInfo.common
    : null;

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
          Подключаем игровой профиль...
        </div>
      )}

      {authStatus === 'error' && (
        <div className="energy-note">
          {authError}
        </div>
      )}

      {authStatus === 'success' && (
        <div className="energy-note">
          Игрок: {player?.first_name || 'Коллекционер'}
          {' · '}Уровень {player?.level ?? 1}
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
          <strong>${money(balance)}</strong>
          <small>БАЛАНС</small>
        </div>
      </section>

      <section className="case-section">
        <div className="eyebrow">
          ВАША КОЛЛЕКЦИЯ НАЧИНАЕТСЯ ЗДЕСЬ
        </div>

        <h1>Открывай.<br />Находи. Собирай.</h1>

        <p className="subtitle">
          Каждые часы имеют свою историю.
        </p>

        <div className={`case ${opening ? 'case-opening' : ''}`}>
          <div className="case-glow" />
          <div className="case-icon">V</div>
          <div className="case-label">VAULT CASE</div>
          <div className="case-description">
            COLLECTOR EDITION
          </div>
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
          disabled={
            energy < 1 ||
            opening ||
            authStatus !== 'success'
          }
        >
          {authStatus === 'loading'
            ? 'ЗАГРУЗКА...'
            : authStatus !== 'success'
              ? 'НЕДОСТУПНО'
              : opening
                ? 'ОТКРЫВАЕМ...'
                : energy < 1
                  ? 'НЕТ ЭНЕРГИИ'
                  : 'ОТКРЫТЬ КЕЙС'}
        </button>

        {errorMessage && (
          <div className="energy-note" style={{ color: '#e77b7b' }}>
            {errorMessage}
          </div>
        )}

        <div className="energy-note">
          <Clock3 size={14} />
          +1 энергия каждые 2 минуты
        </div>
      </section>

      <section className="preview">
        <div className="section-heading">
          <div>
            <small>ВАШ ПРОГРЕСС</small>
            <h2>Статистика коллекционера</h2>
          </div>
          <ChevronDown size={18} />
        </div>

        <div className="watch-list">
          <div className="watch-row">
            <div className="watch-placeholder">
              <Package size={22} />
            </div>
            <div className="watch-details">
              <strong>Открыто кейсов</strong>
              <small>Всего находок</small>
            </div>
            <strong className="watch-price">
              {player?.cases_opened ?? 0}
            </strong>
          </div>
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

      {result && (
        <div
          className="result-overlay"
          onClick={closeResult}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1000,
            background: 'rgba(0,0,0,0.88)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
            backdropFilter: 'blur(12px)'
          }}
        >
          <div
            onClick={event => event.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 380,
              background: '#171717',
              border: `1px solid ${rarity.color}`,
              borderRadius: 22,
              padding: 24,
              textAlign: 'center',
              boxShadow: `0 0 45px ${rarity.color}30`,
              position: 'relative'
            }}
          >
            <button
              onClick={closeResult}
              aria-label="Закрыть"
              style={{
                position: 'absolute',
                right: 14,
                top: 14,
                background: 'transparent',
                border: 0,
                color: '#aaa',
                cursor: 'pointer'
              }}
            >
              <X size={21} />
            </button>

            <Sparkles
              size={25}
              color={rarity.color}
              style={{ margin: '5px auto 12px' }}
            />

            <div
              style={{
                color: rarity.color,
                fontSize: 12,
                letterSpacing: 3,
                fontWeight: 700
              }}
            >
              {rarity.name}
            </div>

            <div
              style={{
                margin: '24px auto',
                width: 150,
                height: 150,
                borderRadius: 18,
                background: '#222',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden'
              }}
            >
              {result.image_url ? (
                <img
                  src={result.image_url}
                  alt={result.name}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'contain'
                  }}
                />
              ) : (
                <div style={{ fontSize: 65 }}>⌚</div>
              )}
            </div>

            <div
              style={{
                color: '#999',
                fontSize: 11,
                letterSpacing: 2
              }}
            >
              {result.brand}
            </div>

            <h2 style={{ color: '#fff', margin: '8px 0 18px' }}>
              {result.name}
            </h2>

            <div style={{ color: '#aaa', fontSize: 13 }}>
              {conditionInfo[result.condition] || result.condition}
            </div>

            <div
              style={{
                color: '#fff',
                fontSize: 27,
                fontWeight: 700,
                margin: '18px 0 8px'
              }}
            >
              ${money(result.price)}
            </div>

            <div
              style={{
                color: '#777',
                fontSize: 11,
                letterSpacing: 1
              }}
            >
              СЕРИЙНЫЙ НОМЕР
            </div>

            <div
              style={{
                color: '#ccc',
                fontSize: 13,
                margin: '6px 0 22px',
                fontFamily: 'monospace'
              }}
            >
              {result.serial_number}
            </div>

            <button
              className="open-button"
              onClick={closeResult}
              style={{ width: '100%' }}
            >
              ПРОДОЛЖИТЬ
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
