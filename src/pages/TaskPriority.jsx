import { useState } from 'react';
import { useApp } from '../context/AppContext';
import { useNavigate } from 'react-router-dom';
import { Trash2, Play, CheckCircle2, Star, Timer, X, Clock, AlertTriangle, Flame, Zap, Lightbulb } from 'lucide-react';
import { t } from '../utils/theme';
import { BottomSheet, IOSButton } from '../components/Motion';
import { easeIOS, dur } from '../utils/motion';

const priorityColor = { high: t.danger, medium: t.warning, low: t.success };
const priorityLabel = { high: 'สูง', medium: 'กลาง', low: 'ต่ำ' };

function daysUntil(dateStr) {
  const diff = new Date(dateStr) - new Date();
  return Math.ceil(diff / 86400000);
}

// Priority Score System (คะแนนสูง = ควรทำก่อน)
function calculatePriorityScore(task) {
  let score = 0;
  const days = daysUntil(task.deadline);
  
  // 1. Due Date Score (40 points max) - ใกล้ส่งมาก = คะแนนสูง
  if (days < 0) {
    score += 40; // เกินกำหนด = เร่งด่วนที่สุด
  } else if (days === 0) {
    score += 38; // วันนี้
  } else if (days === 1) {
    score += 35; // พรุ่งนี้
  } else if (days === 2) {
    score += 32; // 2 วัน
  } else if (days <= 7) {
    score += 25; // สัปดาห์นี้
  } else if (days <= 14) {
    score += 15; // 2 สัปดาห์
  } else {
    score += 5; // มากกว่า 2 สัปดาห์
  }
  
  // 2. Estimated Time Score (30 points max) - ใช้เวลานาน = ควรทำก่อน
  const time = task.estimatedTime || 0;
  if (time >= 5) {
    score += 30; // 5+ ชม.
  } else if (time >= 3) {
    score += 25; // 3-4 ชม.
  } else if (time >= 2) {
    score += 20; // 2-3 ชม.
  } else if (time >= 1) {
    score += 15; // 1-2 ชม.
  } else {
    score += 10; // น้อยกว่า 1 ชม.
  }
  
  // 3. Priority Level Score (20 points max)
  if (task.priority === 'high') {
    score += 20;
  } else if (task.priority === 'medium') {
    score += 12;
  } else {
    score += 5;
  }
  
  // 4. Difficulty Score (10 points max)
  const diff = task.difficulty || 3;
  score += diff * 2; // 1 ดาว = 2 คะแนน, 5 ดาว = 10 คะแนน
  
  return Math.round(score);
}

// Get score breakdown for display
function getScoreBreakdown(task) {
  const days = daysUntil(task.deadline);
  const time = task.estimatedTime || 0;
  const diff = task.difficulty || 3;
  
  let dueDateScore = 0;
  if (days < 0) dueDateScore = 40;
  else if (days === 0) dueDateScore = 38;
  else if (days === 1) dueDateScore = 35;
  else if (days === 2) dueDateScore = 32;
  else if (days <= 7) dueDateScore = 25;
  else if (days <= 14) dueDateScore = 15;
  else dueDateScore = 5;
  
  let timeScore = 0;
  if (time >= 5) timeScore = 30;
  else if (time >= 3) timeScore = 25;
  else if (time >= 2) timeScore = 20;
  else if (time >= 1) timeScore = 15;
  else timeScore = 10;
  
  let priorityScore = 0;
  if (task.priority === 'high') priorityScore = 20;
  else if (task.priority === 'medium') priorityScore = 12;
  else priorityScore = 5;
  
  const difficultyScore = diff * 2;
  
  return {
    total: dueDateScore + timeScore + priorityScore + difficultyScore,
    dueDate: { score: dueDateScore, max: 40, label: 'วันกำหนดส่ง' },
    time: { score: timeScore, max: 30, label: 'เวลาที่ใช้' },
    priority: { score: priorityScore, max: 20, label: 'ระดับความสำคัญ' },
    difficulty: { score: difficultyScore, max: 10, label: 'ความยาก' }
  };
}

