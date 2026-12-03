import { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Star, Plus, Trash2, User, MessageCircle, Clock, Smile, X, CheckCircle2 } from 'lucide-react';

const ratingCategories = [
  { key: 'accessibility', label: 'เข้าถึงง่าย', icon: User, desc: 'หาตัวได้ง่าย มี office hours ชัดเจน' },
  { key: 'responseSpeed', label: 'ตอบเร็ว', icon: Clock, desc: 'ตอบ Line/Email ได้เร็ว' },
  { key: 'teaching', label: 'สอนเข้าใจ', icon: MessageCircle, desc: 'อธิบายได้ชัดเจน เข้าใจง่าย' },
  { key: 'friendliness', label: 'ใจดี', icon: Smile, desc: 'เป็นกันเอง ผ่อนปรน' },
];

function StarRating({ value, onChange }) {
  const [hover, setHover] = useState(0);
  return (
    <div style={{ display: 'flex', gap: '4px' }}>
      {[1, 2, 3, 4, 5].map(i => (
        <button key={i}
          onClick={() => onChange(i)}
          onMouseEnter={() => setHover(i)}
          onMouseLeave={() => setHover(0)}
          style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '2px' }}
        >
          <Star size={22}
            fill={(hover || value) >= i ? '#f57c00' : 'none'}
            color={(hover || value) >= i ? '#f57c00' : '#ddd'}
            strokeWidth={1.5}
          />
        </button>
      ))}
    </div>
  );
}

