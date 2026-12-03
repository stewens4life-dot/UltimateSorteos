import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  Settings, Home, Volume2, VolumeX, RefreshCw, Trophy, Play,
  ChevronLeft, ChevronRight, Eye, EyeOff, Shield, Download, Maximize, Minimize,
  LayoutGrid, CheckCircle2, Clock
} from 'lucide-react';
import { GradientBtn, getTheme, THEMES_MAP } from './RaffleCard.jsx';

/* ─── Helpers ────────────────────────────────────────── */
function winnerFontSize(text) {
  if (!text) return 'text-5xl md:text-7xl';
  if (text.length < 12) return 'text-5xl md:text-7xl';
  if (text.length < 22) return 'text-4xl md:text-5xl';
  if (text.length < 36) return 'text-3xl md:text-4xl';
  return 'text-2xl md:text-3xl';
}

/* ─── Ready Step ─────────────────────────────────────── */
function ReadyStep({ title, logo, participants, uniqueCount, config, accent, isDone, onStart }) {
  const numWinners = config.numWinners || 1;
  const numSubs = config.numSubstitutes || 0;
  const initialSecs = config.timerDuration || 5;
  const nextSecs = config.nextTimerDuration ?? 3;

  return (
    <div className="flex flex-col items-center justify-center gap-7 text-center px-6 anim-fadeInUp max-w-2xl">
      {/* Logo or icon */}
      <div className="relative">
        <div className="absolute inset-0 rounded-full"
          style={{ background: `${accent}20`, filter: 'blur(60px)', transform: 'scale(1.5)' }} />
        {logo ? (
          <img src={logo} alt="Logo" className="h-24 md:h-32 w-auto object-contain relative z-10 drop-shadow-2xl"
            style={{ filter: config.whiteLogo ? 'brightness(0) invert(1)' : 'none' }} />
        ) : (
          <Trophy size={72} className="relative z-10 drop-shadow-2xl anim-breathe"
            style={{ color: accent }} />
        )}
      </div>

      {/* Title */}
      <h1 className="text-4xl md:text-6xl font-black text-white tracking-tight leading-none text-gradient">
        {title}
      </h1>

      {/* Stats */}
      <div className="flex items-center gap-0 glass rounded-2xl overflow-hidden">
        <div className="px-8 py-4 border-r border-white/10">
          <div className="text-3xl font-black text-white">{participants.length}</div>
          <div className="text-[11px] text-white/40 uppercase tracking-wider mt-0.5">
            {uniqueCount < participants.length ? `Participantes (${uniqueCount} únicos)` : 'Participantes'}
          </div>
        </div>
        <div className="px-8 py-4">
          <div className="text-3xl font-black text-white">{numWinners}</div>
          <div className="text-[11px] text-white/40 uppercase tracking-wider mt-0.5">
            {numWinners === 1 ? 'Ganador' : 'Ganadores'}
          </div>
        </div>
        {numSubs > 0 && (
          <div className="px-8 py-4 border-l border-white/10">
            <div className="text-3xl font-black text-white">{numSubs}</div>
            <div className="text-[11px] text-white/40 uppercase tracking-wider mt-0.5">
              {numSubs === 1 ? 'Suplente' : 'Suplentes'}
            </div>
          </div>
        )}
      </div>

      {/* Mode & Timing Summary */}
      {!isDone && (
        <div className="glass-sm rounded-full px-5 py-2 flex items-center gap-2 text-xs text-white/55">
          <Clock size={13} style={{ color: accent }} />
          {config.revealMode === 'individual' && numWinners > 1 ? (
            <span>
              Uno por uno · {initialSecs}s inicial · {nextSecs}s entre cada uno · Sin repetición
            </span>
          ) : (
            <span>
              {config.revealMode === 'all' ? 'Todos a la vez' : 'Ganador único'} · Cuenta regresiva {initialSecs}s
            </span>
          )}
        </div>
      )}

      {/* CTA */}
      {isDone ? (
        <div className="px-8 py-3.5 rounded-full glass border border-green-500/30 text-green-400 text-sm font-semibold">
          Resultados registrados
        </div>
      ) : (
        <button onClick={onStart}
          className="group relative px-14 py-5 rounded-full font-black text-xl text-white transition-all duration-300
            hover:scale-105 active:scale-95"
          style={{
            background: `linear-gradient(135deg, ${accent}, ${accent}bb)`,
            boxShadow: `0 0 60px ${accent}50, 0 20px 60px rgba(0,0,0,0.5)`,
          }}>
          <span className="flex items-center gap-3 relative z-10">
            <Play fill="currentColor" size={22} />COMENZAR
          </span>
          <div className="absolute inset-0 rounded-full opacity-0 group-hover:opacity-20 bg-white transition-opacity" />
        </button>
      )}
    </div>
  );
}