function getPriorityReason(task) {
  const days = daysUntil(task.deadline);
  const reasons = [];

  // Due date reason (ทุกงานจะมี)
  if (days < 0) {
    reasons.push({ icon: AlertTriangle, text: `เกินกำหนด ${Math.abs(days)} วันแล้ว`, color: t.danger });
  } else if (days === 0) {
    reasons.push({ icon: Zap, text: 'ถึงกำหนดส่งวันนี้', color: t.danger });
  } else if (days === 1) {
    reasons.push({ icon: Clock, text: 'ส่งพรุ่งนี้', color: t.warning });
  } else if (days === 2) {
    reasons.push({ icon: Clock, text: 'เหลือ 2 วัน', color: t.warning });
  } else if (days <= 7) {
    reasons.push({ icon: Clock, text: `ส่งสัปดาห์นี้ (${days} วัน)`, color: t.accentLight });
  } else {
    reasons.push({ icon: Clock, text: `เหลือ ${days} วัน`, color: t.textMuted });
  }

  // Time reason
  if (task.estimatedTime >= 3) {
    reasons.push({ icon: Timer, text: `ใช้เวลานาน (${task.estimatedTime} ชม.)`, color: t.warning });
  }

  // Priority reason
  if (task.priority === 'high') {
    reasons.push({ icon: Star, text: 'ความสำคัญสูง', color: t.danger });
  }

  // Difficulty reason
  if (task.difficulty >= 4) {
    reasons.push({ icon: Flame, text: `งานยาก (${task.difficulty}/5)`, color: t.warning });
  }

  return reasons;
}

