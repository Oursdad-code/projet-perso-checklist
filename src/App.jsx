import { useState, useEffect, useCallback } from 'react'
import './App.css'

// ── helpers ──────────────────────────────────────────────────────────────────

const toDateKey = (date) => date.toISOString().split('T')[0]

const today = () => toDateKey(new Date())

const uid = () => Math.random().toString(36).slice(2, 10)

const CATEGORIES = [
  { id: 'mindset',       label: 'Mindset',       emoji: '🧠', color: 'var(--mindset)',    dim: 'var(--mindset-dim)'   },
  { id: 'personnel',     label: 'Personnel',     emoji: '💪', color: 'var(--personnel)',  dim: 'var(--personnel-dim)' },
  { id: 'professionnel', label: 'Pro',           emoji: '🎯', color: 'var(--pro)',         dim: 'var(--pro-dim)'       },
]

const DEFAULT_OBJECTIVES = [
  { id: uid(), category: 'mindset',   title: 'Pas d\'alcool',                               active: true },
  { id: uid(), category: 'mindset',   title: 'Pas de contenu négatif (réseaux / séries)',   active: true },
  { id: uid(), category: 'mindset',   title: 'Écrire 5 choses pour lesquelles tu es reconnaissant', active: true },
  { id: uid(), category: 'personnel', title: '4 à 6 œufs par jour',                         active: true },
  { id: uid(), category: 'personnel', title: '100 pompes par jour',                         active: true },
  { id: uid(), category: 'personnel', title: '6 à 7h de sommeil',                           active: true },
  { id: uid(), category: 'personnel', title: '3 à 4 litres d\'eau par jour',                active: true },
  { id: uid(), category: 'personnel', title: 'Bien manger le matin',                        active: true },
  { id: uid(), category: 'personnel', title: '+10 000 pas par jour',                        active: true },
  { id: uid(), category: 'personnel', title: 'Écrire au moins 100 mots par jour',           active: true },
  { id: uid(), category: 'professionnel', title: 'Exemple : lire 20 min par jour',          active: true },
]

// ── storage hook ─────────────────────────────────────────────────────────────

function useStorage() {
  const [objectives, setObjectives] = useState(() => {
    try {
      const saved = localStorage.getItem('objectives')
      return saved ? JSON.parse(saved) : DEFAULT_OBJECTIVES
    } catch { return DEFAULT_OBJECTIVES }
  })

  const [checks, setChecks] = useState(() => {
    try {
      const saved = localStorage.getItem('checks')
      return saved ? JSON.parse(saved) : {}
    } catch { return {} }
  })

  useEffect(() => { localStorage.setItem('objectives', JSON.stringify(objectives)) }, [objectives])
  useEffect(() => { localStorage.setItem('checks', JSON.stringify(checks)) }, [checks])

  const toggle = useCallback((dateKey, objId) => {
    setChecks(prev => ({
      ...prev,
      [dateKey]: {
        ...prev[dateKey],
        [objId]: !prev[dateKey]?.[objId],
      }
    }))
  }, [])

  const addObjective = useCallback((category, title) => {
    setObjectives(prev => [...prev, { id: uid(), category, title, active: true }])
  }, [])

  const removeObjective = useCallback((id) => {
    setObjectives(prev => prev.filter(o => o.id !== id))
    setChecks(prev => {
      const next = { ...prev }
      Object.keys(next).forEach(day => { delete next[day][id] })
      return next
    })
  }, [])

  const streak = useCallback((objId) => {
    let count = 0
    const d = new Date()
    // don't count today in streak (it's in progress)
    d.setDate(d.getDate() - 1)
    while (true) {
      const key = toDateKey(d)
      if (checks[key]?.[objId]) { count++; d.setDate(d.getDate() - 1) }
      else break
    }
    return count
  }, [checks])

  return { objectives, checks, toggle, addObjective, removeObjective, streak }
}

// ── sub-components ────────────────────────────────────────────────────────────

function ProgressRing({ pct, size = 60, stroke = 5, color }) {
  const r = (size - stroke) / 2
  const circ = 2 * Math.PI * r
  const offset = circ - (pct / 100) * circ
  return (
    <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="var(--border)" strokeWidth={stroke} />
      <circle
        cx={size/2} cy={size/2} r={r} fill="none"
        stroke={color} strokeWidth={stroke}
        strokeDasharray={circ} strokeDashoffset={offset}
        strokeLinecap="round"
        style={{ transition: 'stroke-dashoffset 0.5s ease' }}
      />
    </svg>
  )
}

function ObjectiveRow({ obj, checked, onToggle, streakCount, onDelete, catColor }) {
  return (
    <div className={`obj-row ${checked ? 'checked' : ''}`} onClick={onToggle}>
      <div className="obj-check" style={{ borderColor: checked ? catColor : 'var(--border)', background: checked ? catColor : 'transparent' }}>
        {checked && <span className="check-icon">✓</span>}
      </div>
      <span className="obj-title">{obj.title}</span>
      <div className="obj-meta">
        {streakCount > 0 && (
          <span className="streak-badge" title={`${streakCount} jour(s) consécutif(s)`}>
            🔥 {streakCount}
          </span>
        )}
        <button
          className="delete-btn"
          onClick={e => { e.stopPropagation(); onDelete(obj.id) }}
          title="Supprimer"
        >×</button>
      </div>
    </div>
  )
}