/* ─── Countdown Step ─────────────────────────────────── */
function CountdownStep({
  countdown, randomName, numWinners, currentRound,
  remainingUnique, remainingEntries, winnersCount, revealMode, accent,
}) {
  const isMultiProgressive = revealMode === 'individual' && numWinners > 1;

  return (
    <div className="flex flex-col items-center gap-8 anim-fadeIn px-4 w-full max-w-3xl">
      {isMultiProgressive && (
        <div className="glass rounded-full px-6 py-2 text-xs font-bold uppercase tracking-[0.35em]"
          style={{ color: accent }}>
          Sorteando ganador {currentRound} de {numWinners}
        </div>
      )}

      {/* Circle timer */}
      <div className="relative" style={{ width: 200, height: 200 }}>
        <div className="absolute inset-0 rounded-full glass-deep flex items-center justify-center">
          <span key={countdown} className="text-8xl font-black text-white tabular-nums anim-numberPop leading-none">
            {countdown}
          </span>
        </div>
        {/* Spinning accent ring */}
        <div className="absolute inset-0 rounded-full anim-spin-slow" style={{
          background: `conic-gradient(from 0deg, ${accent}, transparent 70%)`,
          padding: 3,
          maskImage: 'radial-gradient(circle, transparent 90px, black 91px)',
          WebkitMaskImage: 'radial-gradient(circle, transparent 90px, black 91px)',
        }} />
      </div>

      {/* Scrolling name */}
      <div className="glass-deep rounded-3xl px-12 py-8 text-center max-w-2xl w-full">
        <p className="text-xs font-semibold uppercase tracking-[0.5em] mb-4"
          style={{ color: accent }}>
          {isMultiProgressive
            ? `Seleccionando ganador #${currentRound}…`
            : (numWinners > 1 ? 'Seleccionando ganadores…' : 'Seleccionando ganador…')}
        </p>
        <div className="text-4xl md:text-6xl font-black text-white italic tracking-tight truncate anim-glitch">
          {randomName}
        </div>
      </div>

      {/* Active pool & exoneration info */}
      <div className="flex items-center flex-wrap justify-center gap-2.5 text-xs text-white/45 glass-sm px-5 py-2 rounded-full">
        <span>
          {remainingUnique === remainingEntries
            ? `${remainingUnique} participantes en juego`
            : `${remainingUnique} únicos en juego (${remainingEntries} participaciones)`}
        </span>
        {winnersCount > 0 && (
          <>
            <span className="text-white/20">•</span>
            <span className="text-emerald-400/85 font-medium">
              {winnersCount} {winnersCount === 1 ? 'exonerado' : 'exonerados'}
            </span>
          </>
        )}
      </div>
    </div>
  );
}