function CompleteModal({ task, onConfirm, onCancel }) {
  const [hours, setHours] = useState(task.estimatedTime);
  const timeOptions = [0.25, 0.5, 1, 1.5, 2, 3, 4, 5];

  return (
    <BottomSheet show onClose={onCancel}>
      <div style={{ padding: '8px 20px 0' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
          <div>
            <h3 style={{ fontSize: '17px', fontWeight: '700', color: t.text, margin: '0 0 4px' }}>
              บันทึกเวลาที่ใช้จริง
            </h3>
            <p style={{ fontSize: '13px', color: t.textMuted, margin: 0 }}>{task.title}</p>
          </div>
          <button onClick={onCancel} style={{
            background: t.cardLight, border: 'none', borderRadius: '50%',
            width: 32, height: 32, cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            transition: `transform ${dur.fast}ms ${spring}`,
          }}
            onMouseDown={e => e.currentTarget.style.transform = 'scale(0.88)'}
            onMouseUp={e => e.currentTarget.style.transform = 'scale(1)'}
          >
            <X size={16} color={t.textSec} />
          </button>
        </div>

        <div style={{
          background: t.accentBg, borderRadius: '10px', padding: '10px 14px',
          display: 'flex', justifyContent: 'space-between', marginBottom: '16px',
        }}>
          <span style={{ fontSize: '13px', color: t.accentLight }}>เวลาที่ประมาณไว้</span>
          <span style={{ fontSize: '13px', fontWeight: '700', color: t.accentLight }}>{task.estimatedTime} ชั่วโมง</span>
        </div>

        <p style={{ fontSize: '13px', fontWeight: '700', color: t.text, marginBottom: '10px' }}>ใช้เวลาจริงกี่ชั่วโมง?</p>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '16px' }}>
          {timeOptions.map(tm => (
            <button key={tm} onClick={() => setHours(tm)} style={{
              padding: '8px 14px', borderRadius: '10px', border: '2px solid',
              borderColor: hours === tm ? t.accent : t.border,
              background: hours === tm ? t.accentBg : t.cardLight,
              color: hours === tm ? t.accentLight : t.textSec,
              cursor: 'pointer', fontSize: '13px', fontWeight: hours === tm ? '700' : '400'
            }}>
              {tm < 1 ? `${tm * 60} นาที` : `${tm} ชม.`}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
          <Clock size={16} color={t.accent} />
          <span style={{ fontSize: '13px', color: t.textMuted }}>ระบุเอง:</span>
          <input
            type="number" min="0.1" max="24" step="0.1"
            value={hours}
            onChange={e => setHours(parseFloat(e.target.value) || 0)}
            style={{
              width: '80px', padding: '8px 10px', borderRadius: '8px',
              border: `1.5px solid ${t.inputBorder}`, fontSize: '14px',
              fontFamily: 'inherit', textAlign: 'center', color: t.text,
              background: t.inputBg
            }}
          />
          <span style={{ fontSize: '13px', color: t.textMuted }}>ชั่วโมง</span>
        </div>

        {hours > 0 && (
          <div style={{
            background: hours <= task.estimatedTime ? t.successBg : t.warningBg,
            borderRadius: '10px', padding: '10px 14px', marginBottom: '16px',
            fontSize: '13px', color: hours <= task.estimatedTime ? t.success : t.warning
          }}>
            {hours <= task.estimatedTime * 0.9
              ? 'ทำได้เร็วกว่าที่คาดมาก! ยอดเยี่ยม'
              : hours <= task.estimatedTime
              ? 'ทำได้ตามเวลาที่คาดไว้ ดีมาก'
              : hours <= task.estimatedTime * 1.3
              ? 'ใช้เวลาเกินนิดหน่อย ไม่เป็นไร'
              : 'ใช้เวลาเกินกว่าที่คาด ครั้งหน้าลองตั้งเวลาให้มากขึ้น'}
          </div>
        )}

        <IOSButton
          variant="success" fullWidth size="lg"
          disabled={hours <= 0}
          onClick={() => hours > 0 && onConfirm(hours)}
        >
          บันทึกและทำเครื่องหมายเสร็จแล้ว
        </IOSButton>
      </div>
    </BottomSheet>
  );
}

function DeleteModal({ task, onConfirm, onCancel }) {
  return (
    <BottomSheet show onClose={onCancel}>
      <div style={{ padding: '8px 20px 0' }}>
        <h3 style={{ fontSize: '17px', fontWeight: '700', color: t.text, margin: '0 0 8px' }}>ลบงานนี้?</h3>
        <p style={{ fontSize: '14px', color: t.textMuted, margin: '0 0 24px' }}>
          "{task.title}" จะถูกลบออกถาวร
        </p>
        <div style={{ display: 'flex', gap: '10px' }}>
          <IOSButton variant="secondary" fullWidth onClick={onCancel}>ยกเลิก</IOSButton>
          <IOSButton variant="danger"    fullWidth onClick={onConfirm}>ลบเลย</IOSButton>
        </div>
      </div>
    </BottomSheet>
  );
}

export default function TaskPriority() {
  const { tasks, deleteTask, completeTask, courses } = useApp();
  const navigate = useNavigate();
  const [filter, setFilter] = useState('pending');
  const [completeModal, setCompleteModal] = useState(null);
  const [deleteModal, setDeleteModal] = useState(null);
  const [showAlgorithm, setShowAlgorithm] = useState(false);
  const [expandedScore, setExpandedScore] = useState(null);

  const filtered = tasks
    .filter(tsk => {
      if (filter === 'all') return true;
      if (filter === 'completed') return tsk.status === 'completed';
      if (filter === 'overdue') return tsk.status === 'pending' && daysUntil(tsk.deadline) < 0;
      if (filter === 'in_progress') return tsk.status === 'pending' && (tsk.loggedTime > 0);
      if (filter === 'pending') return tsk.status === 'pending' && !tsk.loggedTime;
      return true;
    })
    .sort((a, b) => {
      // Completed tasks มาหลังเสมอ
      if (a.status === 'completed' && b.status !== 'completed') return 1;
      if (a.status !== 'completed' && b.status === 'completed') return -1;
      
      // เรียงตาม Priority Score (สูง → ต่ำ)
      const scoreA = calculatePriorityScore(a);
      const scoreB = calculatePriorityScore(b);
      return scoreB - scoreA;
    });

  const getCourseColor = (code) => courses.find(c => c.code === code)?.color || t.accent;

  // นับจำนวนงานแต่ละสถานะ
  const counts = {
    pending: tasks.filter(t => t.status === 'pending' && !t.loggedTime).length,
    in_progress: tasks.filter(t => t.status === 'pending' && t.loggedTime > 0).length,
    overdue: tasks.filter(t => t.status === 'pending' && daysUntil(t.deadline) < 0).length,
    completed: tasks.filter(t => t.status === 'completed').length,
    all: tasks.length
  };

  return (
    <div style={{ padding: '20px 16px 100px' }}>
      <h1 style={{ fontSize: '20px', fontWeight: '700', color: t.text, marginBottom: '4px' }}>
        ลำดับความสำคัญ
      </h1>
      <p style={{ color: t.textMuted, fontSize: '13px', marginBottom: '16px' }}>
        เรียงตามอัลกอริทึมอัจฉริยะ
      </p>

      {/* Algorithm Explanation Panel */}
      <div style={{
        background: 'linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%)',
        borderRadius: '16px',
        padding: '16px',
        marginBottom: '16px',
        color: '#fff'
      }}>
        <button
          onClick={() => setShowAlgorithm(!showAlgorithm)}
          style={{
            width: '100%',
            background: 'none',
            border: 'none',
            color: '#fff',
            cursor: 'pointer',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: 0,
            fontSize: '14px',
            fontWeight: '700'
          }}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Lightbulb size={18} />
            วิธีการจัดลำดับความสำคัญ
          </span>
          <span style={{ fontSize: '12px', opacity: 0.8 }}>
            {showAlgorithm ? 'ซ่อน ▲' : 'แสดง ▼'}
          </span>
        </button>

        {showAlgorithm && (
          <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px solid rgba(255,255,255,0.2)' }}>
            <p style={{ fontSize: '13px', marginBottom: '12px', opacity: 0.9 }}>
              ระบบคำนวณคะแนนลำดับความสำคัญจาก 4 ปัจจัย:
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div style={{ 
                  width: '40%', 
                  height: '8px', 
                  background: 'rgba(255,255,255,0.3)', 
                  borderRadius: '4px',
                  overflow: 'hidden'
                }}>
                  <div style={{ width: '100%', height: '100%', background: '#fff' }} />
                </div>
                <span style={{ fontSize: '12px' }}>40% วันกำหนดส่ง</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div style={{ 
                  width: '30%', 
                  height: '8px', 
                  background: 'rgba(255,255,255,0.3)', 
                  borderRadius: '4px',
                  overflow: 'hidden'
                }}>
                  <div style={{ width: '100%', height: '100%', background: '#fff' }} />
                </div>
                <span style={{ fontSize: '12px' }}>30% เวลาที่ใช้</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div style={{ 
                  width: '20%', 
                  height: '8px', 
                  background: 'rgba(255,255,255,0.3)', 
                  borderRadius: '4px',
                  overflow: 'hidden'
                }}>
                  <div style={{ width: '100%', height: '100%', background: '#fff' }} />
                </div>
                <span style={{ fontSize: '12px' }}>20% ความสำคัญ</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div style={{ 
                  width: '10%', 
                  height: '8px', 
                  background: 'rgba(255,255,255,0.3)', 
                  borderRadius: '4px',
                  overflow: 'hidden'
                }}>
                  <div style={{ width: '100%', height: '100%', background: '#fff' }} />
                </div>
                <span style={{ fontSize: '12px' }}>10% ความยาก</span>
              </div>
            </div>
            <p style={{ fontSize: '12px', marginTop: '12px', opacity: 0.8 }}>
              คะแนนสูง = ควรทำก่อน
            </p>
          </div>
        )}
      </div>

      {/* Filter tabs */}
      <div style={{ display: 'flex', gap: '6px', marginBottom: '16px', overflowX: 'auto', paddingBottom: '4px' }}>
        {[
          ['pending', 'ยังไม่เริ่ม', '🔵'],
          ['in_progress', 'กำลังทำ', '🟡'],
          ['overdue', 'เกินกำหนด', '🔴'],
          ['completed', 'เสร็จแล้ว', '🟢'],
          ['all', 'ทั้งหมด', '⚪']
        ].map(([val, label, emoji]) => {
          const count = counts[val];
          return (
            <button key={val} onClick={() => setFilter(val)} style={{
              padding: '8px 12px', 
              borderRadius: '999px', 
              border: '2px solid',
              borderColor: filter === val ? t.accent : t.border,
              background: filter === val ? t.accent : t.card,
              color: filter === val ? '#fff' : t.textSec,
              cursor: 'pointer', 
              fontSize: '13px', 
              fontWeight: '600',
              display: 'flex', 
              alignItems: 'center', 
              gap: '6px',
              whiteSpace: 'nowrap',
              flexShrink: 0
            }}>
              <span>{emoji}</span>
              {label}
              <span style={{
                background: filter === val ? 'rgba(255,255,255,0.25)' : t.cardLight,
                borderRadius: '999px', 
                padding: '1px 7px', 
                fontSize: '11px'
              }}>{count}</span>
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 0', color: t.textDim }}>
          <CheckCircle2 size={48} style={{ marginBottom: '12px' }} />
          <p style={{ fontSize: '16px' }}>ไม่มีงานในรายการนี้</p>
        </div>
      ) : filtered.map((task, i) => {
        const days = daysUntil(task.deadline);
        const isOverdue = days < 0 && task.status === 'pending';
        const isUrgent = days <= 1 && task.status === 'pending';
        const reasons = task.status === 'pending' ? getPriorityReason(task) : [];
        const scoreBreakdown = task.status === 'pending' ? getScoreBreakdown(task) : null;
        const isInProgress = task.status === 'pending' && task.loggedTime > 0;

        return (
          <div key={task.id} style={{
            background: task.status === 'completed' ? t.cardLight : t.card,
            border: `1.5px solid ${isOverdue ? t.dangerBorder : isUrgent ? t.warningBorder : t.border}`,
            borderRadius: '14px', padding: '14px', marginBottom: '10px',
            opacity: task.status === 'completed' ? 0.6 : 1,
            transition: `border-color ${dur.normal}ms ${easeIOS}`,
          }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
              {task.status === 'pending' && (
                <div style={{
                  minWidth: '30px', height: '30px', borderRadius: '50%',
                  background: i === 0 ? t.danger : i === 1 ? t.warning : i === 2 ? t.accent : t.cardLight,
                  color: i < 3 ? '#fff' : t.accentLight,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontWeight: '800', fontSize: '14px', flexShrink: 0
                }}>{i + 1}</div>
              )}
              {task.status === 'completed' && (
                <CheckCircle2 size={26} color={t.success} style={{ flexShrink: 0, marginTop: '2px' }} />
              )}

              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '6px' }}>
                  <p style={{
                    margin: 0, fontWeight: '700', fontSize: '15px', color: t.text,
                    textDecoration: task.status === 'completed' ? 'line-through' : 'none',
                    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '70%'
                  }}>{task.title}</p>
                  <span style={{
                    background: priorityColor[task.priority] + '25',
                    color: priorityColor[task.priority],
                    fontSize: '11px', padding: '3px 8px', borderRadius: '999px', fontWeight: '700', flexShrink: 0
                  }}>{priorityLabel[task.priority]}</span>
                </div>

                {/* Status Badge */}
                {task.status === 'pending' && (
                  <div style={{ display: 'flex', gap: '6px', marginBottom: '6px', flexWrap: 'wrap' }}>
                    {isOverdue ? (
                      <span style={{
                        fontSize: '11px', padding: '3px 8px', borderRadius: '999px',
                        background: t.dangerBg, color: t.danger, fontWeight: '700',
                        display: 'inline-flex', alignItems: 'center', gap: '3px'
                      }}>
                        🔴 เกินกำหนด
                      </span>
                    ) : isInProgress ? (
                      <span style={{
                        fontSize: '11px', padding: '3px 8px', borderRadius: '999px',
                        background: t.warningBg, color: t.warning, fontWeight: '700',
                        display: 'inline-flex', alignItems: 'center', gap: '3px'
                      }}>
                        🟡 กำลังทำ
                      </span>
                    ) : (
                      <span style={{
                        fontSize: '11px', padding: '3px 8px', borderRadius: '999px',
                        background: t.accentBg, color: t.accentLight, fontWeight: '700',
                        display: 'inline-flex', alignItems: 'center', gap: '3px'
                      }}>
                        🔵 ยังไม่เริ่ม
                      </span>
                    )}
                  </div>
                )}

                <div style={{ display: 'flex', gap: '6px', marginTop: '4px', flexWrap: 'wrap', alignItems: 'center' }}>
                  <Tag color={getCourseColor(task.subject)} text={task.subject} />
                  <Tag color={t.textMuted} text={`กำหนดส่ง ${task.deadline}`} icon={<Clock size={10} />} />
                  <Tag color={t.accentLight} text={`${task.estimatedTime} ชม.`} icon={<Timer size={10} />} />
                  {task.loggedTime > 0 && (
                    <Tag color={t.accentLight} text={`บันทึกแล้ว ${task.loggedTime.toFixed(1)} ชม.`} icon={<Clock size={10} />} />
                  )}
                  {task.actualTime && (
                    <Tag color={t.success} text={`ใช้จริง ${task.actualTime.toFixed(1)} ชม.`} icon={<CheckCircle2 size={10} />} />
                  )}
                  <div style={{ display: 'flex', gap: '1px' }}>
                    {[...Array(task.difficulty || 3)].map((_, idx) => (
                      <Star key={idx} size={10} fill={t.warning} color={t.warning} />
                    ))}
                  </div>
                </div>

                {/* Reason Badges */}
                {reasons.length > 0 && (
                  <div style={{ marginTop: '8px', display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    {reasons.map((reason, ri) => {
                      const Icon = reason.icon;
                      return (
                        <span key={ri} style={{
                          display: 'inline-flex', alignItems: 'center', gap: '4px',
                          background: reason.color + '20', color: reason.color,
                          fontSize: '11px', padding: '3px 8px', borderRadius: '8px', fontWeight: '600'
                        }}>
                          <Icon size={11} /> {reason.text}
                        </span>
                      );
                    })}
                  </div>
                )}

                {/* Countdown Badge */}
                {task.status === 'pending' && (
                  <div style={{
                    marginTop: '8px', display: 'inline-flex', alignItems: 'center', gap: '4px',
                    background: isOverdue ? t.dangerBg : isUrgent ? t.dangerBg : days <= 3 ? t.warningBg : t.successBg,
                    borderRadius: '8px', padding: '4px 10px',
                  }}>
                    <span style={{
                      fontSize: '13px', fontWeight: '700',
                      color: isOverdue ? t.danger : isUrgent ? t.danger : days <= 3 ? t.warning : t.success
                    }}>
                      {isOverdue ? `เกิน ${Math.abs(days)} วัน` : days === 0 ? 'วันนี้!' : `เหลือ ${days} วัน`}
                    </span>
                  </div>
                )}

                {/* Score Breakdown (Expandable) */}
                {scoreBreakdown && (
                  <div style={{ marginTop: '8px' }}>
                    <button
                      onClick={() => setExpandedScore(expandedScore === task.id ? null : task.id)}
                      style={{
                        background: t.accentBg,
                        border: `1px solid ${t.accent}30`,
                        borderRadius: '8px',
                        padding: '6px 10px',
                        cursor: 'pointer',
                        fontSize: '12px',
                        color: t.accentLight,
                        fontWeight: '600',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        width: '100%'
                      }}
                    >
                      <Lightbulb size={12} />
                      {expandedScore === task.id ? 'ซ่อนคะแนน' : `คะแนนลำดับ: ${scoreBreakdown.total}/100`}
                      <span style={{ marginLeft: 'auto', fontSize: '10px' }}>
                        {expandedScore === task.id ? '▲' : '▼'}
                      </span>
                    </button>

                    {expandedScore === task.id && (
                      <div style={{
                        marginTop: '8px',
                        padding: '10px',
                        background: t.cardLight,
                        borderRadius: '8px',
                        fontSize: '12px'
                      }}>
                        {[scoreBreakdown.dueDate, scoreBreakdown.time, scoreBreakdown.priority, scoreBreakdown.difficulty].map((item, idx) => (
                          <div key={idx} style={{ marginBottom: idx < 3 ? '8px' : 0 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                              <span style={{ color: t.textSec }}>{item.label}</span>
                              <span style={{ color: t.text, fontWeight: '700' }}>{item.score}/{item.max}</span>
                            </div>
                            <div style={{
                              width: '100%',
                              height: '6px',
                              background: t.border,
                              borderRadius: '3px',
                              overflow: 'hidden'
                            }}>
                              <div style={{
                                width: `${(item.score / item.max) * 100}%`,
                                height: '100%',
                                background: t.accent,
                                borderRadius: '3px',
                                transition: 'width 0.3s ease'
                              }} />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {task.notes && (
                  <p style={{ margin: '6px 0 0', fontSize: '12px', color: t.textMuted }}>{task.notes}</p>
                )}
              </div>
            </div>

            {task.status === 'pending' && (
              <div style={{ display: 'flex', gap: '8px', marginTop: '12px', paddingTop: '10px', borderTop: `1px solid ${t.border}` }}>
                <button onClick={() => navigate('/timer', { state: { taskId: task.id } })} style={{
                  flex: 1, padding: '10px', borderRadius: '10px', border: 'none',
                  background: t.accent, color: '#fff', cursor: 'pointer',
                  fontSize: '13px', fontWeight: '700', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px',
                  boxShadow: '0 2px 8px rgba(59,130,246,0.25)'
                }}>
                  <Play size={15} fill="#fff" /> เริ่มทำ
                </button>
                <button onClick={() => setCompleteModal(task)} style={{
                  flex: 1, padding: '10px', borderRadius: '10px', border: `2px solid ${t.success}`,
                  background: t.successBg, color: t.success, cursor: 'pointer',
                  fontSize: '13px', fontWeight: '700', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px'
                }}>
                  <CheckCircle2 size={15} /> ทำเสร็จแล้ว
                </button>
                <button onClick={() => setDeleteModal(task)} style={{
                  padding: '10px 12px', borderRadius: '10px', border: `2px solid ${t.dangerBorder}`,
                  background: t.dangerBg, color: t.danger, cursor: 'pointer',
                  display: 'flex', alignItems: 'center'
                }}>
                  <Trash2 size={15} />
                </button>
              </div>
            )}
          </div>
        );
      })}

      {completeModal && (
        <CompleteModal
          task={completeModal}
          onConfirm={(hours) => { completeTask(completeModal.id, hours); setCompleteModal(null); }}
          onCancel={() => setCompleteModal(null)}
        />
      )}
      {deleteModal && (
        <DeleteModal
          task={deleteModal}
          onConfirm={() => { deleteTask(deleteModal.id); setDeleteModal(null); }}
          onCancel={() => setDeleteModal(null)}
        />
      )}
    </div>
  );
}

function Tag({ color, text, icon }) {
  return (
    <span style={{
      fontSize: '11px', padding: '2px 8px', borderRadius: '999px',
      background: color + '20', color, fontWeight: '600',
      display: 'inline-flex', alignItems: 'center', gap: '3px'
    }}>
      {icon}{text}
    </span>
  );
}