function AddModal({ category, onAdd, onClose }) {
  const [value, setValue] = useState('')
  const [selectedCat, setSelectedCat] = useState(category || 'mindset')

  const submit = (e) => {
    e.preventDefault()
    if (value.trim()) { onAdd(selectedCat, value.trim()); onClose() }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <h3>Nouvel objectif</h3>
        <form onSubmit={submit}>
          <div className="modal-cats">
            {CATEGORIES.map(c => (
              <button
                type="button"
                key={c.id}
                className={`cat-pill ${selectedCat === c.id ? 'active' : ''}`}
                style={selectedCat === c.id ? { background: c.color, color: '#fff' } : {}}
                onClick={() => setSelectedCat(c.id)}
              >{c.emoji} {c.label}</button>
            ))}
          </div>
          <input
            autoFocus
            className="modal-input"
            placeholder="Ex : Méditer 10 min par jour…"
            value={value}
            onChange={e => setValue(e.target.value)}
            maxLength={80}
          />
          <div className="modal-actions">
            <button type="button" className="btn-ghost" onClick={onClose}>Annuler</button>
            <button type="submit" className="btn-primary" disabled={!value.trim()}>Ajouter</button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── main app ──────────────────────────────────────────────────────────────────

const DAY_NAMES = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam']
const MONTH_NAMES = ['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre']

export default function App() {
  const [currentDate, setCurrentDate] = useState(new Date())
  const [activeTab, setActiveTab] = useState('mindset')
  const [showModal, setShowModal] = useState(false)
  const { objectives, checks, toggle, addObjective, removeObjective, streak } = useStorage()

  const dateKey = toDateKey(currentDate)
  const isToday = dateKey === today()

  const dayChecks = checks[dateKey] || {}

  const catObjectives = (catId) => objectives.filter(o => o.category === catId)

  const totalForCat = (catId) => catObjectives(catId).length
  const doneForCat = (catId) => catObjectives(catId).filter(o => dayChecks[o.id]).length

  const totalAll = objectives.length
  const doneAll = objectives.filter(o => dayChecks[o.id]).length
  const pct = totalAll ? Math.round((doneAll / totalAll) * 100) : 0

  const activeCat = CATEGORIES.find(c => c.id === activeTab)

  const shiftDay = (delta) => {
    setCurrentDate(d => {
      const next = new Date(d)
      next.setDate(next.getDate() + delta)
      return next
    })
  }

  const formatDate = (d) => {
    const day = DAY_NAMES[d.getDay()]
    const month = MONTH_NAMES[d.getMonth()]
    return `${day} ${d.getDate()} ${month}`
  }

  return (
    <div className="app">
      {/* Header */}
      <header className="header">
        <div className="header-top">
          <span className="app-title">🎯 Objectifs</span>
          <div className="ring-wrap">
            <ProgressRing pct={pct} size={52} stroke={4} color={activeCat.color} />
            <span className="ring-pct" style={{ color: activeCat.color }}>{pct}%</span>
          </div>
        </div>

        {/* Day navigator */}
        <div className="day-nav">
          <button className="nav-btn" onClick={() => shiftDay(-1)}>‹</button>
          <div className="day-label">
            <span className="day-name">{isToday ? "Aujourd'hui" : formatDate(currentDate)}</span>
            {!isToday && <span className="day-sub">{formatDate(currentDate)}</span>}
          </div>
          <button className="nav-btn" onClick={() => shiftDay(1)} disabled={isToday}>›</button>
        </div>

        {/* Global progress bar */}
        <div className="global-bar">
          <div className="global-bar-fill" style={{ width: `${pct}%`, background: activeCat.color }} />
        </div>
        <div className="global-stats">{doneAll}/{totalAll} objectifs accomplis</div>
      </header>

      {/* Category tabs */}
      <div className="tabs">
        {CATEGORIES.map(c => {
          const done = doneForCat(c.id)
          const total = totalForCat(c.id)
          const isActive = activeTab === c.id
          return (
            <button
              key={c.id}
              className={`tab ${isActive ? 'tab-active' : ''}`}
              style={isActive ? { borderColor: c.color, color: c.color } : {}}
              onClick={() => setActiveTab(c.id)}
            >
              <span>{c.emoji} {c.label}</span>
              <span className="tab-count" style={isActive ? { background: c.dim, color: c.color } : {}}>
                {done}/{total}
              </span>
            </button>
          )
        })}
      </div>

      {/* Objectives list */}
      <main className="main">
        <div className="obj-list">
          {catObjectives(activeTab).length === 0 && (
            <div className="empty-state">
              <span>Aucun objectif pour cette catégorie.</span>
              <span>Ajoute le premier ! 👇</span>
            </div>
          )}
          {catObjectives(activeTab).map(obj => (
            <ObjectiveRow
              key={obj.id}
              obj={obj}
              checked={!!dayChecks[obj.id]}
              onToggle={() => toggle(dateKey, obj.id)}
              streakCount={streak(obj.id)}
              onDelete={removeObjective}
              catColor={activeCat.color}
            />
          ))}
        </div>

        <button className="add-btn" style={{ borderColor: activeCat.color, color: activeCat.color }} onClick={() => setShowModal(true)}>
          + Ajouter un objectif
        </button>
      </main>

      {/* Footer motivation */}
      {pct === 100 && (
        <div className="congrats">
          🏆 Journée parfaite ! Incroyable travail !
        </div>
      )}

      {showModal && (
        <AddModal
          category={activeTab}
          onAdd={addObjective}
          onClose={() => setShowModal(false)}
        />
      )}
    </div>
  )
}
