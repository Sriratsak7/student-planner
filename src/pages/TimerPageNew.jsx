import { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { motion, AnimatePresence } from 'framer-motion';
import { t } from '../utils/theme';

const glassCard = {
  background: 'linear-gradient(135deg, rgba(20, 30, 50, 0.6) 0%, rgba(15, 20, 35, 0.8) 100%)',
  backdropFilter: 'blur(20px)',
  border: '1px solid rgba(59, 130, 246, 0.2)',
  boxShadow: '0 10px 40px rgba(0, 0, 0, 0.5)',
};

export default function TimerPage() {
  const {
    tasks, timerState, petState, userProgress,
    getTimerElapsed, timerStart, timerPause, timerResume, timerReset, timerFinish,
    choosePet, feedPet, playWithPet, petThePet, recordStudySession,
    setTimerMode, updatePomodoroSettings
  } = useApp();

  const [selectedTaskId, setSelectedTaskId] = useState(null);
  const [showFinishModal, setShowFinishModal] = useState(false);
  const [finishData, setFinishData] = useState(null);
  const [currentElapsed, setCurrentElapsed] = useState(0);
  const [showPetSelector, setShowPetSelector] = useState(false);
  const [petAnimation, setPetAnimation] = useState('idle');
  const [showInteractionFeedback, setShowInteractionFeedback] = useState('');

  const intervalRef = useRef(null);

  useEffect(() => {
    if (timerState.running) {
      intervalRef.current = setInterval(() => setCurrentElapsed(getTimerElapsed()), 1000);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
      setCurrentElapsed(getTimerElapsed());
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [timerState.running, getTimerElapsed]);

  useEffect(() => {
    if (!petState.type) return;
    setPetAnimation(timerState.running ? 'focus' : 'idle');
  }, [timerState.running, petState.type]);

  const handleStart = () => {
    if (!selectedTaskId) { alert('กรุณาเลือกงานที่จะทำก่อน'); return; }
    if (!petState.type) { setShowPetSelector(true); return; }
    timerStart(selectedTaskId);
  };

  const handleFinish = () => {
    if (!timerState.taskId) return;
    const result = timerFinish();
    const duration = getTimerElapsed();
    const { exp } = recordStudySession(duration, result.taskId);
    const task = tasks.find(t => t.id === result.taskId);
    const accuracy = task ? Math.min((task.estimatedTime / result.hours) * 100, 150) : 100;
    setFinishData({ task: task?.title || 'ไม่ระบุ', hours: result.hours, accuracy: Math.round(accuracy), exp });
    setShowFinishModal(true);
  };

  const handlePetInteraction = (type) => {
    if (!petState.type) return;
    switch (type) {
      case 'feed': feedPet(); setShowInteractionFeedback('🍖 อร่อย!'); setPetAnimation('eating'); break;
      case 'play': playWithPet(); setShowInteractionFeedback('🎾 สนุกจัง!'); setPetAnimation('playing'); break;
      case 'pet': petThePet(); setShowInteractionFeedback('💕 รัก!'); setPetAnimation('happy'); break;
      case 'sleep': setShowInteractionFeedback('😴 หลับฝันดี'); setPetAnimation('sleeping'); break;
    }
    setTimeout(() => { setShowInteractionFeedback(''); setPetAnimation(timerState.running ? 'focus' : 'idle'); }, 2000);
  };

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const getPetEmoji = () => {
    if (!petState.type) return '🥚';
    const { type, evolutionStage: stage } = petState;
    if (type === 'cat') return stage === 1 ? '🐱' : stage === 2 ? '🐈' : '🦁';
    if (type === 'dog') return stage === 1 ? '🐶' : stage === 2 ? '🐕' : '🐺';
    return stage === 1 ? '🦖' : stage === 2 ? '🦕' : '🐉';
  };

  const getPetAnimClass = () => {
    switch (petAnimation) {
      case 'focus': return 'animate-bounce-slow';
      case 'happy': return 'animate-bounce';
      case 'eating': return 'animate-wiggle';
      case 'playing': return 'animate-spin-slow';
      case 'sleeping': return 'opacity-70';
      default: return 'animate-float';
    }
  };

  const pendingTasks = tasks.filter(t => t.status === 'pending');
  const selectedTask = tasks.find(t => t.id === (selectedTaskId || timerState.taskId));

  // Pet Selector Screen
  if (showPetSelector && !petState.type) {
    return (
      <div className="min-h-screen p-6 pb-24" style={{ backgroundColor: t.bg }}>
        <div className="max-w-2xl mx-auto">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <h1 className="text-4xl font-bold text-center mb-3 bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
              ⭐ เลือกเพื่อนร่วมเรียน
            </h1>
            <p className="text-center mb-8" style={{ color: t.textSec }}>เลือกสัตว์เลี้ยงที่จะร่วมเรียนไปด้วยกัน!</p>
            
            <div className="grid gap-4">
              {[
                { type: 'cat', name: 'แมว', emoji: '🐱', desc: 'น่ารัก ชอบนอน และให้กำลังใจ' },
                { type: 'dog', name: 'สุนัข', emoji: '🐶', desc: 'ซื่อสัตย์ กระตือรือร้น' },
                { type: 'dino', name: 'ไดโนเสาร์', emoji: '🦖', desc: 'แกร่ง เท่ และพัฒนาเป็นมังกร!' }
              ].map(pet => (
                <motion.button
                  key={pet.type}
                  onClick={() => { choosePet(pet.type); setShowPetSelector(false); }}
                  className="p-6 rounded-2xl text-left"
                  style={{ ...glassCard }}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <div className="flex items-center gap-6">
                    <div className="text-7xl">{pet.emoji}</div>
                    <div>
                      <div className="text-2xl font-bold mb-1" style={{ color: t.text }}>{pet.name}</div>
                      <div className="text-sm" style={{ color: t.textSec }}>{pet.desc}</div>
                    </div>
                  </div>
                </motion.button>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    );
  }

  // Main Timer UI
  return (
    <div className="min-h-screen p-6 pb-24" style={{ backgroundColor: t.bg }}>
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-1" style={{ color: t.text }}>Timer</h1>
          <p style={{ color: t.textSec }}>Focus. Plan. Achieve.</p>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* LEFT COLUMN - Timer & Controls */}
          <div className="lg:col-span-2 space-y-6">
            {/* Mode Selector */}
            <div className="flex gap-3">
              <button
                onClick={() => setTimerMode('pomodoro')}
                className="flex-1 py-3 px-6 rounded-2xl font-semibold flex items-center justify-center gap-2"
                style={{
                  background: timerState.mode === 'pomodoro' ? 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)' : glassCard.background,
                  border: timerState.mode === 'pomodoro' ? 'none' : glassCard.border,
                  color: timerState.mode === 'pomodoro' ? '#fff' : t.text,
                }}
              >
                <span className="text-xl">🍅</span> Pomodoro
              </button>
              <button
                onClick={() => setTimerMode('stopwatch')}
                className="flex-1 py-3 px-6 rounded-2xl font-semibold flex items-center justify-center gap-2"
                style={{
                  background: timerState.mode === 'stopwatch' ? 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)' : glassCard.background,
                  border: timerState.mode === 'stopwatch' ? 'none' : glassCard.border,
                  color: timerState.mode === 'stopwatch' ? '#fff' : t.text,
                }}
              >
                <span className="text-xl">⏱️</span> Stopwatch
              </button>
            </div>

            {/* Large Circular Timer with Pet */}
            <div className="relative p-8 rounded-3xl" style={{ ...glassCard }}>
              <div className="relative flex items-center justify-center min-h-[400px]">
                {/* Timer Circle */}
                <div className="relative">
                  {/* Glow effect */}
                  <div
                    className="absolute inset-0 blur-3xl opacity-50"
                    style={{
                      background: timerState.running ? 'radial-gradient(circle, #3b82f6 0%, transparent 70%)' : 'transparent',
                      transform: 'scale(1.5)',
                    }}
                  />
                  
                  {/* Circle border */}
                  <svg className="absolute" width="300" height="300" style={{ transform: 'rotate(-90deg)' }}>
                    <circle
                      cx="150"
                      cy="150"
                      r="140"
                      stroke="rgba(59, 130, 246, 0.2)"
                      strokeWidth="8"
                      fill="none"
                    />
                    <circle
                      cx="150"
                      cy="150"
                      r="140"
                      stroke="url(#gradient)"
                      strokeWidth="8"
                      fill="none"
                      strokeDasharray={`${2 * Math.PI * 140}`}
                      strokeDashoffset={selectedTask ? 2 * Math.PI * 140 * (1 - currentElapsed / (selectedTask.estimatedTime * 3600)) : 0}
                      style={{ transition: 'stroke-dashoffset 0.3s linear' }}
                    />
                    <defs>
                      <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#3b82f6" />
                        <stop offset="100%" stopColor="#60a5fa" />
                      </linearGradient>
                    </defs>
                  </svg>

                  {/* Timer Display */}
                  <div className="relative z-10 w-[300px] h-[300px] flex flex-col items-center justify-center">
                    {selectedTask && (
                      <div className="text-center mb-2">
                        <div className="text-2xl mb-1">{selectedTask.subject === 'IT132' ? '🍎' : selectedTask.subject === 'ENG101' ? '📖' : '📊'}</div>
                        <div className="text-xs" style={{ color: t.textSec }}>Focus Time</div>
                      </div>
                    )}
                    <motion.div
                      className="text-7xl font-bold font-mono"
                      style={{ color: timerState.running ? '#3b82f6' : t.text }}
                      animate={{ scale: timerState.running ? [1, 1.02, 1] : 1 }}
                      transition={{ repeat: timerState.running ? Infinity : 0, duration: 1 }}
                    >
                      {formatTime(currentElapsed)}
                    </motion.div>
                    <div className="text-sm mt-1" style={{ color: t.textSec }}>Focus Time</div>
                  </div>
                </div>

                {/* Pet beside timer */}
                {petState.type && (
                  <div className="absolute right-0 bottom-0">
                    <div className="relative">
                      <div className={`text-9xl ${getPetAnimClass()}`}>
                        {getPetEmoji()}
                      </div>
                      {showInteractionFeedback && (
                        <motion.div
                          className="absolute -top-10 left-1/2 transform -translate-x-1/2 text-2xl whitespace-nowrap"
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                        >
                          {showInteractionFeedback}
                        </motion.div>
                      )}
                    </div>
                  </div>
                )}

                {/* Lamp decoration (left) */}
                <div className="absolute left-0 bottom-0 text-6xl opacity-30">💡</div>
                {/* Books decoration (left) */}
                <div className="absolute left-12 bottom-8 text-4xl opacity-30">📚</div>
              </div>

              {/* Task Info */}
              {selectedTask && (
                <div className="mt-6 p-4 rounded-xl" style={{ backgroundColor: 'rgba(59, 130, 246, 0.1)', border: '1px solid rgba(59, 130, 246, 0.2)' }}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">📖</span>
                      <div>
                        <div className="font-bold" style={{ color: t.text }}>{selectedTask.title}</div>
                        <div className="text-sm" style={{ color: t.textSec }}>กำลังทำงาน Heuristic Evaluation</div>
                      </div>
                    </div>
                    <button className="text-blue-400 hover:text-blue-300">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                      </svg>
                    </button>
                  </div>
                </div>
              )}

              {/* Controls */}
              <div className="mt-6 flex gap-4">
                {!timerState.running && !timerState.taskId ? (
                  <>
                    <select
                      value={selectedTaskId || ''}
                      onChange={e => setSelectedTaskId(Number(e.target.value))}
                      className="flex-1 p-4 rounded-xl font-medium"
                      style={{ ...glassCard, color: t.text }}
                    >
                      <option value="">เลือกงาน...</option>
                      {pendingTasks.map(task => (
                        <option key={task.id} value={task.id}>{task.title}</option>
                      ))}
                    </select>
                    <button
                      onClick={handleStart}
                      className="px-8 py-4 rounded-xl font-bold text-white"
                      style={{ background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)' }}
                    >
                      ▶️ Start
                    </button>
                  </>
                ) : timerState.running ? (
                  <>
                    <button
                      onClick={timerPause}
                      className="flex-1 py-4 rounded-xl font-bold text-white flex items-center justify-center gap-2"
                      style={{ background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)' }}
                    >
                      <span className="text-xl">⏸</span> Pause
                    </button>
                    <button
                      onClick={() => { if (confirm('Stop?')) { timerReset(); setSelectedTaskId(null); } }}
                      className="px-8 py-4 rounded-xl font-bold"
                      style={{ ...glassCard, color: t.text }}
                    >
                      ⏹ Stop
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={timerResume}
                      className="flex-1 py-4 rounded-xl font-bold text-white"
                      style={{ background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)' }}
                    >
                      ▶️ Resume
                    </button>
                    <button
                      onClick={handleFinish}
                      className="flex-1 py-4 rounded-xl font-bold text-white"
                      style={{ background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)' }}
                    >
                      ✅ Finish
                    </button>
                  </>
                )}
              </div>

              {/* Session Info */}
              <div className="mt-6 flex items-center justify-between text-sm">
                <div className="flex items-center gap-2" style={{ color: t.textSec }}>
                  <span className="text-xl">🔄</span>
                  <span>{timerState.currentRound} / {timerState.pomodoroSettings.rounds}</span>
                  <span className="ml-1">Focus Session</span>
                </div>
                <div className="flex items-center gap-2" style={{ color: t.textSec }}>
                  <span className="text-xl">☕</span>
                  <span>5 min</span>
                  <span className="ml-1">Break Time</span>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN */}
          <div className="space-y-6">
            {/* Study Buddy Card */}
            <div className="p-6 rounded-3xl" style={{ ...glassCard }}>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <span className="text-xl">⭐</span>
                  <span className="font-bold" style={{ color: t.text }}>Study Buddy</span>
                </div>
                <div className="flex items-center gap-1 text-xs px-2 py-1 rounded-full" style={{ backgroundColor: 'rgba(16, 185, 129, 0.2)', color: '#10b981' }}>
                  <span className="w-2 h-2 rounded-full bg-green-500"></span>
                  Online
                </div>
              </div>

              {petState.type ? (
                <>
                  <div className="text-center mb-4">
                    <div className="text-8xl mb-3">{getPetEmoji()}</div>
                    <div className="flex items-center justify-center gap-2 mb-1">
                      <span className="text-2xl font-bold" style={{ color: t.text }}>Level {petState.level}</span>
                      <span className="text-xl">👑</span>
                      <span className="text-xs px-2 py-1 rounded-full" style={{ backgroundColor: 'rgba(139, 92, 246, 0.2)', color: '#8b5cf6' }}>
                        {petState.evolutionStage === 1 ? 'Young Pet' : petState.evolutionStage === 2 ? 'Teen' : 'Adult'}
                      </span>
                    </div>
                    <div className="text-sm" style={{ color: t.textSec }}>{petState.name}</div>
                  </div>

                  {/* XP Bar */}
                  <div className="mb-4">
                    <div className="flex justify-between text-xs mb-1" style={{ color: t.textSec }}>
                      <span>XP</span>
                      <span>{petState.exp} / {petState.expToNext} XP</span>
                    </div>
                    <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'rgba(0,0,0,0.3)' }}>
                      <div
                        className="h-full"
                        style={{ width: `${(petState.exp / petState.expToNext) * 100}%`, background: 'linear-gradient(90deg, #3b82f6 0%, #60a5fa 100%)' }}
                      />
                    </div>
                  </div>

                  {/* Achievement */}
                  <div className="mb-4">
                    <div className="flex items-center gap-2 mb-3">
                      <span className="text-lg">🏆</span>
                      <span className="font-semibold text-sm" style={{ color: t.text }}>Achievement</span>
                      <button className="ml-auto text-xs text-blue-400">ดูทั้งหมด →</button>
                    </div>
                    <div className="grid grid-cols-4 gap-2">
                      {[
                        { emoji: '🎯', label: 'Focus\nMaster', unlocked: true },
                        { emoji: '📅', label: '7 Day\nStreak', unlocked: true },
                        { emoji: '⭐', label: '1000\nXP', unlocked: true },
                        { emoji: '👑', label: 'Study\nPro', unlocked: false },
                      ].map((ach, i) => (
                        <div
                          key={i}
                          className="p-3 rounded-xl text-center"
                          style={{
                            backgroundColor: ach.unlocked ? 'rgba(59, 130, 246, 0.2)' : 'rgba(0, 0, 0, 0.3)',
                            opacity: ach.unlocked ? 1 : 0.5,
                          }}
                        >
                          <div className="text-2xl mb-1">{ach.emoji}</div>
                          <div className="text-xs leading-tight whitespace-pre-line" style={{ color: t.textSec }}>
                            {ach.label}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <div className="text-center py-8">
                  <div className="text-6xl mb-3">🥚</div>
                  <button
                    onClick={() => setShowPetSelector(true)}
                    className="px-6 py-3 rounded-xl font-bold text-white"
                    style={{ background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)' }}
                  >
                    เลือกเพื่อน
                  </button>
                </div>
              )}
            </div>

            {/* Pet Interaction */}
            <div className="p-6 rounded-3xl" style={{ ...glassCard }}>
              <div className="flex items-center gap-2 mb-4">
                <span className="text-lg">🐾</span>
                <span className="font-bold" style={{ color: t.text }}>Pet Interaction</span>
              </div>
              <div className="grid grid-cols-4 gap-3">
                {[
                  { action: 'pet', emoji: '✋', label: 'Pet\nลูบหัว' },
                  { action: 'feed', emoji: '🍖', label: 'Feed\nให้อาหาร' },
                  { action: 'play', emoji: '🎮', label: 'Play\nเล่นด้วย' },
                  { action: 'sleep', emoji: '😴', label: 'Sleep\nพักผ่อน' },
                ].map(btn => (
                  <button
                    key={btn.action}
                    onClick={() => handlePetInteraction(btn.action)}
                    className="p-4 rounded-xl flex flex-col items-center justify-center gap-1 hover:bg-blue-500/10 transition-all"
                    style={{ backgroundColor: 'rgba(59, 130, 246, 0.05)' }}
                  >
                    <span className="text-3xl">{btn.emoji}</span>
                    <span className="text-xs text-center leading-tight whitespace-pre-line" style={{ color: t.textSec }}>
                      {btn.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Study Report Today */}
            <div className="p-6 rounded-3xl" style={{ ...glassCard }}>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <span className="text-lg">📊</span>
                  <span className="font-bold" style={{ color: t.text }}>Study Report</span>
                  <span className="text-xs px-2 py-1 rounded-full" style={{ backgroundColor: 'rgba(239, 68, 68, 0.2)', color: '#ef4444' }}>
                    Today
                  </span>
                </div>
                <button className="text-xs text-blue-400">ดูเพิ่มเติม →</button>
              </div>
              <div className="grid grid-cols-3 gap-3 text-center">
                <div>
                  <div className="text-2xl mb-1">⏱️</div>
                  <div className="text-xs mb-1" style={{ color: t.textSec }}>เวลาที่เรียนรวม</div>
                  <div className="text-lg font-bold" style={{ color: t.text }}>
                    {userProgress.totalStudyTime.toFixed(0)}h {((userProgress.totalStudyTime % 1) * 60).toFixed(0)}m
                  </div>
                </div>
                <div>
                  <div className="text-2xl mb-1">🍅</div>
                  <div className="text-xs mb-1" style={{ color: t.textSec }}>รอบ Pomodoro</div>
                  <div className="text-lg font-bold" style={{ color: t.text }}>{userProgress.totalSessions} รอบ</div>
                </div>
                <div>
                  <div className="text-2xl mb-1">✅</div>
                  <div className="text-xs mb-1" style={{ color: t.textSec }}>งานที่เสร็จ</div>
                  <div className="text-lg font-bold" style={{ color: t.text }}>
                    {tasks.filter(t => t.status === 'completed').length} งาน
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Finish Modal */}
        <AnimatePresence>
          {showFinishModal && finishData && (
            <motion.div
              className="fixed inset-0 z-50 flex items-center justify-center p-4"
              style={{ backgroundColor: 'rgba(0,0,0,0.9)' }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowFinishModal(false)}
            >
              <motion.div
                className="max-w-md w-full p-8 rounded-3xl"
                style={{ ...glassCard }}
                initial={{ scale: 0.8, y: 50 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.8, y: 50 }}
                onClick={e => e.stopPropagation()}
              >
                <div className="text-center">
                  <div className="text-6xl mb-4">🎉</div>
                  <h2 className="text-3xl font-bold mb-6" style={{ color: t.text }}>เรียนเสร็จแล้ว!</h2>
                  <div className="space-y-4 mb-6">
                    <div className="p-4 rounded-xl" style={{ backgroundColor: 'rgba(59, 130, 246, 0.1)' }}>
                      <div className="text-sm mb-1" style={{ color: t.textSec }}>งาน</div>
                      <div className="font-bold text-lg" style={{ color: t.text }}>{finishData.task}</div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-4 rounded-xl" style={{ backgroundColor: 'rgba(59, 130, 246, 0.1)' }}>
                        <div className="text-sm mb-1" style={{ color: t.textSec }}>เวลา</div>
                        <div className="text-2xl font-bold" style={{ color: '#3b82f6' }}>{finishData.hours.toFixed(2)}h</div>
                      </div>
                      <div className="p-4 rounded-xl" style={{ backgroundColor: 'rgba(16, 185, 129, 0.1)' }}>
                        <div className="text-sm mb-1" style={{ color: t.textSec }}>EXP</div>
                        <div className="text-2xl font-bold" style={{ color: '#10b981' }}>+{finishData.exp}</div>
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowFinishModal(false)}
                    className="w-full py-4 rounded-xl font-bold text-white"
                    style={{ background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)' }}
                  >
                    เยี่ยมเลย! 🎊
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