/* ─── Results Step ───────────────────────────────────── */
function ResultsStep({
  winners, substitutes, config, title, accent,
  onNav, currentWinnerIndex, setCurrentWinnerIndex,
  showFinalSummary, setShowFinalSummary,
  onDrawNext, remainingUnique, playSound, clickAudio,
}) {
  const [showSubs, setShowSubs] = useState(false);
  const targetWinners = config.numWinners || 1;
  const isAllDrawn = winners.length >= targetWinners;
  const nextTimer = config.nextTimerDuration ?? 3;
  const showGrid = config.revealMode === 'all' || (showFinalSummary && winners.length > 0);

  /* Individual Spotlight Mode (during progressive draw or viewing a single card) */
  if (!showGrid) {
    const safeIndex = Math.min(currentWinnerIndex, Math.max(0, winners.length - 1));
    const winner = winners[safeIndex];
    const remainingToDraw = Math.max(0, targetWinners - winners.length);

    return (
      <div className="flex flex-col items-center gap-6 w-full max-w-4xl px-4 anim-fadeInUp pb-8">
        {/* Badge */}
        <div className="glass rounded-full px-6 py-2 text-xs font-bold uppercase tracking-[0.35em]"
          style={{ color: accent }}>
          {targetWinners > 1
            ? (isAllDrawn
                ? `¡Ganadores Oficiales! (${winners.length} de ${targetWinners})`
                : `¡Ganador ${safeIndex + 1} de ${targetWinners}!`)
            : '¡Felicidades!'}
        </div>

        {/* Winner card — Liquid Glass */}
        <div
          key={`${safeIndex}-${winner}`}
          className="w-full rounded-[2rem] p-10 md:p-14 flex flex-col md:flex-row items-center gap-8 anim-winner relative overflow-hidden"
          style={{
            background: 'linear-gradient(135deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0.05) 100%)',
            backdropFilter: 'blur(40px) saturate(180%)',
            WebkitBackdropFilter: 'blur(40px) saturate(180%)',
            border: '1px solid rgba(255,255,255,0.18)',
            boxShadow: `0 0 0 1px rgba(255,255,255,0.08), 0 32px 80px rgba(0,0,0,0.6), 0 0 100px ${accent}30`,
          }}
        >
          {/* Inner top highlight */}
          <div className="absolute inset-x-0 top-0 h-px" style={{ background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent)' }} />
          {/* Accent glow blob */}
          <div className="absolute -bottom-16 -right-16 w-64 h-64 rounded-full pointer-events-none"
            style={{ background: `${accent}20`, filter: 'blur(60px)' }} />

          <div className="w-24 h-24 rounded-3xl flex items-center justify-center flex-shrink-0 shadow-2xl relative z-10"
            style={{ background: `linear-gradient(135deg, ${accent}, ${accent}99)`, boxShadow: `0 8px 32px ${accent}50` }}>
            <Trophy className="text-white" size={48} />
          </div>

          <div className="flex-1 min-w-0 text-center md:text-left relative z-10">
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5 mb-3">
              <span className="text-xs font-semibold text-white/40 uppercase tracking-[0.3em]">
                {targetWinners > 1 ? `Ganador ${safeIndex + 1} de ${targetWinners}` : 'Ganador oficial'}
              </span>
              {targetWinners > 1 && (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 rounded-full">
                  <CheckCircle2 size={11} />
                  Exonerado del siguiente sorteo
                </span>
              )}
            </div>
            <h2 key={winner} className={`anim-unblur ${winnerFontSize(winner)} font-black text-white tracking-tight leading-none break-words uppercase drop-shadow-lg`}>
              {winner}
            </h2>
          </div>
        </div>

        {/* Progressive Primary Action: Draw Next OR View All Winners */}
        {!isAllDrawn ? (
          <div className="flex flex-col items-center gap-2.5">
            <button onClick={onDrawNext}
              className="group relative px-10 py-4 rounded-full font-black text-lg text-white transition-all duration-300
                hover:scale-105 active:scale-95"
              style={{
                background: `linear-gradient(135deg, ${accent}, ${accent}bb)`,
                boxShadow: `0 0 50px ${accent}45, 0 16px 48px rgba(0,0,0,0.5)`,
              }}>
              <span className="flex items-center gap-3 relative z-10">
                <Play fill="currentColor" size={18} />
                <span>Sortear siguiente</span>
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-black/25 text-white/90">
                  {winners.length + 1} de {targetWinners} · {nextTimer}s
                </span>
              </span>
              <div className="absolute inset-0 rounded-full opacity-0 group-hover:opacity-20 bg-white transition-opacity" />
            </button>
            <p className="text-xs text-white/40">
              {remainingToDraw === 1 ? 'Queda 1 ganador por sortear' : `Quedan ${remainingToDraw} ganadores por sortear`}
              {' · '}
              {remainingUnique} participantes elegibles
              {' · '}
              Pulsa <span className="text-white/60 font-semibold">Espacio</span>
            </p>
          </div>
        ) : targetWinners > 1 && (
          <div className="flex flex-col items-center gap-2">
            <button
              onClick={() => { playSound?.(clickAudio); setShowFinalSummary(true); }}
              className="group relative px-10 py-4 rounded-full font-black text-lg text-white transition-all duration-300
                hover:scale-105 active:scale-95"
              style={{
                background: `linear-gradient(135deg, ${accent}, ${accent}bb)`,
                boxShadow: `0 0 50px ${accent}45, 0 16px 48px rgba(0,0,0,0.5)`,
              }}>
              <span className="flex items-center gap-3 relative z-10">
                <LayoutGrid size={19} />
                <span>Ver todos los ganadores ({winners.length})</span>
              </span>
              <div className="absolute inset-0 rounded-full opacity-0 group-hover:opacity-20 bg-white transition-opacity" />
            </button>
            <p className="text-xs text-white/40">
              Pulsa <span className="text-white/60 font-semibold">Espacio</span> para ver el resumen completo
            </p>
          </div>
        )}

        {/* Drawn winners history chips & arrow navigation */}
        {winners.length > 1 && (
          <div className="flex flex-col items-center gap-3 w-full">
            <div className="flex items-center gap-3 glass rounded-2xl px-4 py-2">
              <button onClick={() => onNav(-1)} disabled={safeIndex === 0}
                className="p-2 rounded-xl glass-button text-white disabled:opacity-30 disabled:cursor-not-allowed">
                <ChevronLeft size={18} />
              </button>
              <span className="text-xs font-mono text-white/70 w-14 text-center">
                {safeIndex + 1} / {winners.length}
              </span>
              <button onClick={() => onNav(1)} disabled={safeIndex === winners.length - 1}
                className="p-2 rounded-xl text-white disabled:opacity-30 disabled:cursor-not-allowed"
                style={{ background: `linear-gradient(135deg, ${accent}, ${accent}bb)` }}>
                <ChevronRight size={18} />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 max-w-3xl">
              {winners.map((w, idx) => (
                <button
                  key={`${idx}-${w}`}
                  onClick={() => { playSound?.(clickAudio); setCurrentWinnerIndex(idx); }}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all flex items-center gap-1.5 max-w-[200px] ${
                    idx === safeIndex
                      ? 'text-white shadow-md'
                      : 'glass-sm text-white/50 hover:text-white/85'
                  }`}
                  style={idx === safeIndex ? { background: `linear-gradient(135deg, ${accent}, ${accent}aa)` } : undefined}
                >
                  <span className="opacity-70 font-bold">#{idx + 1}</span>
                  <span className="truncate">{w}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Substitutes & Export toggle once all winners are drawn */}
        {isAllDrawn && (
          <div className="flex items-center flex-wrap justify-center gap-3">
            {substitutes.length > 0 && (
              <button onClick={() => setShowSubs(s => !s)}
                className="flex items-center gap-2 glass-button px-5 py-2.5 rounded-xl text-sm text-white/60 hover:text-white">
                {showSubs ? <EyeOff size={15}/> : <Eye size={15}/>}
                {showSubs ? 'Ocultar suplentes' : 'Ver suplentes'}
              </button>
            )}
            <button onClick={() => exportCSV(winners, substitutes, title || 'Sorteo')}
              className="flex items-center gap-2 glass-button px-5 py-2.5 rounded-xl text-sm text-green-400 hover:text-green-300 border border-green-500/20">
              <Download size={15}/>Exportar CSV
            </button>
          </div>
        )}

        {/* Subs list */}
        {isAllDrawn && showSubs && substitutes.length > 0 && (
          <div className="w-full anim-fadeInUp">
            <div className="flex items-center gap-3 mb-4">
              <div className="h-px bg-white/10 flex-1" />
              <span className="flex items-center gap-1.5 text-xs text-white/40 uppercase tracking-widest">
                <Shield size={12}/>Suplentes
              </span>
              <div className="h-px bg-white/10 flex-1" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {substitutes.map((s, i) => (
                <div key={i} className="glass-sm flex items-center gap-3 p-3.5 rounded-2xl">
                  <span className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center text-[11px] text-white/40 font-bold flex-shrink-0">{i+1}</span>
                  <span className="text-sm text-white/70 truncate">{s}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  /* Final Summary Grid (All winners shown together) */
  const gridCols =
    winners.length === 1
      ? 'max-w-md grid-cols-1'
      : winners.length === 2
        ? 'max-w-3xl grid-cols-1 sm:grid-cols-2'
        : 'max-w-5xl grid-cols-1 sm:grid-cols-2 lg:grid-cols-3';

  return (
    <div className="flex flex-col items-center gap-6 w-full max-w-5xl px-4 anim-fadeInUp pb-8">
      <div className="glass rounded-full px-6 py-2 text-xs font-bold uppercase tracking-[0.35em]"
        style={{ color: accent }}>
        {winners.length > 1 ? `¡Ganadores Oficiales! (${winners.length})` : '¡Felicidades!'}
      </div>

      <div className={`grid gap-4 w-full ${gridCols}`}>
        {winners.map((w, i) => (
          <div
            key={`${i}-${w}`}
            onClick={() => {
              if (config.revealMode === 'individual' && winners.length > 1) {
                playSound?.(clickAudio);
                setCurrentWinnerIndex(i);
                setShowFinalSummary(false);
              }
            }}
            className={`glass-card rounded-2xl p-5 flex items-center gap-4 anim-fadeInUp hover:-translate-y-1 transition-transform ${
              config.revealMode === 'individual' && winners.length > 1 ? 'cursor-pointer hover:border-white/25' : ''
            }`}
            style={{ animationDelay: `${i * 70}ms` }}
          >
            <div className="w-11 h-11 rounded-full flex items-center justify-center text-white font-black text-sm flex-shrink-0 shadow-lg"
              style={{ background: `linear-gradient(135deg, ${accent}, ${accent}bb)` }}>{i+1}</div>
            <div className="min-w-0 flex-1">
              <p className="text-[10px] text-white/35 uppercase tracking-widest mb-0.5">Ganador #{i + 1}</p>
              <p className="text-base font-bold text-white break-words leading-snug">{w}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Actions (Individual View toggle, Substitutes & Export) */}
      <div className="flex items-center flex-wrap justify-center gap-3 mt-2">
        {config.revealMode === 'individual' && winners.length > 1 && (
          <button
            onClick={() => { playSound?.(clickAudio); setCurrentWinnerIndex(0); setShowFinalSummary(false); }}
            className="flex items-center gap-2 glass-button px-5 py-2.5 rounded-xl text-sm text-white/75 hover:text-white">
            <Trophy size={15}/>Ver uno por uno
          </button>
        )}
        {substitutes.length > 0 && (
          <button onClick={() => setShowSubs(s => !s)}
            className="flex items-center gap-2 glass-button px-5 py-2.5 rounded-xl text-sm text-white/60 hover:text-white">
            {showSubs ? <EyeOff size={15}/> : <Eye size={15}/>}
            {showSubs ? 'Ocultar suplentes' : 'Ver suplentes'}
          </button>
        )}
        <button onClick={() => exportCSV(winners, substitutes, title || 'Sorteo')}
          className="flex items-center gap-2 glass-button px-5 py-2.5 rounded-xl text-sm text-green-400 hover:text-green-300 border border-green-500/20">
          <Download size={15}/>Exportar CSV
        </button>
      </div>

      {substitutes.length > 0 && showSubs && (
        <div className="w-full anim-fadeInUp">
          <div className="flex items-center gap-3 mb-4">
            <div className="h-px bg-white/10 flex-1" />
            <span className="flex items-center gap-1.5 text-xs text-white/40 uppercase tracking-widest"><Shield size={12}/>Suplentes</span>
            <div className="h-px bg-white/10 flex-1" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {substitutes.map((s, i) => (
              <div key={i} className="glass-sm flex items-center gap-3 p-3.5 rounded-2xl">
                <span className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center text-[11px] text-white/40 font-bold flex-shrink-0">{i+1}</span>
                <span className="text-sm text-white/70 truncate">{s}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── CSV Export ─────────────────────────────────────── */
function exportCSV(winners, substitutes, title = 'Resultados') {
  let csv = 'Posicion,Tipo,Nombre\n';
  winners.forEach((w, i) => csv += `${i + 1},Ganador,"${w}"\n`);
  substitutes.forEach((s, i) => csv += `${i + 1},Suplente,"${s}"\n`);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_resultados.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

/* ─── LiveView (main export) ─────────────────────────── */
export default function LiveView({
  raffle, title, participants, config, currentLogo,
  liveStep, countdown, randomName,
  winners, substitutes, currentWinnerIndex, setCurrentWinnerIndex,
  showFinalSummary, setShowFinalSummary,
  onStartDraw, onDrawNext, onReset, onGoEditor, onGoHome,
  soundEnabled, setSoundEnabled,
  playSound, clickAudio, triggerCelebration,
}) {
  const theme = useMemo(() => getTheme(config), [config]);
  const accent = theme.isCustom ? theme.color : THEMES_MAP[theme.id]?.accent || '#007AFF';
  const isDone = raffle?.status === 'completed';
  const [isFullscreen, setIsFullscreen] = useState(false);

  const uniqueTotal = useMemo(() => new Set(participants).size, [participants]);
  const { remainingUnique, remainingEntries } = useMemo(() => {
    const winnerSet = new Set(winners);
    const eligible = participants.filter(p => !winnerSet.has(p));
    return {
      remainingUnique: new Set(eligible).size,
      remainingEntries: eligible.length,
    };
  }, [participants, winners]);

  const targetWinners = config.numWinners || 1;
  const isAllDrawn = winners.length >= targetWinners;

  const handleNav = useCallback((dir) => {
    playSound(clickAudio);
    setCurrentWinnerIndex(i => Math.min(Math.max(0, i + dir), Math.max(0, winners.length - 1)));
  }, [playSound, clickAudio, winners.length, setCurrentWinnerIndex]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.repeat) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.key === ' ') {
        if (liveStep === 'ready' && !isDone) {
          e.preventDefault();
          onStartDraw();
        } else if (liveStep === 'results' && config.revealMode === 'individual') {
          e.preventDefault();
          if (!isAllDrawn) {
            onDrawNext();
          } else if (!showFinalSummary && winners.length > 1) {
            if (currentWinnerIndex < winners.length - 1) {
              handleNav(1);
            } else {
              playSound(clickAudio);
              setShowFinalSummary(true);
            }
          }
        }
      }

      if (liveStep === 'results' && config.revealMode === 'individual' && !showFinalSummary && winners.length > 1) {
        if (e.key === 'ArrowRight') { e.preventDefault(); handleNav(1); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); handleNav(-1); }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    liveStep, isDone, config.revealMode, isAllDrawn, showFinalSummary,
    winners.length, currentWinnerIndex, onStartDraw, onDrawNext,
    handleNav, playSound, clickAudio, setShowFinalSummary,
  ]);

  const toggleFullscreen = async () => {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen().catch(()=>{});
      setIsFullscreen(true);
    } else {
      await document.exitFullscreen().catch(()=>{});
      setIsFullscreen(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col relative">
      {/* BG glow */}
      <div className="absolute inset-0 pointer-events-none" style={{
        background: `radial-gradient(ellipse 60% 50% at 50% 0%, ${accent}15, transparent 70%)`,
      }} />

      {/* Top Controls */}
      <div className="absolute top-0 left-0 right-0 p-4 flex items-start justify-between z-20">
        <div className="flex gap-2">
          <button onClick={onGoEditor}
            className="glass-button px-4 py-2 rounded-full text-white/50 hover:text-white text-xs font-medium flex items-center gap-1.5 uppercase tracking-wider">
            <Settings size={13} />Config
          </button>
          <button onClick={onGoHome}
            className="glass-button px-4 py-2 rounded-full text-white/50 hover:text-white text-xs font-medium flex items-center gap-1.5 uppercase tracking-wider">
            <Home size={13} />Dashboard
          </button>
        </div>
        <div className="flex items-center gap-2">
          {/* Mini logo */}
          {liveStep !== 'ready' && currentLogo && (
            <div className="glass p-1.5 rounded-xl">
              <img src={currentLogo} alt="" className="h-7 w-auto object-contain"
                style={{ filter: config.whiteLogo ? 'brightness(0) invert(1)' : 'none' }} />
            </div>
          )}
          {liveStep === 'results' && (
            <button onClick={onReset}
              className={`p-2.5 rounded-full glass-button text-white/50 hover:text-white ${isDone ? 'opacity-30 cursor-not-allowed' : ''}`}
              disabled={isDone} title="Nuevo sorteo">
              <RefreshCw size={17} />
            </button>
          )}
          <button onClick={() => setSoundEnabled(s => !s)}
            className="p-2.5 rounded-full glass-button text-white/50 hover:text-white" title="Sonido">
            {soundEnabled ? <Volume2 size={17} /> : <VolumeX size={17} />}
          </button>
          <button onClick={toggleFullscreen}
            className="p-2.5 rounded-full glass-button text-white/50 hover:text-white" title="Pantalla Completa">
            {isFullscreen ? <Minimize size={17} /> : <Maximize size={17} />}
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col items-center justify-center overflow-y-auto pt-20 pb-6">
        {liveStep === 'ready' && (
          <ReadyStep
            title={title} logo={currentLogo} participants={participants} uniqueCount={uniqueTotal}
            config={config} accent={accent} isDone={isDone}
            onStart={onStartDraw}
          />
        )}
        {liveStep === 'countdown' && (
          <CountdownStep
            countdown={countdown}
            randomName={randomName}
            numWinners={targetWinners}
            currentRound={winners.length + 1}
            remainingUnique={remainingUnique}
            remainingEntries={remainingEntries}
            winnersCount={winners.length}
            revealMode={config.revealMode}
            accent={accent}
          />
        )}
        {liveStep === 'results' && (
          <ResultsStep
            winners={winners}
            substitutes={substitutes}
            config={config}
            title={title}
            accent={accent}
            currentWinnerIndex={currentWinnerIndex}
            setCurrentWinnerIndex={setCurrentWinnerIndex}
            showFinalSummary={showFinalSummary}
            setShowFinalSummary={setShowFinalSummary}
            onNav={handleNav}
            onDrawNext={onDrawNext}
            remainingUnique={remainingUnique}
            playSound={playSound}
            clickAudio={clickAudio}
          />
        )}
      </div>
    </div>
  );
}
