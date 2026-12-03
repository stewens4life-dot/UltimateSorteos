import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  LayoutGrid, ImageIcon, Volume2, VolumeX, Plus, Sparkles
} from 'lucide-react';

import { Toast, ConfirmModal, Confetti, AmbientOrbs } from './components/ui.jsx';
import { RaffleCard, NewRaffleCard, getTheme, THEMES_MAP } from './components/RaffleCard.jsx';
import EditorView from './components/EditorView.jsx';
import LiveView from './components/LiveView.jsx';

/* ─── Constants ─────────────────────────────────────── */
const DEFAULT_CONFIG = {
  numWinners: 1,
  numSubstitutes: 0,
  timerDuration: 5,
  nextTimerDuration: 3,
  revealMode: 'individual',
  removeWinners: false,
  colorTheme: 'blue',
  customColor: '#007AFF',
  whiteLogo: false,
};

const genId = () => Math.random().toString(36).slice(2, 11);

const blankRaffle = (n = 1) => ({
  id: genId(),
  title: n === 1 ? 'Sorteo General' : `Sorteo #${n}`,
  participants: [],
  config: { ...DEFAULT_CONFIG },
  updatedAt: Date.now(),
  status: 'draft',
  results: [],
  substitutes: [],
  logo: null,
});

/* ─── Load / Save ────────────────────────────────────── */
function loadRaffles() {
  try {
    const s = localStorage.getItem('us-raffles');
    return s ? JSON.parse(s) : [blankRaffle()];
  } catch { return [blankRaffle()]; }
}

/* ─── Draw helpers ───────────────────────────────────── */
function pickUniqueFromPool(pool, count) {
  let remaining = [...pool];
  const picked = [];
  for (let i = 0; i < count && remaining.length > 0; i++) {
    const idx = Math.floor(Math.random() * remaining.length);
    const chosen = remaining[idx];
    picked.push(chosen);
    // Exonerate every entry for this winner so they cannot win again
    remaining = remaining.filter(p => p !== chosen);
  }
  return { picked, remaining };
}

/* ─── Audio helpers ──────────────────────────────────── */
function makeAudio(url, vol = 0.5) {
  try {
    const a = new Audio(url);
    a.volume = vol;
    a.load();
    return a;
  } catch { return null; }
}