function AddTeacherModal({ courses, onSave, onClose }) {
  const [form, setForm] = useState({
    name: '', courseCode: courses[0]?.code || '',
    officeHours: '',
    ratings: { accessibility: 0, responseSpeed: 0, teaching: 0, friendliness: 0 },
    notes: ''
  });

  const set = (key, val) => setForm(prev => ({ ...prev, [key]: val }));
  const setRating = (key, val) => setForm(prev => ({
    ...prev, ratings: { ...prev.ratings, [key]: val }
  }));

  const avgScore = () => {
    const vals = Object.values(form.ratings).filter(v => v > 0);
    if (vals.length === 0) return 0;
    return (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1);
  };

  return (
    <>
      <div onClick={onClose} style={{
        position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
        zIndex: 200, backdropFilter: 'blur(2px)'
      }} />
      <div style={{
        position: 'fixed', bottom: 0, left: '50%', transform: 'translateX(-50%)',
        width: '100%', maxWidth: '430px',
        background: '#fff', borderRadius: '24px 24px 0 0',
        padding: '20px 20px 40px', zIndex: 201,
        maxHeight: '85vh', overflowY: 'auto'
      }}>
        <div style={{ width: '40px', height: '4px', borderRadius: '2px', background: '#e0e0e0', margin: '0 auto 16px' }} />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h3 style={{ fontSize: '17px', fontWeight: '800', color: '#3d2c1e', margin: 0 }}>เพิ่มข้อมูลอาจารย์</h3>
          <button onClick={onClose} style={{ background: '#f5f5f5', border: 'none', borderRadius: '50%', width: '32px', height: '32px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <X size={16} />
          </button>
        </div>

        <Section label="ชื่ออาจารย์">
          <input value={form.name} onChange={e => set('name', e.target.value)}
            placeholder="อ.สมชาย..." style={inputStyle} />
        </Section>

        <Section label="วิชาที่สอน">
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {courses.map(c => (
              <button key={c.code} onClick={() => set('courseCode', c.code)} style={{
                padding: '7px 14px', borderRadius: '999px', border: '2px solid',
                borderColor: form.courseCode === c.code ? c.color : '#e0e0e0',
                background: form.courseCode === c.code ? c.color : '#fafafa',
                color: form.courseCode === c.code ? '#fff' : '#555',
                cursor: 'pointer', fontSize: '13px', fontWeight: '600'
              }}>{c.code}</button>
            ))}
          </div>
        </Section>

        <Section label="วัน/เวลา Office Hours">
          <input value={form.officeHours} onChange={e => set('officeHours', e.target.value)}
            placeholder="เช่น จันทร์ 13:00-15:00 ห้อง 301" style={inputStyle} />
        </Section>

        <Section label="ให้คะแนนอาจารย์">
          {ratingCategories.map(({ key, label, icon: Icon, desc }) => (
            <div key={key} style={{ marginBottom: '14px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Icon size={14} color="#8B6914" />
                  <span style={{ fontSize: '13px', fontWeight: '700', color: '#3d2c1e' }}>{label}</span>
                </div>
                <span style={{ fontSize: '11px', color: '#aaa' }}>{desc}</span>
              </div>
              <StarRating value={form.ratings[key]} onChange={v => setRating(key, v)} />
            </div>
          ))}
          {avgScore() > 0 && (
            <div style={{ background: '#f5ede0', borderRadius: '10px', padding: '10px 14px', display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '13px', color: '#8B6914' }}>คะแนนเฉลี่ยรวม</span>
              <span style={{ fontSize: '15px', fontWeight: '800', color: '#8B6914' }}>{avgScore()} / 5</span>
            </div>
          )}
        </Section>

        <Section label="หมายเหตุ">
          <textarea value={form.notes} onChange={e => set('notes', e.target.value)}
            placeholder="เช่น ชอบให้ส่งงานก่อนเวลา, ไม่รับนักศึกษาหลัง 4 โมง..."
            rows={3} style={{ ...inputStyle, resize: 'none' }} />
        </Section>

        <button onClick={() => form.name.trim() && onSave(form)} style={{
          width: '100%', padding: '14px', borderRadius: '14px', border: 'none',
          background: form.name.trim() ? 'linear-gradient(135deg, #8B6914, #c4922a)' : '#e0e0e0',
          color: '#fff', fontSize: '15px', fontWeight: '700',
          cursor: form.name.trim() ? 'pointer' : 'not-allowed',
        }}>บันทึก</button>
      </div>
    </>
  );
}

export default function TeacherRating() {
  const { teachers, addTeacher, deleteTeacher, courses } = useApp();
  const [showAdd, setShowAdd] = useState(false);
  const [expanded, setExpanded] = useState(null);

  const getAccessLabel = (score) => {
    if (score >= 4) return { label: 'เข้าถึงง่ายมาก', color: '#388e3c' };
    if (score >= 3) return { label: 'เข้าถึงได้ปานกลาง', color: '#f57c00' };
    if (score > 0) return { label: 'เข้าถึงยาก', color: '#e53935' };
    return { label: 'ยังไม่มีข้อมูล', color: '#aaa' };
  };

  const avgRating = (ratings) => {
    const vals = Object.values(ratings).filter(v => v > 0);
    if (vals.length === 0) return 0;
    return (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1);
  };

  const getCourseColor = (code) => courses.find(c => c.code === code)?.color || '#8B6914';

  return (
    <div style={{ padding: '20px 16px 100px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
        <h1 style={{ fontSize: '20px', fontWeight: '700', color: '#3d2c1e', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
          <User size={22} color="#8B6914" /> คะแนนอาจารย์
        </h1>
        <button onClick={() => setShowAdd(true)} style={{
          display: 'flex', alignItems: 'center', gap: '5px',
          background: '#f5ede0', border: 'none', borderRadius: '999px',
          padding: '7px 14px', cursor: 'pointer', color: '#8B6914', fontWeight: '700', fontSize: '13px'
        }}>
          <Plus size={14} /> เพิ่มอาจารย์
        </button>
      </div>
      <p style={{ color: '#999', fontSize: '13px', marginBottom: '20px' }}>
        วัดความสะดวกในการขอความช่วยเหลือจากอาจารย์
      </p>

      {teachers.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 20px', color: '#ccc' }}>
          <User size={48} style={{ marginBottom: '12px' }} />
          <p style={{ fontSize: '16px', fontWeight: '600' }}>ยังไม่มีข้อมูลอาจารย์</p>
          <p style={{ fontSize: '13px', marginTop: '8px' }}>กด "เพิ่มอาจารย์" เพื่อเริ่มต้น</p>
        </div>
      ) : teachers.map(teacher => {
        const avg = avgRating(teacher.ratings);
        const access = getAccessLabel(teacher.ratings.accessibility);
        const isExpanded = expanded === teacher.id;

        return (
          <div key={teacher.id} style={{
            background: '#fff', border: '1.5px solid #e8e0d5',
            borderRadius: '14px', marginBottom: '10px', overflow: 'hidden'
          }}>
            <div style={{ padding: '14px', cursor: 'pointer' }}
              onClick={() => setExpanded(isExpanded ? null : teacher.id)}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                    <div style={{
                      width: '36px', height: '36px', borderRadius: '50%',
                      background: getCourseColor(teacher.courseCode),
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      color: '#fff', fontWeight: '800', fontSize: '14px'
                    }}>
                      {teacher.name.charAt(0)}
                    </div>
                    <div>
                      <p style={{ margin: 0, fontWeight: '700', fontSize: '15px', color: '#3d2c1e' }}>{teacher.name}</p>
                      <span style={{
                        background: getCourseColor(teacher.courseCode) + '20',
                        color: getCourseColor(teacher.courseCode),
                        fontSize: '11px', padding: '1px 8px', borderRadius: '999px', fontWeight: '600'
                      }}>{teacher.courseCode}</span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                    <span style={{
                      background: access.color + '15', color: access.color,
                      fontSize: '11px', padding: '3px 8px', borderRadius: '999px', fontWeight: '600'
                    }}>{access.label}</span>
                    {avg > 0 && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                        <Star size={12} fill="#f57c00" color="#f57c00" />
                        <span style={{ fontSize: '13px', fontWeight: '700', color: '#3d2c1e' }}>{avg}</span>
                      </div>
                    )}
                  </div>
                </div>
                <span style={{ color: '#aaa', fontSize: '16px' }}>{isExpanded ? '▲' : '▼'}</span>
              </div>
            </div>

            {isExpanded && (
              <div style={{ padding: '0 14px 14px', borderTop: '1px solid #f0e8d8' }}>
                <div style={{ paddingTop: '12px' }}>
                  {teacher.officeHours && (
                    <div style={{ background: '#f5ede0', borderRadius: '8px', padding: '8px 12px', marginBottom: '12px', fontSize: '13px', color: '#8B6914' }}>
                      <Clock size={12} style={{ marginRight: '6px' }} />
                      <strong>Office Hours:</strong> {teacher.officeHours}
                    </div>
                  )}

                  {ratingCategories.map(({ key, label, icon: Icon }) => (
                    <div key={key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Icon size={13} color="#888" />
                        <span style={{ fontSize: '13px', color: '#555' }}>{label}</span>
                      </div>
                      <div style={{ display: 'flex', gap: '2px' }}>
                        {[1,2,3,4,5].map(i => (
                          <Star key={i} size={14}
                            fill={i <= teacher.ratings[key] ? '#f57c00' : 'none'}
                            color={i <= teacher.ratings[key] ? '#f57c00' : '#ddd'}
                            strokeWidth={1.5}
                          />
                        ))}
                      </div>
                    </div>
                  ))}

                  {teacher.notes && (
                    <div style={{ background: '#fafafa', borderRadius: '8px', padding: '10px 12px', marginTop: '8px', fontSize: '13px', color: '#666', borderLeft: '3px solid #e0d5c5' }}>
                      {teacher.notes}
                    </div>
                  )}

                  <button onClick={() => deleteTeacher(teacher.id)} style={{
                    marginTop: '12px', width: '100%', padding: '9px', borderRadius: '10px',
                    border: 'none', background: '#ffebee', color: '#e53935',
                    cursor: 'pointer', fontWeight: '600', fontSize: '13px',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px'
                  }}>
                    <Trash2 size={14} /> ลบข้อมูล
                  </button>
                </div>
              </div>
            )}
          </div>
        );
      })}

      {showAdd && (
        <AddTeacherModal
          courses={courses}
          onSave={(data) => { addTeacher(data); setShowAdd(false); }}
          onClose={() => setShowAdd(false)}
        />
      )}
    </div>
  );
}

function Section({ label, children }) {
  return (
    <div style={{ marginBottom: '18px' }}>
      <label style={{ fontSize: '13px', fontWeight: '700', color: '#8B6914', display: 'block', marginBottom: '8px' }}>
        {label}
      </label>
      {children}
    </div>
  );
}

const inputStyle = {
  width: '100%', padding: '11px 12px', borderRadius: '10px',
  border: '1.5px solid #e0d5c5', fontSize: '14px',
  background: '#fafafa', outline: 'none', boxSizing: 'border-box',
  color: '#3d2c1e', fontFamily: 'inherit'
};
