import { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { motion, AnimatePresence } from 'framer-motion';
import { slideUp, fadeIn } from '../utils/motion';
import { t } from '../utils/theme';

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
  const [showSettings, setShowSettings] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [showReports, setShowReports] = useState(false);
  const [petAnimation, setPetAnimation] = useState('idle');
  const [showInteractionFeedback, setShowInteractionFeedback] = useState('');
  const [newAchievements, setNewAchievements] = useState([]);
  
  // Cozy Study Room additions
  const [environment, setEnvironment] = useState('cafe'); // rain, forest, cafe, night
  const [woofState, setWoofState] = useState('idle'); // idle, studying, break, completed
  const [showBreakNotification, setShowBreakNotification] = useState(false);
  
  // Phase 4: Timer Improvements
  const [showSessionHistory, setShowSessionHistory] = useState(false);
  const [workingSeconds, setWorkingSeconds] = useState(0); // Actual work time (excludes break time)

  const intervalRef = useRef(null);

  // Update elapsed time every second
  useEffect(() => {
    if (timerState.running) {
      intervalRef.current = setInterval(() => {
        setCurrentElapsed(getTimerElapsed());
        // Track actual working time (exclude break time in Pomodoro)
        if (!timerState.isBreak) {
          setWorkingSeconds(prev => prev + 1);
        }
      }, 1000);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      setCurrentElapsed(getTimerElapsed());
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [timerState.running, timerState.isBreak, getTimerElapsed]);

  // Pet animation based on timer state -> Woof state
  useEffect(() => {
    if (!petState.type) return;
    if (timerState.running) {
      setPetAnimation('focus');
      setWoofState('studying');
    } else if (timerState.isBreak) {
      setPetAnimation('idle');
      setWoofState('break');
    } else {
      setPetAnimation('idle');
      setWoofState('idle');
    }
  }, [timerState.running, timerState.isBreak, petState.type]);

  // Check for Pomodoro completion
  useEffect(() => {
    if (timerState.mode === 'pomodoro' && timerState.running) {
      const targetSeconds = timerState.isBreak
        ? (timerState.currentRound % timerState.pomodoroSettings.rounds === 0
            ? timerState.pomodoroSettings.longBreak
            : timerState.pomodoroSettings.shortBreak) * 60
        : timerState.pomodoroSettings.work * 60;

      if (currentElapsed >= targetSeconds) {
        handlePomodoroComplete();
      }
    }
  }, [currentElapsed, timerState.mode, timerState.isBreak, timerState.running]);

  const handlePomodoroComplete = () => {
    if (timerState.isBreak) {
      setShowBreakNotification(false);
      alert('พักเสร็จแล้ว! กลับมาเรียนต่อกันเถอะ 📚');
      timerStart(timerState.taskId);
      setWoofState('studying');
      // Don't reset workingSeconds - continue from where we left off
    } else {
      setShowBreakNotification(true);
      setWoofState('break');
      alert(`เรียนครบ 1 รอบแล้ว! พักสักหน่อย ☕`);
      timerPause();
      // Auto-hide break notification after 5 seconds
      setTimeout(() => setShowBreakNotification(false), 5000);
    }
  };

  const handleStart = () => {
    if (!selectedTaskId) {
      alert('กรุณาเลือกงานที่จะทำก่อน');
      return;
    }
    if (!petState.type) {
      setShowPetSelector(true);
      return;
    }
    setWorkingSeconds(0); // Reset working time counter
    timerStart(selectedTaskId);
  };

  const handleFinish = () => {
    if (!timerState.taskId) return;
    const result = timerFinish();
    const duration = workingSeconds; // Use actual working time (excludes breaks)
    
    const { exp, newAchievements: achieves } = recordStudySession(duration, result.taskId);
    
    const task = tasks.find(t => t.id === result.taskId);
    const accuracy = task
      ? Math.min((task.estimatedTime / (duration / 3600)) * 100, 150)
      : 100;

    setFinishData({
      task: task?.title || 'ไม่ระบุ',
      hours: parseFloat((duration / 3600).toFixed(2)),
      estimatedHours: task?.estimatedTime || 0,
      accuracy: Math.round(accuracy),
      exp,
      newLevel: petState.level
    });
    setNewAchievements(achieves);
    setShowFinishModal(true);
    setWorkingSeconds(0); // Reset working time
    setPetAnimation('happy');
    setWoofState('completed');
    setTimeout(() => {
      setPetAnimation('idle');
      setWoofState('idle');
    }, 3000);
  };

  const handlePetInteraction = (type) => {
    if (!petState.type) return;
    
    switch (type) {
      case 'feed':
        feedPet();
        setShowInteractionFeedback('🍖 อร่อย!');
        setPetAnimation('eating');
        break;
      case 'play':
        playWithPet();
        setShowInteractionFeedback('🎾 สนุกจัง!');
        setPetAnimation('playing');
        break;
      case 'pet':
        petThePet();
        setShowInteractionFeedback('💕 รัก!');
        setPetAnimation('happy');
        break;
    }
    
    setTimeout(() => {
      setShowInteractionFeedback('');
      setPetAnimation(timerState.running ? 'focus' : 'idle');
    }, 2000);
  };

  const getWoofEmoji = () => {
    if (!petState.type) return '🥚';
    
    // Woof states with corresponding emojis
    const emojiMap = {
      idle: { cat: '😺', dog: '🐶', dino: '🦖' },
      studying: { cat: '😸', dog: '📚🐕', dino: '📖🦕' },
      break: { cat: '😴', dog: '😌🐶', dino: '☕🦖' },
      completed: { cat: '😻', dog: '🎉🐕', dino: '🎊🦕' }
    };
    
    return emojiMap[woofState]?.[petState.type] || getPetEmoji();
  };

  // Phase 4: Calculate time progress percentage and status
  const getTimeProgress = () => {
    if (!selectedTask) return { percentage: 0, status: 'normal', color: '#3b82f6' };
    
    const actualHours = workingSeconds / 3600;
    const estimatedHours = selectedTask.estimatedTime || 1;
    const percentage = (actualHours / estimatedHours) * 100;
    
    let status = 'good'; // green
    let color = '#34d399'; // success green
    
    if (percentage >= 100) {
      status = 'over'; // red
      color = '#f87171'; // danger red
    } else if (percentage >= 90) {
      status = 'warning'; // yellow
      color = '#fbbf24'; // warning yellow
    }
    
    return { percentage: Math.min(percentage, 150), status, color };
  };

  // Phase 4: Get smart hint based on current progress
  const getSmartHint = () => {
    if (!selectedTask) return null;
    
    const { percentage, status } = getTimeProgress();
    
    if (status === 'over') {
      return {
        icon: '🔴',
        message: 'งานนี้ใช้เวลามากกว่าที่ประมาณการไว้ ไม่เป็นไร ทำต่อไปเรื่อยๆ',
        type: 'warning'
      };
    } else if (status === 'warning') {
      return {
        icon: '🟡',
        message: 'ใกล้ถึงเวลาที่ประมาณการแล้ว กำลังทำได้ดีอยู่',
        type: 'info'
      };
    } else if (percentage >= 50) {
      return {
        icon: '🟢',
        message: 'ทำได้ดีมาก! กำลังทำตามแผนอยู่',
        type: 'success'
      };
    }
    return null;
  };

  // Phase 4: Get today's session history
  const getTodaysSessions = () => {
    const today = new Date().toISOString().split('T')[0];
    return userProgress.studyHistory
      .filter(session => {
        const sessionDate = new Date(session.date).toISOString().split('T')[0];
        return sessionDate === today;
      })
      .map(session => {
        const task = tasks.find(t => t.id === session.taskId);
        return {
          ...session,
          taskTitle: task?.title || 'งานที่ถูกลบ',
          taskSubject: task?.subject || '-',
          estimatedTime: task?.estimatedTime || 0,
          difference: task?.estimatedTime ? session.duration - task.estimatedTime : 0
        };
      })
      .reverse(); // Most recent first
  };

  const getWoofMessage = () => {
    const messages = {
      idle: [
        "พร้อมเรียนแล้วเหรอ? มาเริ่มกันเลย! 📚",
        "เลือกงานแล้วกดเริ่มได้เลยนะ ✨",
        "วันนี้จะทำอะไรดีหนอ? 🤔"
      ],
      studying: [
        "สู้ ๆ นะ! เราอยู่เป็นกำลังใจให้ 💪",
        "กำลังทำได้ดีมาก เก่งมาก! ⭐",
        "โฟกัสไปเลย! ฉันอยู่ข้าง ๆ นี่แหละ 🔥"
      ],
      break: [
        "เวลาพักแล้ว! ลุกขยับตัวหน่อยนะ 🧘",
        "ดื่มน้ำสักแก้วไหม? 💧",
        "หลับตาพักสายตาสักครู่นะ 👀"
      ],
      completed: [
        "เยี่ยมมาก! ทำสำเร็จแล้ว! 🎉",
        "เก่งมาก ๆ เลย! ภูมิใจในตัวเอง 🌟",
        "ทำได้ดีมาก! พักผ่อนได้เลย 🎊"
      ]
    };
    
    const stateMessages = messages[woofState] || messages.idle;
    return stateMessages[Math.floor(Math.random() * stateMessages.length)];
  };

  const environments = [
    { id: 'rain', name: 'Rain', icon: '🌧️', desc: 'Rainy window' },
    { id: 'forest', name: 'Forest', icon: '🌲', desc: 'Nature vibes' },
    { id: 'cafe', name: 'Cafe', icon: '☕', desc: 'Coffee warmth' },
    { id: 'night', name: 'Night', icon: '🌙', desc: 'Starry sky' }
  ];

  const formatTime = (seconds) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const pendingTasks = tasks.filter(t => t.status === 'pending');
  const selectedTask = tasks.find(t => t.id === (selectedTaskId || timerState.taskId));

  // Pet visual helpers
  const getPetEmoji = () => {
    if (!petState.type) return '';
    const stage = petState.evolutionStage;
    const type = petState.type;
    
    if (type === 'cat') {
      if (stage === 1) return '🐱';
      if (stage === 2) return '🐈';
      return '🦁';
    } else if (type === 'dog') {
      if (stage === 1) return '🐶';
      if (stage === 2) return '🐕';
      return '🐺';
    } else if (type === 'dino') {
      if (stage === 1) return '🦖';
      if (stage === 2) return '🦕';
      return '🐉';
    }
  };

  const getAnimationClass = () => {
    switch (petAnimation) {
      case 'focus': return 'animate-bounce-slow';
      case 'happy': return 'animate-bounce';
      case 'eating': return 'animate-wiggle';
      case 'playing': return 'animate-spin-slow';
      default: return 'animate-float';
    }
  };

  // Pet Selector Screen
  if (showPetSelector && !petState.type) {
    return (
      <div className="timer-page env-cafe">
        <div className="timer-container">
          <div className="max-w-2xl mx-auto">
            <motion.div {...slideUp(0)}>
              <div className="text-center mb-8">
                <h1 className="timer-heading text-4xl mb-3" style={{ color: 'var(--cozy-accent-amber)' }}>
                  Choose Your Study Buddy 🌟
                </h1>
                <p className="timer-subheading text-lg">
                  Pick a companion to study with you!
                </p>
              </div>

              <div className="space-y-4">
                {[
                  { type: 'cat', name: 'Cat', emoji: '🐱', desc: 'Cute, loves naps, encouraging' },
                  { type: 'dog', name: 'Dog', emoji: '🐶', desc: 'Loyal, energetic, motivating' },
                  { type: 'dino', name: 'Dino', emoji: '🦖', desc: 'Strong, cool, evolves to dragon!' }
                ].map((pet, i) => (
                  <motion.button
                    key={pet.type}
                    onClick={() => {
                      choosePet(pet.type);
                      setShowPetSelector(false);
                    }}
                    className="timer-card w-full text-left hover:scale-[1.02] transition-transform"
                    initial={{ opacity: 0, x: -50 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.1 }}
                  >
                    <div className="flex items-center gap-6">
                      <div className="text-7xl">{pet.emoji}</div>
                      <div className="flex-1">
                        <div className="text-2xl font-bold mb-2" style={{ color: 'var(--cozy-text-primary)' }}>
                          {pet.name}
                        </div>
                        <div className="text-sm" style={{ color: 'var(--cozy-text-secondary)' }}>
                          {pet.desc}
                        </div>
                      </div>
                    </div>
                  </motion.button>
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    );
  }

  // Main Timer Page - Cozy Study Room
  return (
    <div className={`timer-page env-${environment}`}>
      {/* Ambient Particles */}
      {environment === 'night' && (
        <div className="ambient-particles">
          {[...Array(15)].map((_, i) => (
            <div
              key={i}
              className="particle"
              style={{
                left: `${Math.random() * 100}%`,
                animationDuration: `${8 + Math.random() * 12}s`,
                animationDelay: `${Math.random() * 5}s`
              }}
            />
          ))}
        </div>
      )}

      <div className="timer-container">
        {/* Header with Warm Typography */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="timer-heading text-4xl mb-2">
              ⏱️ Cozy Study Timer
            </h1>
            {petState.type && (
              <p className="timer-subheading text-base">
                with {petState.name}
              </p>
            )}
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => setShowReports(true)}
              className="timer-btn-secondary p-3 rounded-xl hover:scale-105 transition-transform"
            >
              <span className="text-2xl">📊</span>
            </button>
            <button
              onClick={() => setShowSettings(true)}
              className="timer-btn-secondary p-3 rounded-xl hover:scale-105 transition-transform"
            >
              <span className="text-2xl">⚙️</span>
            </button>
          </div>
        </div>

        {/* Main Grid Layout */}
        <div className="timer-grid">
          
          {/* LEFT COLUMN - Timer */}
          <div className="space-y-6">
            
            {/* Timer Card */}
            <motion.div {...slideUp(0)} className="timer-card">
              {/* Mode Selector */}
              <div className="flex gap-3 mb-6">
                {['pomodoro', 'stopwatch'].map((mode) => (
                  <button
                    key={mode}
                    onClick={() => setTimerMode(mode)}
                    className={`timer-mode-tab ${timerState.mode === mode ? 'active' : ''}`}
                  >
                    {mode === 'pomodoro' ? '🍅 Pomodoro' : '⏱️ Stopwatch'}
                  </button>
                ))}
              </div>

              {/* Task Selector */}
              {!timerState.running && !timerState.taskId && (
                <div className="mb-6">
                  <label className="timer-label block mb-3">
                    Select Task
                  </label>
                  <select
                    value={selectedTaskId || ''}
                    onChange={e => setSelectedTaskId(Number(e.target.value))}
                    className="timer-select"
                  >
                    <option value="">-- Choose a task --</option>
                    {pendingTasks.map(task => (
                      <option key={task.id} value={task.id}>
                        {task.title} ({task.subject})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Current Task Display */}
              {selectedTask && (
                <div className="timer-task-display">
                  <div className="text-2xl font-bold mb-2" style={{ color: 'var(--app-accent)' }}>
                    {selectedTask.title}
                  </div>
                  <div className="flex items-center gap-4 text-sm mb-3" style={{ color: 'var(--app-text-secondary)' }}>
                    <span className="px-3 py-1 rounded-full font-semibold" style={{ 
                      background: 'rgba(59, 130, 246, 0.2)', 
                      color: 'var(--app-accent)' 
                    }}>
                      {selectedTask.subject}
                    </span>
                    <span>⏱️ ประมาณการ {selectedTask.estimatedTime}h</span>
                  </div>
                  
                  {/* Phase 4: Live Time Comparison */}
                  {timerState.running && (
                    <div className="mt-4">
                      <div className="flex justify-between text-xs mb-2" style={{ color: 'var(--app-text-secondary)' }}>
                        <span>เวลาทำงานจริง vs ประมาณการ</span>
                        <span style={{ color: getTimeProgress().color, fontWeight: 'bold' }}>
                          {getTimeProgress().percentage.toFixed(0)}%
                        </span>
                      </div>
                      <div className="relative h-2 rounded-full overflow-hidden" style={{ background: 'var(--app-card-secondary)' }}>
                        <div
                          className="absolute top-0 left-0 h-full transition-all duration-500"
                          style={{
                            width: `${Math.min(getTimeProgress().percentage, 100)}%`,
                            background: `linear-gradient(90deg, ${getTimeProgress().color}, ${getTimeProgress().color}dd)`,
                            boxShadow: `0 0 10px ${getTimeProgress().color}44`
                          }}
                        />
                      </div>
                      <div className="flex justify-between text-xs mt-1" style={{ color: 'var(--app-text-muted)' }}>
                        <span>{(workingSeconds / 3600).toFixed(2)}h</span>
                        <span>{selectedTask.estimatedTime}h</span>
                      </div>
                      
                      {/* Smart Hint */}
                      {getSmartHint() && (
                        <div className="mt-3 p-2 rounded-lg text-xs flex items-center gap-2" style={{
                          background: 'var(--app-card-secondary)',
                          border: `1px solid ${getTimeProgress().color}44`
                        }}>
                          <span className="text-base">{getSmartHint().icon}</span>
                          <span style={{ color: 'var(--app-text-secondary)' }}>
                            {getSmartHint().message}
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* COZY CIRCULAR TIMER */}
              <div className="timer-circular">
                <div className="timer-circular-bg" />
                <div className="timer-circular-inner">
                  <div className="timer-time-display">
                    {formatTime(workingSeconds)}
                  </div>
                  {timerState.mode === 'pomodoro' && (
                    <div className="text-sm mb-1" style={{ color: 'var(--app-text-secondary)' }}>
                      Round {timerState.currentRound}
                      {timerState.isBreak && <span className="ml-2">☕ พัก</span>}
                    </div>
                  )}
                  {selectedTask && timerState.running && (
                    <div className="text-xs mt-2" style={{ color: 'var(--app-text-muted)' }}>
                      เป้าหมาย {selectedTask.estimatedTime}h
                    </div>
                  )}
                </div>
                <div className={`timer-circular-glow ${timerState.running ? 'active' : ''}`} style={{
                  boxShadow: timerState.running 
                    ? `0 0 40px ${getTimeProgress().color}, 0 0 80px ${getTimeProgress().color}44`
                    : undefined
                }} />
              </div>

              {/* Control Buttons */}
              <div className="flex gap-3">
                {!timerState.running && !timerState.taskId && (
                  <button
                    onClick={handleStart}
                    disabled={!selectedTaskId}
                    className="timer-btn timer-btn-primary flex-1"
                  >
                    ▶ Start Focus
                  </button>
                )}
                
                {timerState.running && (
                  <>
                    <button
                      onClick={timerPause}
                      className="timer-btn timer-btn-warning flex-1"
                    >
                      ⏸ Pause
                    </button>
                    <button
                      onClick={handleFinish}
                      className="timer-btn timer-btn-success flex-1"
                    >
                      ✓ Complete
                    </button>
                  </>
                )}
                
                {!timerState.running && timerState.taskId && (
                  <>
                    <button
                      onClick={timerResume}
                      className="timer-btn timer-btn-primary flex-1"
                    >
                      ▶ Resume
                    </button>
                    <button
                      onClick={handleFinish}
                      className="timer-btn timer-btn-success flex-1"
                    >
                      ✓ Complete
                    </button>
                    <button
                      onClick={() => { if (confirm('Cancel session?')) { timerReset(); setSelectedTaskId(null); } }}
                      className="timer-btn timer-btn-danger px-6"
                    >
                      ⏹
                    </button>
                  </>
                )}
              </div>
            </motion.div>

            {/* Focus Environment Selector */}
            <motion.div {...slideUp(0.1)} className="timer-card">
              <h3 className="timer-heading text-lg mb-4 flex items-center gap-2">
                <span>🎨</span> Study Environment
              </h3>
              <div className="timer-environment-selector">
                {environments.map((env) => (
                  <button
                    key={env.id}
                    onClick={() => setEnvironment(env.id)}
                    className={`timer-env-btn ${environment === env.id ? 'active' : ''}`}
                  >
                    <span className="env-icon">{env.icon}</span>
                    <span>{env.name}</span>
                  </button>
                ))}
              </div>
            </motion.div>

            {/* Today's Study Statistics & Session History */}
            <motion.div {...slideUp(0.15)} className="timer-card">
              <div className="flex items-center justify-between mb-4">
                <h3 className="timer-heading text-lg flex items-center gap-2">
                  <span>📊</span> {showSessionHistory ? 'ประวัติวันนี้' : 'สรุปวันนี้'}
                </h3>
                <button
                  onClick={() => setShowSessionHistory(!showSessionHistory)}
                  className="text-sm px-3 py-1 rounded-lg hover:scale-105 transition-transform"
                  style={{ 
                    background: 'var(--app-card-secondary)',
                    color: 'var(--app-text-secondary)'
                  }}
                >
                  {showSessionHistory ? '📈 สรุป' : '📋 รายละเอียด'}
                </button>
              </div>
              
              {!showSessionHistory ? (
                <div className="timer-stats-grid">
                  <div className="timer-card-secondary">
                    <div className="timer-label mb-2">เวลาทำงาน</div>
                    <div className="text-3xl font-bold" style={{ color: 'var(--app-accent)' }}>
                      {userProgress.totalStudyTime.toFixed(1)}h
                    </div>
                  </div>
                  <div className="timer-card-secondary">
                    <div className="timer-label mb-2">Sessions</div>
                    <div className="text-3xl font-bold" style={{ color: '#fbbf24' }}>
                      {getTodaysSessions().length}
                    </div>
                  </div>
                  <div className="timer-card-secondary">
                    <div className="timer-label mb-2">งานเสร็จ</div>
                    <div className="text-3xl font-bold" style={{ color: '#34d399' }}>
                      {tasks.filter(t => t.status === 'completed').length}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-3 max-h-[400px] overflow-y-auto">
                  {getTodaysSessions().length === 0 ? (
                    <div className="text-center py-8" style={{ color: 'var(--app-text-muted)' }}>
                      <div className="text-4xl mb-2">📭</div>
                      <p>ยังไม่มีประวัติวันนี้</p>
                    </div>
                  ) : (
                    <>
                      {getTodaysSessions().map((session, idx) => {
                        const isAccurate = Math.abs(session.difference) <= 0.3;
                        const isFaster = session.difference < -0.1;
                        const isSlower = session.difference > 0.1;
                        
                        return (
                          <div 
                            key={idx}
                            className="timer-card-secondary p-3"
                          >
                            <div className="flex items-start justify-between mb-2">
                              <div className="flex-1">
                                <div className="font-bold mb-1" style={{ color: 'var(--app-text-primary)' }}>
                                  {session.taskTitle}
                                </div>
                                <div className="text-xs" style={{ color: 'var(--app-text-muted)' }}>
                                  {session.taskSubject} • {new Date(session.date).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })}
                                </div>
                              </div>
                              <span className="text-lg">
                                {isAccurate ? '🎯' : isFaster ? '⚡' : '🔥'}
                              </span>
                            </div>
                            
                            <div className="flex items-center gap-4 text-sm">
                              <div>
                                <span style={{ color: 'var(--app-text-muted)' }}>ใช้จริง: </span>
                                <span className="font-bold" style={{ color: 'var(--app-accent)' }}>
                                  {session.duration.toFixed(1)}h
                                </span>
                              </div>
                              <div>
                                <span style={{ color: 'var(--app-text-muted)' }}>ประมาณการ: </span>
                                <span className="font-bold" style={{ color: 'var(--app-text-secondary)' }}>
                                  {session.estimatedTime.toFixed(1)}h
                                </span>
                              </div>
                              <div className="ml-auto">
                                <span 
                                  className="px-2 py-1 rounded text-xs font-bold"
                                  style={{
                                    background: isAccurate ? '#34d39922' : isFaster ? '#3b82f622' : '#fbbf2422',
                                    color: isAccurate ? '#34d399' : isFaster ? '#3b82f6' : '#fbbf24'
                                  }}
                                >
                                  {session.difference > 0 ? '+' : ''}{session.difference.toFixed(1)}h
                                </span>
                              </div>
                            </div>
                            
                            {/* Smart comment */}
                            <div className="mt-2 text-xs" style={{ color: 'var(--app-text-muted)' }}>
                              {isAccurate && '✨ ประมาณเวลาได้แม่นยำมาก!'}
                              {isFaster && '🚀 ทำได้เร็วกว่าที่คิด เก่งมาก!'}
                              {isSlower && '💪 ใช้เวลามากกว่าคาด แต่ทำสำเร็จแล้ว!'}
                            </div>
                          </div>
                        );
                      })}
                      
                      {/* Summary */}
                      <div className="timer-card-secondary p-3 mt-4" style={{
                        background: 'linear-gradient(135deg, var(--app-card-secondary), var(--app-card))',
                        border: '1px solid var(--app-accent)'
                      }}>
                        <div className="text-sm font-bold mb-2" style={{ color: 'var(--app-accent)' }}>
                          📊 สรุปวันนี้
                        </div>
                        <div className="grid grid-cols-2 gap-3 text-sm">
                          <div>
                            <span style={{ color: 'var(--app-text-muted)' }}>รวม Sessions: </span>
                            <span className="font-bold" style={{ color: 'var(--app-text-primary)' }}>
                              {getTodaysSessions().length}
                            </span>
                          </div>
                          <div>
                            <span style={{ color: 'var(--app-text-muted)' }}>รวมเวลา: </span>
                            <span className="font-bold" style={{ color: 'var(--app-text-primary)' }}>
                              {getTodaysSessions().reduce((sum, s) => sum + s.duration, 0).toFixed(1)}h
                            </span>
                          </div>
                          <div>
                            <span style={{ color: 'var(--app-text-muted)' }}>EXP รวม: </span>
                            <span className="font-bold" style={{ color: '#a855f7' }}>
                              +{getTodaysSessions().reduce((sum, s) => sum + s.exp, 0)}
                            </span>
                          </div>
                          <div>
                            <span style={{ color: 'var(--app-text-muted)' }}>ความแม่นยำ: </span>
                            <span className="font-bold" style={{ color: '#34d399' }}>
                              {getTodaysSessions().length > 0 
                                ? Math.round(getTodaysSessions().reduce((sum, s) => {
                                    return sum + (s.estimatedTime > 0 ? Math.min((s.estimatedTime / s.duration) * 100, 150) : 100);
                                  }, 0) / getTodaysSessions().length)
                                : 0}%
                            </span>
                          </div>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}
            </motion.div>
          </div>

          {/* RIGHT COLUMN - Woof Study Buddy */}
          <div className="space-y-6">
            
            {/* Woof Study Buddy Card */}
            <motion.div {...slideUp(0.2)} className="timer-pet-card">
              <h3 className="timer-heading text-lg mb-6 flex items-center gap-2">
                <span>🐾</span> Study Buddy
              </h3>

              {!petState.type ? (
                <div className="text-center py-16">
                  <div className="text-7xl mb-6">🥚</div>
                  <p className="timer-subheading mb-6">Choose your study companion</p>
                  <button
                    onClick={() => setShowPetSelector(true)}
                    className="timer-btn timer-btn-primary"
                  >
                    Choose Friend
                  </button>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Woof Character */}
                  <div className="woof-container">
                    <div className={`woof-character ${woofState}`}>
                      {getWoofEmoji()}
                    </div>
                    
                    {showInteractionFeedback && (
                      <div className="absolute -top-8 left-1/2 transform -translate-x-1/2 text-3xl animate-bounce">
                        {showInteractionFeedback}
                      </div>
                    )}
                    
                    {/* Woof Name & Level */}
                    <div className="mt-6">
                      <div className="text-2xl font-bold mb-3" style={{ 
                        color: 'var(--cozy-accent-amber)',
                        textShadow: '0 2px 8px rgba(232, 164, 91, 0.4)'
                      }}>
                        {petState.name}
                      </div>
                      <div className="flex items-center justify-center gap-2">
                        <span className="text-sm px-3 py-1 rounded-full font-semibold" style={{ 
                          background: 'rgba(232, 164, 91, 0.2)', 
                          color: 'var(--cozy-accent-amber)' 
                        }}>
                          Level {petState.level}
                        </span>
                        <span className="text-sm px-3 py-1 rounded-full font-semibold" style={{ 
                          background: 'rgba(214, 183, 122, 0.2)', 
                          color: 'var(--cozy-accent-gold)' 
                        }}>
                          {petState.evolutionStage === 1 ? '🥚 Baby' : petState.evolutionStage === 2 ? '🌟 Teen' : '👑 Adult'}
                        </span>
                      </div>
                    </div>
                    
                    {/* Woof Message */}
                    <div className="woof-message">
                      {getWoofMessage()}
                    </div>
                  </div>

                  {/* EXP Progress */}
                  <div>
                    <div className="flex justify-between text-sm mb-3" style={{ color: 'var(--cozy-text-secondary)' }}>
                      <span className="timer-label">Experience</span>
                      <span style={{ color: 'var(--cozy-text-primary)' }}>
                        {petState.exp}/{petState.expToNext} XP
                      </span>
                    </div>
                    <div className="timer-progress-bar">
                      <div
                        className="timer-progress-fill"
                        style={{ width: `${(petState.exp / petState.expToNext) * 100}%` }}
                      />
                    </div>
                  </div>
                </div>
              )}
            </motion.div>

            {/* Pet Interaction Buttons */}
            {petState.type && (
              <motion.div {...slideUp(0.25)} className="timer-card">
                <h3 className="timer-heading text-lg mb-5 flex items-center gap-2">
                  <span>🎮</span> Interactions
                  {showInteractionFeedback && (
                    <motion.span
                      className="ml-auto text-2xl"
                      initial={{ scale: 0, rotate: -180 }}
                      animate={{ scale: 1, rotate: 0 }}
                      exit={{ scale: 0, rotate: 180 }}
                      transition={{ type: "spring", stiffness: 300, damping: 20 }}
                    >
                      {showInteractionFeedback}
                    </motion.span>
                  )}
                </h3>
                
                {/* Horizontal Button Layout */}
                <div className="timer-pet-interactions-container">
                  <button
                    onClick={() => handlePetInteraction('feed')}
                    className="timer-pet-interaction-btn timer-pet-btn-feed"
                  >
                    <div className="text-3xl mb-1">🍖</div>
                    <div className="text-sm font-bold">Feed</div>
                  </button>
                  <button
                    onClick={() => handlePetInteraction('play')}
                    className="timer-pet-interaction-btn timer-pet-btn-play"
                  >
                    <div className="text-3xl mb-1">🎾</div>
                    <div className="text-sm font-bold">Play</div>
                  </button>
                  <button
                    onClick={() => handlePetInteraction('pet')}
                    className="timer-pet-interaction-btn timer-pet-btn-pet"
                  >
                    <div className="text-3xl mb-1">💕</div>
                    <div className="text-sm font-bold">Pet</div>
                  </button>
                  <button
                    className="timer-pet-interaction-btn timer-pet-btn-rest"
                  >
                    <div className="text-3xl mb-1">😴</div>
                    <div className="text-sm font-bold">Rest</div>
                  </button>
                </div>
              </motion.div>
            )}

            {/* Achievement Badges */}
            {petState.type && (
              <motion.div {...slideUp(0.3)} className="timer-card">
                <h3 className="timer-heading text-lg mb-4 flex items-center gap-2">
                  <span>🏆</span> Achievements
                </h3>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { id: 'first_session', emoji: '🌱', name: 'First' },
                    { id: 'study_1h', emoji: '📚', name: 'Learner' },
                    { id: 'study_10h', emoji: '⭐', name: 'Expert' },
                    { id: 'study_50h', emoji: '👑', name: 'Master' },
                    { id: 'pet_level_5', emoji: '🤝', name: 'Friend' },
                    { id: 'pet_level_10', emoji: '💎', name: 'Legend' }
                  ].map(ach => {
                    const unlocked = userProgress.achievements.includes(ach.id);
                    return (
                      <div
                        key={ach.id}
                        className={`timer-achievement-badge ${unlocked ? 'unlocked' : 'locked'}`}
                      >
                        <div className="text-3xl mb-2">{ach.emoji}</div>
                        <div className="text-xs font-bold" style={{ color: 'var(--cozy-text-primary)' }}>
                          {ach.name}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </div>
        </div>
      </div>

      {/* Break Notification */}
      <AnimatePresence>
        {showBreakNotification && (
          <>
            <motion.div
              className="break-notification-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowBreakNotification(false)}
            />
            <motion.div
              className="break-notification"
              initial={{ opacity: 0, y: -50 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -50 }}
            >
              <div className="text-6xl mb-4">☕</div>
              <h2 className="text-3xl font-bold mb-3" style={{ color: 'var(--cozy-text-primary)' }}>
                Time for a Break!
              </h2>
              <p className="timer-subheading text-lg mb-6">
                Great work! Take a moment to rest.
              </p>
              <div className="space-y-3 mb-6 text-left">
                <div className="flex items-center gap-3" style={{ color: 'var(--cozy-text-secondary)' }}>
                  <span>👀</span>
                  <span>Rest your eyes - look away from screen</span>
                </div>
                <div className="flex items-center gap-3" style={{ color: 'var(--cozy-text-secondary)' }}>
                  <span>💧</span>
                  <span>Drink some water</span>
                </div>
                <div className="flex items-center gap-3" style={{ color: 'var(--cozy-text-secondary)' }}>
                  <span>🧘</span>
                  <span>Stretch your body</span>
                </div>
              </div>
              <button
                onClick={() => setShowBreakNotification(false)}
                className="timer-btn timer-btn-primary w-full"
              >
                Got it!
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Finish Modal */}
      <AnimatePresence>
        {showFinishModal && finishData && (
          <motion.div
            className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowFinishModal(false)}
          >
            <motion.div
              className="timer-card max-w-md w-full"
              initial={{ scale: 0.8, y: 50 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.8, y: 50 }}
              onClick={e => e.stopPropagation()}
            >
              <div className="text-center">
                <div className="text-6xl mb-4">🎉</div>
                <h2 className="text-3xl font-bold mb-2 text-white">เรียนเสร็จแล้ว!</h2>
                <p className="text-gray-400 mb-6">{finishData.task}</p>
                
                <div className="space-y-4 mb-6">
                  <div className="timer-card-secondary">
                    <div className="text-sm text-gray-400 mb-1">เวลาที่ใช้จริง</div>
                    <div className="text-2xl font-bold text-blue-400">{finishData.hours.toFixed(2)} ชม.</div>
                  </div>
                  <div className="timer-card-secondary">
                    <div className="text-sm text-gray-400 mb-1">เวลาที่ประมาณการ</div>
                    <div className="text-2xl font-bold text-purple-400">{finishData.estimatedHours.toFixed(2)} ชม.</div>
                  </div>
                  <div className="timer-card-secondary">
                    <div className="text-sm text-gray-400 mb-1">ความแม่นยำ</div>
                    <div className="text-2xl font-bold" style={{ 
                      color: finishData.accuracy >= 90 ? '#34d399' : finishData.accuracy >= 70 ? '#fbbf24' : '#f87171'
                    }}>
                      {finishData.accuracy}%
                    </div>
                    <div className="text-xs mt-1 text-gray-500">
                      {finishData.accuracy >= 90 && '🎯 ประมาณเวลาได้แม่นมาก!'}
                      {finishData.accuracy >= 70 && finishData.accuracy < 90 && '👍 ใกล้เคียงกับประมาณการ'}
                      {finishData.accuracy < 70 && finishData.hours < finishData.estimatedHours && '⚡ ทำได้เร็วกว่าคาด เก่งมาก!'}
                      {finishData.accuracy < 70 && finishData.hours > finishData.estimatedHours && '💪 ใช้เวลานานกว่าคาด แต่ทำสำเร็จแล้ว!'}
                    </div>
                  </div>
                  <div className="timer-card-secondary">
                    <div className="text-sm text-gray-400 mb-1">ได้รับ EXP</div>
                    <div className="text-2xl font-bold text-purple-400">+{finishData.exp}</div>
                  </div>
                </div>

                {newAchievements.length > 0 && (
                  <div className="mb-6">
                    <div className="text-sm text-gray-400 mb-2">ปลดล็อกความสำเร็จใหม่!</div>
                    <div className="flex gap-2 justify-center">
                      {newAchievements.map((ach, i) => (
                        <span key={i} className="text-3xl">🏆</span>
                      ))}
                    </div>
                  </div>
                )}

                <button
                  onClick={() => setShowFinishModal(false)}
                  className="timer-btn timer-btn-primary w-full"
                >
                  เยี่ยมเลย!
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