/* ─── App ────────────────────────────────────────────── */
export default function App() {
  const [view, setView] = useState('dashboard');
  const [raffles, setRaffles] = useState(loadRaffles);
  const [currentRaffleId, setCurrentRaffleId] = useState(null);

  // Editor state
  const [title, setTitle] = useState('');
  const [participants, setParticipants] = useState([]);
  const [config, setConfig] = useState({ ...DEFAULT_CONFIG });
  const [currentLogo, setCurrentLogo] = useState(null);

  // Live state
  const [liveStep, setLiveStep] = useState('ready');
  const [countdown, setCountdown] = useState(5);
  const [randomName, setRandomName] = useState('');
  const [winners, setWinners] = useState([]);
  const [substitutes, setSubstitutes] = useState([]);
  const [currentWinnerIndex, setCurrentWinnerIndex] = useState(0);
  const [showFinalSummary, setShowFinalSummary] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const roundDrawnRef = useRef(false);

  // Global
  const [bgSource, setBgSource] = useState(null);
  const [bgType, setBgType] = useState(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [toast, setToast] = useState({ msg: null, type: 'success' });
  const [deleteModal, setDeleteModal] = useState({ open: false, id: null });
  const [resetModal, setResetModal] = useState({ open: false, id: null });

  // Audio
  const sfx = useRef({});
  useEffect(() => {
    // Verified 2026 SoundJay MP3 paths (all audio/mpeg)
    sfx.current.applause = makeAudio('https://www.soundjay.com/human_c2026/sounds/applause-01.mp3', 0.5);
    sfx.current.tick     = makeAudio('https://www.soundjay.com/buttons_c2026/sounds/beep-07a.mp3', 0.3);
    sfx.current.click    = makeAudio('https://www.soundjay.com/buttons_c2026/sounds/button-1.mp3', 0.4);

    const saved = localStorage.getItem('us-bg');
    const savedType = localStorage.getItem('us-bg-type');
    if (saved) { setBgSource(saved); setBgType(savedType || 'image'); }
  }, []);

  const playSound = useCallback(async (key) => {
    if (!soundEnabled) return;
    const a = sfx.current[key];
    if (!a) return;
    try { a.currentTime = 0; await a.play(); } catch {}
  }, [soundEnabled]);

  const stopSound = useCallback((key) => {
    const a = sfx.current[key];
    if (a) { a.pause(); a.currentTime = 0; }
  }, []);

  const showToast = useCallback((msg, type = 'success') => setToast({ msg, type }), []);

  /* ─── Persistence ─────────────────────────────────── */
  useEffect(() => {
    localStorage.setItem('us-raffles', JSON.stringify(raffles));
  }, [raffles]);

  /* ─── Auto-save editor ─────────────────────────────── */
  useEffect(() => {
    if (view !== 'editor' || !currentRaffleId) return;
    const t = setTimeout(() => {
      setRaffles(prev => prev.map(r =>
        r.id === currentRaffleId
          ? { ...r, title, participants, config, logo: currentLogo, updatedAt: Date.now() }
          : r
      ));
    }, 400);
    return () => clearTimeout(t);
  }, [title, participants, config, currentLogo, view, currentRaffleId]);

  /* ─── Cleanup live sounds on leave or mute ─────────── */
  useEffect(() => {
    if (view !== 'live') {
      setShowConfetti(false);
      ['applause','tick','click'].forEach(stopSound);
    }
  }, [view, stopSound]);

  useEffect(() => {
    if (!soundEnabled) {
      ['applause','tick','click'].forEach(stopSound);
    }
  }, [soundEnabled, stopSound]);

  /* ─── Load into editor ─────────────────────────────── */
  const loadEditor = useCallback((raffle) => {
    setCurrentRaffleId(raffle.id);
    setTitle(raffle.title);
    setParticipants(raffle.participants || []);
    setConfig({ ...DEFAULT_CONFIG, ...raffle.config });
    setCurrentLogo(raffle.logo || null);
    setWinners(raffle.results || []);
    setSubstitutes(raffle.substitutes || []);
  }, []);

  /* ─── CRUD ─────────────────────────────────────────── */
  const createRaffle = useCallback(() => {
    const r = blankRaffle(raffles.length + 1);
    setRaffles(prev => [...prev, r]);
    loadEditor(r);
    setView('editor');
    showToast('Nuevo sorteo creado');
  }, [raffles.length, loadEditor, showToast]);

  const confirmDelete = useCallback(() => {
    const id = deleteModal.id;
    setRaffles(prev => {
      const next = prev.filter(r => r.id !== id);
      if (next.length === 0) {
        const def = blankRaffle();
        if (id === currentRaffleId) setTimeout(() => { loadEditor(def); setView('dashboard'); }, 0);
        return [def];
      }
      return next;
    });
    if (currentRaffleId === id && view === 'editor') { setView('dashboard'); setCurrentRaffleId(null); }
    setDeleteModal({ open: false, id: null });
    showToast('Sorteo eliminado', 'error');
  }, [deleteModal.id, currentRaffleId, view, loadEditor, showToast]);

  const confirmReset = useCallback(() => {
    setRaffles(prev => prev.map(r =>
      r.id === resetModal.id ? { ...r, status: 'draft', results: [], substitutes: [] } : r
    ));
    setResetModal({ open: false, id: null });
    showToast('Sorteo reiniciado');
  }, [resetModal.id, showToast]);

  const duplicateRaffle = useCallback((raffle, e) => {
    e.stopPropagation();
    const copy = { ...raffle, id: genId(), title: `${raffle.title} (Copia)`, updatedAt: Date.now(), status: 'draft', results: [], substitutes: [] };
    setRaffles(prev => [...prev, copy]);
    showToast('Sorteo duplicado');
  }, [showToast]);

  /* ─── Launch Live ──────────────────────────────────── */
  const launchLive = useCallback((raffle) => {
    loadEditor(raffle);
    setView('live');
    roundDrawnRef.current = false;
    if (raffle.status === 'completed') {
      setLiveStep('results');
      setCurrentWinnerIndex(0);
      setShowFinalSummary((raffle.results?.length || 0) > 1);
      setShowConfetti(true);
      setTimeout(() => playSound('applause'), 500);
    } else {
      setLiveStep('ready');
      setWinners([]);
      setSubstitutes([]);
      setCurrentWinnerIndex(0);
      setShowFinalSummary(false);
      setShowConfetti(false);
    }
  }, [loadEditor, playSound]);

  const goLiveFromEditor = useCallback(() => {
    if (!currentRaffleId) return;
    const current = raffles.find(r => r.id === currentRaffleId);
    if (!current) return;
    const updated = current.status === 'completed'
      ? current
      : { ...current, title, participants, config, logo: currentLogo, updatedAt: Date.now() };
    if (current.status !== 'completed') {
      setRaffles(prev => prev.map(r => r.id === currentRaffleId ? updated : r));
    }
    launchLive(updated);
  }, [currentRaffleId, raffles, title, participants, config, currentLogo, launchLive]);

  /* ─── Draw logic ───────────────────────────────────── */
  const startDraw = useCallback(() => {
    if (!participants.length) {
      showToast('Agrega participantes antes de iniciar', 'error');
      return;
    }
    const targetWinners = config.numWinners || 1;
    const targetSubs = config.numSubstitutes || 0;
    const totalNeeded = targetWinners + targetSubs;
    const uniqueCount = new Set(participants).size;
    if (uniqueCount < totalNeeded) {
      showToast(`Necesitas al menos ${totalNeeded} participantes únicos (tienes ${uniqueCount})`, 'error');
      return;
    }
    playSound('click');
    roundDrawnRef.current = false;
    setWinners([]);
    setSubstitutes([]);
    setCurrentWinnerIndex(0);
    setShowFinalSummary(false);
    setShowConfetti(false);
    setCountdown(Math.max(1, config.timerDuration || 5));
    setLiveStep('countdown');
    playSound('tick');
  }, [participants, config, playSound, showToast]);

  const drawNextWinner = useCallback(() => {
    if (liveStep !== 'results' || config.revealMode !== 'individual') return;
    const targetWinners = config.numWinners || 1;
    if (winners.length >= targetWinners) return;

    const winnerSet = new Set(winners);
    const eligible = participants.filter(p => !winnerSet.has(p));
    if (eligible.length === 0) {
      showToast('No quedan participantes disponibles sin ganar', 'error');
      return;
    }

    stopSound('applause');
    playSound('click');
    roundDrawnRef.current = false;
    setShowConfetti(false);
    setShowFinalSummary(false);
    setCountdown(Math.max(1, config.nextTimerDuration ?? 3));
    setLiveStep('countdown');
    playSound('tick');
  }, [liveStep, config.revealMode, config.numWinners, config.nextTimerDuration, winners, participants, stopSound, playSound, showToast]);

  const triggerCelebration = useCallback(() => {
    setShowConfetti(true);
    setTimeout(() => playSound('applause'), 100);
  }, [playSound]);

  const resetLive = useCallback(() => {
    playSound('click');
    stopSound('applause');
    stopSound('tick');
    roundDrawnRef.current = false;
    setLiveStep('ready');
    setWinners([]);
    setSubstitutes([]);
    setCurrentWinnerIndex(0);
    setShowFinalSummary(false);
    setShowConfetti(false);
  }, [playSound, stopSound]);

  /* ─── Countdown effect (with scramble deceleration) ─── */
  useEffect(() => {
    if (view !== 'live' || liveStep !== 'countdown') return;

    const winnerSet = new Set(winners);
    const eligible = participants.filter(p => !winnerSet.has(p));
    const scramblePool = eligible.length > 0 ? eligible : participants;

    if (countdown > 0) {
      let rollTimeout;
      let delay = 30;
      const totalSecs = winners.length === 0
        ? Math.max(1, config.timerDuration || 5)
        : Math.max(1, config.nextTimerDuration ?? 3);

      const roll = () => {
        if (scramblePool.length > 0) {
          setRandomName(scramblePool[Math.floor(Math.random() * scramblePool.length)]);
        }
        const progress = 1 - countdown / totalSecs;
        delay = Math.min(220, delay + 4 + Math.round(progress * 16));
        rollTimeout = setTimeout(roll, delay);
      };
      roll();

      const tick = setTimeout(() => {
        setCountdown(c => c - 1);
        if (countdown > 1) playSound('tick');
      }, 1000);

      return () => { clearTimeout(tick); clearTimeout(rollTimeout); };
    }

    if (roundDrawnRef.current) return;
    roundDrawnRef.current = true;

    const targetWinners = config.numWinners || 1;
    const targetSubs = config.numSubstitutes || 0;

    if (config.revealMode === 'all') {
      const { picked: finalWinners, remaining: afterWinners } = pickUniqueFromPool(eligible, targetWinners);
      const { picked: finalSubs } = pickUniqueFromPool(afterWinners, targetSubs);
      setWinners(finalWinners);
      setSubstitutes(finalSubs);
      setCurrentWinnerIndex(0);
      setShowFinalSummary(true);
      setLiveStep('results');
      triggerCelebration();

      if (currentRaffleId) {
        setRaffles(prev => prev.map(r =>
          r.id === currentRaffleId
            ? { ...r, status: 'completed', results: finalWinners, substitutes: finalSubs, completedAt: Date.now() }
            : r
        ));
      }
      if (config.removeWinners) {
        const allWinnerSet = new Set(finalWinners);
        setParticipants(prev => prev.filter(p => !allWinnerSet.has(p)));
      }
      return;
    }

    // Progressive mode: draw 1 winner from eligible pool (previous winners are exonerated)
    const { picked, remaining: afterWinner } = pickUniqueFromPool(eligible, 1);
    const nextWinners = [...winners, ...picked];
    const isFinalRound = nextWinners.length >= targetWinners;

    let finalSubs = [];
    if (isFinalRound && targetSubs > 0) {
      finalSubs = pickUniqueFromPool(afterWinner, targetSubs).picked;
    }

    setWinners(nextWinners);
    setCurrentWinnerIndex(Math.max(0, nextWinners.length - 1));
    setShowFinalSummary(false);
    setLiveStep('results');
    triggerCelebration();

    if (isFinalRound) {
      setSubstitutes(finalSubs);
      if (currentRaffleId) {
        setRaffles(prev => prev.map(r =>
          r.id === currentRaffleId
            ? { ...r, status: 'completed', results: nextWinners, substitutes: finalSubs, completedAt: Date.now() }
            : r
        ));
      }
      if (config.removeWinners) {
        const allWinnerSet = new Set(nextWinners);
        setParticipants(prev => prev.filter(p => !allWinnerSet.has(p)));
      }
    }
  }, [
    view, liveStep, countdown, participants, winners,
    currentRaffleId, config, playSound, triggerCelebration,
  ]);

  /* ─── Background upload ────────────────────────────── */
  const handleBgUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      try {
        localStorage.setItem('us-bg', ev.target.result);
        localStorage.setItem('us-bg-type', file.type.startsWith('video/') ? 'video' : 'image');
      } catch {}
      setBgSource(ev.target.result);
      setBgType(file.type.startsWith('video/') ? 'video' : 'image');
      showToast('Fondo actualizado');
    };
    reader.readAsDataURL(file);
  };

  const currentRaffle = raffles.find(r => r.id === currentRaffleId);
  const theme = getTheme(config);

  /* ─── Render ─────────────────────────────────────────── */
  return (
    <div className="h-screen flex flex-col bg-[#060608] text-white select-none overflow-hidden relative">

      {/* Ambient background */}
      <AmbientOrbs theme={theme} />

      {/* Custom background */}
      {bgSource && (
        <div className="absolute inset-0 z-0 pointer-events-none">
          {bgType === 'video'
            ? <video src={bgSource} autoPlay loop muted playsInline className="w-full h-full object-cover opacity-30" />
            : <div className="w-full h-full bg-cover bg-center opacity-20" style={{ backgroundImage: `url(${bgSource})` }} />}
          <div className="absolute inset-0 bg-[#060608]/70" />
        </div>
      )}

      {/* Dot grid texture */}
      <div className="absolute inset-0 dot-grid opacity-40 pointer-events-none z-0" />

      {/* ── DASHBOARD ── */}
      {view === 'dashboard' && (
        <div className="relative z-10 flex flex-col h-full anim-fadeIn">
          {/* Header */}
          {/* Dashboard Stats Header */}
          <header className="flex-none px-6 py-6 border-b border-white/[0.06] relative overflow-hidden">
            <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4 pointer-events-none" />
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/20"
                  style={{ background: 'linear-gradient(135deg, #007AFF, #0055CC)' }}>
                  <Sparkles size={20} className="text-white" />
                </div>
                <div>
                  <h1 className="text-2xl font-black text-white tracking-tight leading-none mb-1">UltimateSorteos</h1>
                  <p className="text-xs text-white/40">Gestor profesional de eventos</p>
                </div>
              </div>

              <div className="flex items-center gap-6">
                <div className="flex items-center gap-6 pr-6 border-r border-white/10 hidden sm:flex">
                  <div className="flex flex-col items-center">
                    <span className="text-xl font-black text-white">{raffles.length}</span>
                    <span className="text-[10px] text-white/40 uppercase tracking-widest font-semibold mt-0.5">Sorteos</span>
                  </div>
                  <div className="flex flex-col items-center">
                    <span className="text-xl font-black text-white">{raffles.reduce((acc, r) => acc + (r.participants?.length || 0), 0)}</span>
                    <span className="text-[10px] text-white/40 uppercase tracking-widest font-semibold mt-0.5">Participantes</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <label className="glass-button px-3 py-2 rounded-xl cursor-pointer flex items-center gap-1.5 text-xs text-white/50 hover:text-white">
                    <ImageIcon size={14} />
                    <span className="hidden sm:inline">Fondo</span>
                    <input type="file" accept="image/*,video/*" onChange={handleBgUpload} className="hidden" />
                  </label>
                  <button onClick={() => setSoundEnabled(s => !s)}
                    className={`p-2 rounded-xl glass-button ${soundEnabled ? 'text-white/70' : 'text-white/25'}`}>
                    {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
                  </button>
                </div>
              </div>
            </div>
          </header>

          {/* Grid */}
          <div className="flex-1 overflow-y-auto p-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              <NewRaffleCard onClick={createRaffle} />
              {[...raffles].sort((a,b) => (b.updatedAt || 0) - (a.updatedAt || 0)).map(raffle => (
                <RaffleCard
                  key={raffle.id}
                  raffle={raffle}
                  onLaunch={() => launchLive(raffle)}
                  onEdit={() => { loadEditor(raffle); setView('editor'); }}
                  onDuplicate={(e) => duplicateRaffle(raffle, e)}
                  onDelete={(e) => { e.stopPropagation(); setDeleteModal({ open: true, id: raffle.id }); }}
                  onReset={(e) => { e.stopPropagation(); setResetModal({ open: true, id: raffle.id }); }}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── EDITOR ── */}
      {view === 'editor' && (
        <div className="relative z-10 flex flex-col h-full anim-slideRight">
          <EditorView
            raffle={currentRaffle}
            title={title} setTitle={setTitle}
            participants={participants} setParticipants={setParticipants}
            config={config} setConfig={setConfig}
            currentLogo={currentLogo} setCurrentLogo={setCurrentLogo}
            soundEnabled={soundEnabled} setSoundEnabled={setSoundEnabled}
            onBack={() => setView('dashboard')}
            onGoLive={goLiveFromEditor}
            showToast={showToast}
          />
        </div>
      )}

      {/* ── LIVE ── */}
      {view === 'live' && (
        <div className="relative z-10 flex flex-col h-full anim-fadeIn">
          <LiveView
            raffle={currentRaffle}
            title={title}
            participants={participants}
            config={config}
            currentLogo={currentLogo}
            liveStep={liveStep}
            countdown={countdown}
            randomName={randomName}
            winners={winners}
            substitutes={substitutes}
            currentWinnerIndex={currentWinnerIndex}
            setCurrentWinnerIndex={setCurrentWinnerIndex}
            showFinalSummary={showFinalSummary}
            setShowFinalSummary={setShowFinalSummary}
            onStartDraw={startDraw}
            onDrawNext={drawNextWinner}
            onReset={resetLive}
            onGoEditor={() => setView('editor')}
            onGoHome={() => setView('dashboard')}
            soundEnabled={soundEnabled}
            setSoundEnabled={setSoundEnabled}
            playSound={playSound}
            clickAudio="click"
            triggerCelebration={triggerCelebration}
          />
        </div>
      )}

      {/* Notifications & Modals */}
      <Confetti active={showConfetti} accentColor={theme.isCustom ? theme.color : THEMES_MAP[theme.id]?.accent || '#007AFF'} />
      <Toast message={toast.msg} type={toast.type} onClose={() => setToast({ msg: null, type: 'success' })} />

      <ConfirmModal
        isOpen={deleteModal.open}
        title="Eliminar Sorteo"
        message="¿Estás seguro de que deseas eliminar este sorteo de forma permanente? Esta acción no se puede deshacer."
        confirmText="Eliminar"
        onConfirm={confirmDelete}
        onClose={() => setDeleteModal({ open: false, id: null })}
      />

      <ConfirmModal
        isOpen={resetModal.open}
        title="Reiniciar Sorteo"
        message="Esto borrará los resultados actuales pero mantendrá los participantes y la configuración. ¿Continuar?"
        confirmText="Reiniciar"
        danger={false}
        onConfirm={confirmReset}
        onClose={() => setResetModal({ open: false, id: null })}
      />
    </div>
  );
}
