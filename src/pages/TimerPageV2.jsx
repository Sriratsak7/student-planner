import { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { t } from '../utils/theme';

export default function TimerPageV2() {
  const {
    tasks,
    timerState,
    getTimerElapsed,
    timerStart,
    timerPause,
    timerResume,
    timerReset,
    timerFinish
  } = useApp();

  const [selectedTaskId, setSelectedTaskId] = useState(null);
  const [currentElapsed, setCurrentElapsed] = useState(0);
  const [workingSeconds, setWorkingSeconds] = useState(0);
  const [showFinishModal, setShowFinishModal] = useState(false);
  const [finishData, setFinishData] = useState(null);

  const intervalRef = useRef(null);

  // Update timer every second
  useEffect(() => {
    if (timerState.running) {
      intervalRef.current = setInterval(() => {
        setCurrentElapsed(getTimerElapsed());
        if (!timerState.isBreak) {
          setWorkingSeconds(prev => prev + 1);
        }
      }, 1000);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      setCurrentElapsed(getTimerElapsed());
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [timerState.running, timerState.isBreak, getTimerElapsed]);

  const handleStart = () => {
    if (!selectedTaskId) {
      alert('กรุณาเลือกงานที่จะทำก่อน');
      return;
    }
    setWorkingSeconds(0);
    timerStart(selectedTaskId);
  };

  const handleFinish = () => {
    if (!timerState.taskId) return;
    
    const task = tasks.find(t => t.id === timerState.taskId);
    const hours = parseFloat((workingSeconds / 3600).toFixed(2));
    const accuracy = task && task.estimatedTime
      ? Math.round((task.estimatedTime / hours) * 100)
      : 100;

    setFinishData({
      task: task?.title || 'ไม่ระบุ',
      subject: task?.subject || '-',
      hours,
      estimatedHours: task?.estimatedTime || 0,
      accuracy
    });

    timerFinish();
    setShowFinishModal(true);
    setWorkingSeconds(0);
  };

  const formatTime = (seconds) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const getTimeProgress = () => {
    const selectedTask = tasks.find(t => t.id === (selectedTaskId || timerState.taskId));
    if (!selectedTask) return { percentage: 0, color: t.accent };

    const actualHours = workingSeconds / 3600;
    const estimatedHours = selectedTask.estimatedTime || 1;
    const percentage = (actualHours / estimatedHours) * 100;

    let color = t.success;
    if (percentage >= 100) color = t.danger;
    else if (percentage >= 90) color = t.warning;

    return { percentage: Math.min(percentage, 150), color };
  };

  const getSmartHint = () => {
    const { percentage } = getTimeProgress();
    if (percentage >= 100) return 'ใช้เวลาเกินที่ประมาณการ แต่ไม่เป็นไร ทำต่อไป';
    if (percentage >= 90) return 'ใกล้ถึงเวลาที่ประมาณการแล้ว';
    if (percentage >= 50) return 'ทำได้ดี กำลังทำตามแผน';
    return 'เพิ่งเริ่ม สู้ๆ นะ';
  };

  const pendingTasks = tasks.filter(t => t.status === 'pending');
  const selectedTask = tasks.find(t => t.id === (selectedTaskId || timerState.taskId));
  const progress = getTimeProgress();

  return (
    <div style={{
      minHeight: '100vh',
      background: t.bg,
      padding: '20px 16px 100px'
    }}>
      <div style={{ maxWidth: '900px', margin: '0 auto' }}>
        
        {/* Header */}
        <div style={{ marginBottom: '30px', textAlign: 'center' }}>
          <h1 style={{
            fontSize: '32px',
            fontWeight: '900',
            color: t.text,
            marginBottom: '8px'
          }}>
            จับเวลาทำงาน
          </h1>
          <p style={{ fontSize: '14px', color: t.textSec }}>
            ติดตามเวลาและประสิทธิภาพการทำงาน
          </p>
        </div>

        {/* Main Timer Card */}
        <div style={{
          background: t.card,
          borderRadius: '24px',
          padding: '32px',
          border: `2px solid ${t.border}`,
          marginBottom: '24px'
        }}>
          
          {/* Task Selector */}
          {!timerState.running && !timerState.taskId && (
            <div style={{ marginBottom: '32px' }}>
              <label style={{
                display: 'block',
                fontSize: '14px',
                fontWeight: '600',
                color: t.textSec,
                marginBottom: '12px'
              }}>
                เลือกงานที่จะทำ
              </label>
              <select
                value={selectedTaskId || ''}
                onChange={e => setSelectedTaskId(Number(e.target.value))}
                style={{
                  width: '100%',
                  padding: '14px 16px',
                  fontSize: '15px',
                  fontWeight: '500',
                  color: t.text,
                  background: t.cardLight,
                  border: `2px solid ${t.border}`,
                  borderRadius: '12px',
                  outline: 'none',
                  cursor: 'pointer'
                }}
              >
                <option value="">-- เลือกงาน --</option>
                {pendingTasks.map(task => (
                  <option key={task.id} value={task.id}>
                    {task.title} ({task.subject}) - ประมาณการ {task.estimatedTime}h
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Current Task Display */}
          {selectedTask && (
            <div style={{
              background: t.accentBg,
              borderRadius: '16px',
              padding: '20px',
              marginBottom: '32px',
              border: `1px solid ${t.accent}44`
            }}>
              <div style={{
                fontSize: '20px',
                fontWeight: '700',
                color: t.text,
                marginBottom: '8px'
              }}>
                {selectedTask.title}
              </div>
              <div style={{
                display: 'flex',
                gap: '12px',
                fontSize: '13px',
                color: t.textSec
              }}>
                <span style={{
                  background: t.accent,
                  color: 'white',
                  padding: '4px 12px',
                  borderRadius: '6px',
                  fontWeight: '600'
                }}>
                  {selectedTask.subject}
                </span>
                <span>ประมาณการ {selectedTask.estimatedTime}h</span>
                <span style={{
                  marginLeft: 'auto',
                  textTransform: 'uppercase',
                  fontWeight: '600',
                  color: selectedTask.priority === 'high' ? t.danger : 
                         selectedTask.priority === 'medium' ? t.warning : t.textDim
                }}>
                  {selectedTask.priority}
                </span>
              </div>

              {/* Live Progress Bar */}
              {timerState.running && (
                <div style={{ marginTop: '16px' }}>
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '12px',
                    color: t.textSec,
                    marginBottom: '8px'
                  }}>
                    <span>ความคืบหน้า</span>
                    <span style={{
                      fontWeight: '700',
                      color: progress.color
                    }}>
                      {progress.percentage.toFixed(0)}%
                    </span>
                  </div>
                  <div style={{
                    height: '8px',
                    background: t.border,
                    borderRadius: '999px',
                    overflow: 'hidden',
                    position: 'relative'
                  }}>
                    <div style={{
                      height: '100%',
                      width: `${Math.min(progress.percentage, 100)}%`,
                      background: `linear-gradient(90deg, ${progress.color}, ${progress.color}dd)`,
                      transition: 'width 0.5s ease',
                      boxShadow: `0 0 12px ${progress.color}66`
                    }} />
                  </div>
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '11px',
                    color: t.textMuted,
                    marginTop: '6px'
                  }}>
                    <span>{(workingSeconds / 3600).toFixed(2)}h ใช้ไป</span>
                    <span>{selectedTask.estimatedTime}h เป้าหมาย</span>
                  </div>

                  {/* Smart Hint */}
                  <div style={{
                    marginTop: '12px',
                    padding: '10px 14px',
                    background: t.cardLight,
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: t.textSec,
                    textAlign: 'center'
                  }}>
                    {getSmartHint()}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Timer Display */}
          <div style={{
            textAlign: 'center',
            marginBottom: '32px'
          }}>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '280px',
              height: '280px',
              borderRadius: '50%',
              background: `linear-gradient(135deg, ${t.sidebar}, ${t.cardLight})`,
              border: `4px solid ${timerState.running ? progress.color : t.border}`,
              boxShadow: timerState.running 
                ? `0 8px 32px ${progress.color}44, 0 0 60px ${progress.color}22`
                : `0 8px 24px rgba(0,0,0,0.2)`,
              position: 'relative',
              margin: '0 auto',
              transition: 'all 0.5s ease'
            }}>
              <div>
                <div style={{
                  fontSize: '56px',
                  fontWeight: '900',
                  color: t.text,
                  letterSpacing: '-2px',
                  fontFamily: 'monospace'
                }}>
                  {formatTime(workingSeconds)}
                </div>
                {selectedTask && (
                  <div style={{
                    fontSize: '12px',
                    color: t.textMuted,
                    marginTop: '8px',
                    textTransform: 'uppercase',
                    letterSpacing: '1px'
                  }}>
                    {timerState.running ? 'กำลังทำงาน' : 'พักอยู่'}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Control Buttons */}
          <div style={{
            display: 'flex',
            gap: '12px',
            justifyContent: 'center'
          }}>
            {!timerState.running && !timerState.taskId && (
              <button
                onClick={handleStart}
                disabled={!selectedTaskId}
                style={{
                  flex: '1',
                  maxWidth: '300px',
                  padding: '16px 32px',
                  fontSize: '16px',
                  fontWeight: '700',
                  color: 'white',
                  background: selectedTaskId ? t.accent : t.border,
                  border: 'none',
                  borderRadius: '12px',
                  cursor: selectedTaskId ? 'pointer' : 'not-allowed',
                  transition: 'all 0.2s',
                  opacity: selectedTaskId ? 1 : 0.5
                }}
              >
                เริ่มจับเวลา
              </button>
            )}

            {timerState.running && (
              <>
                <button
                  onClick={timerPause}
                  style={{
                    flex: '1',
                    maxWidth: '180px',
                    padding: '16px 24px',
                    fontSize: '15px',
                    fontWeight: '700',
                    color: 'white',
                    background: t.warning,
                    border: 'none',
                    borderRadius: '12px',
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                >
                  หยุดชั่วคราว
                </button>
                <button
                  onClick={handleFinish}
                  style={{
                    flex: '1',
                    maxWidth: '180px',
                    padding: '16px 24px',
                    fontSize: '15px',
                    fontWeight: '700',
                    color: 'white',
                    background: t.success,
                    border: 'none',
                    borderRadius: '12px',
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                >
                  เสร็จสิ้น
                </button>
              </>
            )}

            {!timerState.running && timerState.taskId && (
              <>
                <button
                  onClick={timerResume}
                  style={{
                    flex: '1',
                    maxWidth: '180px',
                    padding: '16px 24px',
                    fontSize: '15px',
                    fontWeight: '700',
                    color: 'white',
                    background: t.accent,
                    border: 'none',
                    borderRadius: '12px',
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                >
                  ทำงานต่อ
                </button>
                <button
                  onClick={handleFinish}
                  style={{
                    flex: '1',
                    maxWidth: '180px',
                    padding: '16px 24px',
                    fontSize: '15px',
                    fontWeight: '700',
                    color: 'white',
                    background: t.success,
                    border: 'none',
                    borderRadius: '12px',
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                >
                  เสร็จสิ้น
                </button>
                <button
                  onClick={() => {
                    if (confirm('ยกเลิกการจับเวลานี้?')) {
                      timerReset();
                      setSelectedTaskId(null);
                      setWorkingSeconds(0);
                    }
                  }}
                  style={{
                    padding: '16px 20px',
                    fontSize: '15px',
                    fontWeight: '700',
                    color: 'white',
                    background: t.danger,
                    border: 'none',
                    borderRadius: '12px',
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                >
                  ยกเลิก
                </button>
              </>
            )}
          </div>
        </div>

        {/* Quick Stats */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '16px',
          marginBottom: '24px'
        }}>
          <div style={{
            background: t.card,
            borderRadius: '16px',
            padding: '20px',
            border: `1.5px solid ${t.border}`,
            textAlign: 'center'
          }}>
            <div style={{ fontSize: '12px', color: t.textSec, marginBottom: '8px' }}>
              งานทั้งหมด
            </div>
            <div style={{ fontSize: '32px', fontWeight: '800', color: t.accent }}>
              {tasks.length}
            </div>
          </div>
          <div style={{
            background: t.card,
            borderRadius: '16px',
            padding: '20px',
            border: `1.5px solid ${t.border}`,
            textAlign: 'center'
          }}>
            <div style={{ fontSize: '12px', color: t.textSec, marginBottom: '8px' }}>
              รอทำ
            </div>
            <div style={{ fontSize: '32px', fontWeight: '800', color: t.warning }}>
              {pendingTasks.length}
            </div>
          </div>
          <div style={{
            background: t.card,
            borderRadius: '16px',
            padding: '20px',
            border: `1.5px solid ${t.border}`,
            textAlign: 'center'
          }}>
            <div style={{ fontSize: '12px', color: t.textSec, marginBottom: '8px' }}>
              เสร็จแล้ว
            </div>
            <div style={{ fontSize: '32px', fontWeight: '800', color: t.success }}>
              {tasks.filter(t => t.status === 'completed').length}
            </div>
          </div>
        </div>

        {/* Task List */}
        <div style={{
          background: t.card,
          borderRadius: '16px',
          padding: '24px',
          border: `1.5px solid ${t.border}`
        }}>
          <h3 style={{
            fontSize: '18px',
            fontWeight: '700',
            color: t.text,
            marginBottom: '16px'
          }}>
            งานที่รอทำ
          </h3>
          
          {pendingTasks.length === 0 ? (
            <div style={{
              textAlign: 'center',
              padding: '40px 20px',
              color: t.textMuted
            }}>
              <div style={{ fontSize: '48px', marginBottom: '12px' }}>✨</div>
              <p>ไม่มีงานที่รอทำ</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {pendingTasks.map(task => (
                <div
                  key={task.id}
                  onClick={() => !timerState.running && setSelectedTaskId(task.id)}
                  style={{
                    background: selectedTaskId === task.id ? t.accentBg : t.cardLight,
                    border: `2px solid ${selectedTaskId === task.id ? t.accent : t.border}`,
                    borderRadius: '12px',
                    padding: '14px 16px',
                    cursor: timerState.running ? 'not-allowed' : 'pointer',
                    transition: 'all 0.2s',
                    opacity: timerState.running ? 0.5 : 1
                  }}
                >
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}>
                    <div style={{ flex: 1 }}>
                      <div style={{
                        fontSize: '15px',
                        fontWeight: '600',
                        color: t.text,
                        marginBottom: '4px'
                      }}>
                        {task.title}
                      </div>
                      <div style={{
                        fontSize: '12px',
                        color: t.textSec,
                        display: 'flex',
                        gap: '12px'
                      }}>
                        <span>{task.subject}</span>
                        <span>•</span>
                        <span>{task.estimatedTime}h</span>
                        <span>•</span>
                        <span>{new Date(task.deadline).toLocaleDateString('th-TH')}</span>
                      </div>
                    </div>
                    <div style={{
                      padding: '4px 10px',
                      borderRadius: '6px',
                      fontSize: '11px',
                      fontWeight: '700',
                      textTransform: 'uppercase',
                      background: task.priority === 'high' ? t.dangerBg :
                                task.priority === 'medium' ? t.warningBg : t.cardLight,
                      color: task.priority === 'high' ? t.danger :
                            task.priority === 'medium' ? t.warning : t.textSec
                    }}>
                      {task.priority}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>

      {/* Finish Modal */}
      {showFinishModal && finishData && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.75)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px',
          zIndex: 9999
        }}
        onClick={() => setShowFinishModal(false)}
        >
          <div
            style={{
              background: t.card,
              borderRadius: '24px',
              padding: '32px',
              maxWidth: '500px',
              width: '100%',
              border: `2px solid ${t.border}`,
              boxShadow: '0 20px 60px rgba(0,0,0,0.5)'
            }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{
              textAlign: 'center',
              marginBottom: '24px'
            }}>
              <div style={{ fontSize: '64px', marginBottom: '16px' }}>
                {finishData.accuracy >= 90 ? '🎉' : finishData.accuracy >= 70 ? '👍' : '💪'}
              </div>
              <h2 style={{
                fontSize: '28px',
                fontWeight: '800',
                color: t.text,
                marginBottom: '8px'
              }}>
                เสร็จสิ้น!
              </h2>
              <p style={{ fontSize: '14px', color: t.textSec }}>
                {finishData.task}
              </p>
            </div>

            <div style={{
              background: t.cardLight,
              borderRadius: '16px',
              padding: '20px',
              marginBottom: '20px'
            }}>
              <div style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '16px',
                marginBottom: '16px'
              }}>
                <div>
                  <div style={{ fontSize: '12px', color: t.textSec, marginBottom: '4px' }}>
                    เวลาที่ใช้
                  </div>
                  <div style={{ fontSize: '24px', fontWeight: '700', color: t.accent }}>
                    {finishData.hours}h
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '12px', color: t.textSec, marginBottom: '4px' }}>
                    ประมาณการ
                  </div>
                  <div style={{ fontSize: '24px', fontWeight: '700', color: t.textSec }}>
                    {finishData.estimatedHours}h
                  </div>
                </div>
              </div>

              <div>
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  marginBottom: '8px'
                }}>
                  <span style={{ fontSize: '12px', color: t.textSec }}>ความแม่นยำ</span>
                  <span style={{
                    fontSize: '14px',
                    fontWeight: '700',
                    color: finishData.accuracy >= 90 ? t.success :
                          finishData.accuracy >= 70 ? t.warning : t.textSec
                  }}>
                    {finishData.accuracy}%
                  </span>
                </div>
                <div style={{
                  height: '8px',
                  background: t.border,
                  borderRadius: '999px',
                  overflow: 'hidden'
                }}>
                  <div style={{
                    height: '100%',
                    width: `${Math.min(finishData.accuracy, 100)}%`,
                    background: finishData.accuracy >= 90 ? t.success :
                              finishData.accuracy >= 70 ? t.warning : t.accent,
                    borderRadius: '999px'
                  }} />
                </div>
              </div>
            </div>

            <button
              onClick={() => {
                setShowFinishModal(false);
                setSelectedTaskId(null);
              }}
              style={{
                width: '100%',
                padding: '14px',
                fontSize: '15px',
                fontWeight: '700',
                color: 'white',
                background: t.accent,
                border: 'none',
                borderRadius: '12px',
                cursor: 'pointer'
              }}
            >
              ปิด
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
