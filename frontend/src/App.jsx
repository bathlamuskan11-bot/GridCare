
import { useEffect, useMemo, useState } from 'react'
import {
  Activity, AlertTriangle, Bell, Building2, ChevronDown, ChevronRight,
  CircleHelp, Database, FlaskConical, LayoutDashboard, Menu, RefreshCw,
  Search, Settings, ShieldAlert, Wrench, X, Zap, ArrowUpRight, Clock3,
} from 'lucide-react'

import {
  getAssets,
  getRiskPriorities,
  getMaintenancePlans,
} from './services/api'

import AssetInventory from './pages/AssetInventory'
import AssetHealth from './pages/AssetHealth'
import Diagnostics from './pages/Diagnostics'
import RiskPrioritization from './pages/RiskPrioritization'
import MaintenancePlanner from './pages/MaintenancePlanner'
import Substations from './pages/Substations'

const navigation = [
  {
    section: 'WORKSPACE',
    items: [
      { name: 'Overview', icon: LayoutDashboard, hint: '01' },
      { name: 'Asset Inventory', icon: Database, hint: '02' },
      { name: 'Asset Health', icon: Activity, hint: '03' },
    ],
  },
  {
    section: 'OPERATIONS',
    items: [
      { name: 'Risk Prioritization', icon: ShieldAlert, hint: '04' },
      { name: 'Maintenance Planner', icon: Wrench, hint: '05' },
      { name: 'Diagnostics & Evidence', icon: FlaskConical, hint: '06' },
      { name: 'Substations', icon: Building2, hint: '07' },
    ],
  },
]

const riskLevel = (score) =>
  score >= 17 ? 'Critical' :
  score >= 10 ? 'High' :
  score >= 5 ? 'Moderate' : 'Low'

const levelClass = {
  Critical: 'critical',
  High: 'high',
  Moderate: 'moderate',
  Low: 'low',
}

const conditionClass = {
  Good: 'good',
  Fair: 'fair',
  Poor: 'poor',
  Critical: 'critical',
  Unknown: 'unknown',
}

function StatusPill({ children, tone = 'neutral' }) {
  return (
    <span className={`gc-pill ${tone}`}>
      <i />
      {children}
    </span>
  )
}

function MetricCard({ label, value, note, icon: Icon, tone, index }) {
  return (
    <article
      className={`gc-metric metric-${tone}`}
      style={{ '--delay': `${index * 75}ms` }}
    >
      <div className="gc-metric-top">
        <span>{label}</span>
        <span className="gc-metric-icon">
          <Icon size={18} />
        </span>
      </div>

      <div className="gc-metric-value">{value}</div>

      <div className="gc-metric-foot">
        <span>{note}</span>
        <span className="gc-metric-spark">
          <i /><i /><i /><i /><i /><i /><i />
        </span>
      </div>
    </article>
  )
}

function PulseLine() {
  return (
    <svg
      className="gc-pulse-svg"
      viewBox="0 0 600 90"
      preserveAspectRatio="none"
      aria-label="Decorative grid pulse"
    >
      <defs>
        <linearGradient id="pulseGradient" x1="0" x2="1">
          <stop offset="0" stopColor="#2dd4bf" stopOpacity=".15" />
          <stop offset=".48" stopColor="#2dd4bf" />
          <stop offset="1" stopColor="#38bdf8" stopOpacity=".4" />
        </linearGradient>
      </defs>

      <path
        className="gc-pulse-glow"
        d="M0 45 H110 L125 45 L137 12 L153 78 L166 45 H290 L305 45 L317 16 L333 74 L346 45 H470 L485 45 L497 10 L513 80 L526 45 H600"
      />

      <path
        className="gc-pulse-line"
        d="M0 45 H110 L125 45 L137 12 L153 78 L166 45 H290 L305 45 L317 16 L333 74 L346 45 H470 L485 45 L497 10 L513 80 L526 45 H600"
      />
    </svg>
  )
}

function InfoIcon() {
  return <CircleHelp size={17} />
}

function Overview() {
  const [assets, setAssets] = useState([])
  const [risks, setRisks] = useState([])
  const [plans, setPlans] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')

  const fetchDashboardData = async (quiet = false) => {
    try {
      quiet ? setRefreshing(true) : setLoading(true)
      setError('')

      const [assetData, riskData, planData] = await Promise.all([
        getAssets(),
        getRiskPriorities(),
        getMaintenancePlans(),
      ])

      setAssets(Array.isArray(assetData) ? assetData : [])
      setRisks(Array.isArray(riskData) ? riskData : [])
      setPlans(Array.isArray(planData) ? planData : [])
    } catch (err) {
      console.error('Dashboard error:', err)

      setError(
        err.response?.data?.detail ||
        'Unable to load dashboard data. Check that the GridCare API is running.'
      )
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    fetchDashboardData()
  }, [])

  const goodAssets = assets.filter(
    (asset) => asset.condition === 'Good'
  ).length

  const assessedAssets = new Set(
    risks.map((risk) => risk.asset_id)
  ).size

  const openMaintenance = plans.filter(
    (plan) => !['Completed', 'Cancelled'].includes(plan.status)
  ).length

  const conditionCounts = useMemo(() => ({
    Good: assets.filter(a => a.condition === 'Good').length,
    Fair: assets.filter(a => a.condition === 'Fair').length,
    Poor: assets.filter(a => a.condition === 'Poor').length,
    Critical: assets.filter(a => a.condition === 'Critical').length,
    Unknown: assets.filter(
      a => !a.condition || a.condition === 'Unknown'
    ).length,
  }), [assets])

  const topRisks = [...risks]
    .sort((a, b) => (b.risk_index || 0) - (a.risk_index || 0))
    .slice(0, 4)

  const highestRisk = topRisks[0]

  const ticker = [
    `${assets.length} REGISTERED ASSETS`,
    `${risks.length} RISK ASSESSMENTS`,
    `${openMaintenance} OPEN MAINTENANCE PLANS`,
    `${conditionCounts.Poor + conditionCounts.Critical} ASSETS REQUIRE ATTENTION`,
    'GRIDCARE ASSET INTELLIGENCE',
  ]

  if (loading) {
    return (
      <div className="gc-loading">
        <span className="gc-loader" />
        <p>Synchronising operational data</p>
        <small>Connecting to GridCare API</small>
      </div>
    )
  }

  return (
    <div className="gc-overview">

      {/* HERO SECTION */}
      <section className="gc-hero">
        <div className="gc-hero-copy">
          <div className="gc-eyebrow">
            <span className="gc-eyebrow-mark" />
            OPERATIONAL OVERVIEW
          </div>

          <h1>
            Welcome to <span>GridCare</span>
          </h1>

          <div className="gc-terminal-line">
            <b>&gt;</b>
            <span className="gc-typewriter">
              monitoring {assets.length} registered assets
            </span>
            <i />
          </div>

          <p>
            Your central workspace for electrical asset intelligence,
            condition monitoring and maintenance decisions.
          </p>
        </div>

        <div className="gc-pulse-card">
          <div className="gc-pulse-head">
            <div>
              <span className="gc-micro-label">GRID PULSE</span>
              <small>
                <span className="gc-live-dot" />
                LIVE DATA STREAM
              </small>
            </div>

            <button
              className="gc-refresh-btn"
              onClick={() => fetchDashboardData(true)}
              disabled={refreshing}
            >
              <RefreshCw
                size={14}
                className={refreshing ? 'gc-spin' : ''}
              />
              {refreshing ? 'Refreshing' : 'Refresh data'}
            </button>
          </div>

          <PulseLine />

          <div className="gc-pulse-foot">
            <span>ASSET TELEMETRY</span>
            <span>API CONNECTED · {risks.length} RISK RECORDS</span>
          </div>
        </div>
      </section>

      {/* OPERATIONAL TICKER */}
      <div
        className="gc-ticker"
        aria-label="Operational information ticker"
      >
        <div className="gc-ticker-track">
          {[...ticker, ...ticker].map((item, index) => (
            <span key={`${item}-${index}`}>
              <b>▸</b>
              {item}
            </span>
          ))}
        </div>
      </div>

      {error && (
        <div className="gc-error">
          <AlertTriangle size={17} />
          <span>{error}</span>
          <button onClick={() => fetchDashboardData()}>
            Retry
          </button>
        </div>
      )}

      {/* KPI CARDS */}
      <section className="gc-metrics-grid">
        <MetricCard
          label="Registered assets"
          value={assets.length}
          note="Electrical equipment records"
          icon={Database}
          tone="cyan"
          index={0}
        />

        <MetricCard
          label="Good condition"
          value={goodAssets}
          note="Currently marked as Good"
          icon={Activity}
          tone="green"
          index={1}
        />

        <MetricCard
          label="Assessed assets"
          value={assessedAssets}
          note="Assets with risk assessments"
          icon={ShieldAlert}
          tone="violet"
          index={2}
        />

        <MetricCard
          label="Open maintenance"
          value={openMaintenance}
          note="Plans awaiting completion"
          icon={Wrench}
          tone="amber"
          index={3}
        />
      </section>

      {/* CONDITION AND RISK PANELS */}
      <section className="gc-dashboard-grid">

        <article className="gc-panel gc-condition-panel">
          <div className="gc-panel-heading">
            <div>
              <span className="gc-kicker">ASSET INTELLIGENCE</span>
              <h2>Asset condition</h2>
              <p>Distribution of recorded equipment conditions</p>
            </div>

            <span className="gc-heading-icon">
              <Activity size={19} />
            </span>
          </div>

          <div className="gc-condition-list">
            {Object.entries(conditionCounts).map(([condition, count]) => {
              const pct = assets.length
                ? (count / assets.length) * 100
                : 0

              return (
                <div className="gc-condition-row" key={condition}>
                  <div className="gc-condition-meta">
                    <StatusPill
                      tone={conditionClass[condition] || 'unknown'}
                    >
                      {condition}
                    </StatusPill>

                    <span>
                      <b>{count}</b> assets
                      <em>{Math.round(pct)}%</em>
                    </span>
                  </div>

                  <div className="gc-progress">
                    <i
                      className={`bar-${condition.toLowerCase()}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>

          <div className="gc-panel-note">
            <InfoIcon />
            <span>
              Based on {assets.length} registered assets.
              Unrecorded conditions remain classified as Unknown.
            </span>
          </div>
        </article>

        <article className="gc-panel gc-risk-panel">
          <div className="gc-panel-heading">
            <div>
              <span className="gc-kicker">DECISION SUPPORT</span>
              <h2>Highest risk assessments</h2>
              <p>Ranked by ordinal screening index</p>
            </div>

            <span className="gc-heading-icon amber">
              <AlertTriangle size={19} />
            </span>
          </div>

          {highestRisk ? (
            <div className="gc-feature-risk">
              <div className="gc-risk-score">
                {highestRisk.risk_index}
                <small>/25</small>
              </div>

              <StatusPill
                tone={levelClass[riskLevel(highestRisk.risk_index)]}
              >
                {highestRisk.risk_level ||
                  riskLevel(highestRisk.risk_index)}
              </StatusPill>

              <h3>
                {highestRisk.failure_mode || 'Risk assessment'}
              </h3>

              <p>
                {assets.find(a => a.id === highestRisk.asset_id)?.asset_code ||
                  `Asset ${highestRisk.asset_id}`}
                <span>·</span>
                {highestRisk.data_confidence || 'Unknown'} confidence
              </p>

              <div
                className="gc-score-track"
                aria-label={`Risk score ${highestRisk.risk_index} out of 25`}
              >
                {Array.from({ length: 25 }, (_, index) => (
                  <i
                    key={index}
                    className={
                      index < highestRisk.risk_index ? 'filled' : ''
                    }
                  />
                ))}
              </div>
            </div>
          ) : (
            <div className="gc-empty">
              <ShieldAlert size={27} />
              <span>No risk assessments recorded.</span>
            </div>
          )}

          <div className="gc-risk-list">
            {topRisks.slice(0, 3).map((risk, index) => (
              <div className="gc-risk-mini" key={risk.id}>
                <span className="gc-risk-rank">
                  0{index + 1}
                </span>

                <span className="gc-risk-mini-name">
                  {risk.failure_mode}
                </span>

                <b>
                  {risk.risk_index}
                  <small>/25</small>
                </b>
              </div>
            ))}
          </div>
        </article>
      </section>

      {/* ASSET REGISTER TABLE */}
      <section className="gc-panel gc-register-panel">
        <div className="gc-panel-heading gc-register-heading">
          <div>
            <span className="gc-kicker">EQUIPMENT REGISTER</span>
            <h2>Registered assets</h2>
            <p>
              Overview of your electrical equipment inventory
            </p>
          </div>

          <span className="gc-record-count">
            {assets.length} TOTAL RECORDS
          </span>
        </div>

        <div className="gc-table-wrap">
          <table className="gc-table">
            <thead>
              <tr>
                <th>Asset</th>
                <th>Type</th>
                <th>Manufacturer</th>
                <th>Condition</th>
                <th>Criticality</th>
              </tr>
            </thead>

            <tbody>
              {assets.slice(0, 8).map(asset => (
                <tr key={asset.id}>
                  <td>
                    <b>{asset.asset_code}</b>
                    <small>{asset.name}</small>
                  </td>

                  <td>{asset.asset_type || '—'}</td>
                  <td>{asset.manufacturer || '—'}</td>

                  <td>
                    <StatusPill
                      tone={conditionClass[asset.condition] || 'unknown'}
                    >
                      {asset.condition || 'Unknown'}
                    </StatusPill>
                  </td>

                  <td>{asset.criticality || '—'}</td>
                </tr>
              ))}

              {assets.length === 0 && (
                <tr>
                  <td colSpan="5" className="gc-table-empty">
                    No assets registered yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="gc-table-footer">
          SHOWING {Math.min(assets.length, 8)} OF {assets.length} REGISTERED ASSETS
          <span>DATA SOURCE · GRIDCARE API</span>
        </div>
      </section>

      {/* RISK METHODOLOGY NOTE */}
      <div className="gc-method-note">
        <span><InfoIcon /></span>

        <div>
          <b>Understanding GridCare risk scores</b>

          <p>
            Risk indices are ordinal screening values calculated from
            likelihood and consequence ratings. They are not statistical
            failure probabilities. Synthetic demonstration records and
            low-confidence assessments require engineering validation.
          </p>
        </div>
      </div>

    </div>
  )
}

export default function App() {
  const [activePage, setActivePage] = useState('Overview')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [clock, setClock] = useState(() => new Date())

  useEffect(() => {
    const id = setInterval(() => setClock(new Date()), 30000)
    return () => clearInterval(id)
  }, [])

  const filteredNavigation = useMemo(
    () =>
      navigation
        .map(group => ({
          ...group,
          items: group.items.filter(item =>
            item.name.toLowerCase().includes(query.toLowerCase())
          ),
        }))
        .filter(group => group.items.length),
    [query]
  )

  const renderPage = () => {
    switch (activePage) {
      case 'Overview':
        return <Overview />

      case 'Asset Inventory':
        return <AssetInventory />

      case 'Asset Health':
        return <AssetHealth />

      case 'Risk Prioritization':
        return <RiskPrioritization />

      case 'Maintenance Planner':
        return <MaintenancePlanner />

      case 'Diagnostics & Evidence':
        return <Diagnostics />

      case 'Substations':
        return <Substations />

      case 'Settings':
        return (
          <div className="gc-panel gc-placeholder">
            <Settings size={28} />
            <h2>Workspace settings</h2>
            <p>
              Configuration options will be available here as the
              platform evolves.
            </p>
          </div>
        )

      default:
        return <Overview />
    }
  }

  return (
    <div className="gc-app">

      {sidebarOpen && (
        <button
          aria-label="Close navigation"
          className="gc-backdrop"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* SIDEBAR */}
      <aside className={`gc-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="gc-brand">
          <div className="gc-brand-mark">
            <Zap size={22} />
          </div>

          <div>
            <strong>GridCare<span>.</span></strong>
            <small>ASSET INTELLIGENCE</small>
          </div>

          <button
            className="gc-mobile-close"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={18} />
          </button>
        </div>

        <div className="gc-workspace">
          <span className="gc-workspace-icon">
            <Building2 size={15} />
          </span>

          <span>
            <b>Utility workspace</b>
            <small>Enterprise environment</small>
          </span>

          <ChevronDown size={14} />
        </div>

        <nav className="gc-navigation">
          {navigation.map(group => (
            <div className="gc-nav-group" key={group.section}>
              <div className="gc-nav-label">{group.section}</div>

              {group.items.map(item => {
                const Icon = item.icon
                const active = activePage === item.name

                return (
                  <button
                    key={item.name}
                    onClick={() => {
                      setActivePage(item.name)
                      setSidebarOpen(false)
                    }}
                    className={`gc-nav-item ${active ? 'active' : ''}`}
                  >
                    <Icon size={17} />
                    <span>{item.name}</span>
                    <small>{item.hint}</small>
                    {active && <i />}
                  </button>
                )
              })}
            </div>
          ))}
        </nav>

        <div className="gc-sidebar-bottom">
          <div className="gc-support-card">
            <span><CircleHelp size={17} /></span>
            <div>
              <b>Need assistance?</b>
              <small>GridCare workspace support</small>
            </div>
            <ArrowUpRight size={14} />
          </div>

          <div className="gc-user-card">
            <div className="gc-avatar">GC</div>

            <div>
              <b>GridCare Admin</b>
              <small>Administrator</small>
            </div>

            <button aria-label="User options">
              <Settings size={16} />
            </button>
          </div>

          <div className="gc-sidebar-foot">
            GRIDCARE PLATFORM
            <span>V1.0.0</span>
          </div>
        </div>
      </aside>

      {/* MAIN APPLICATION */}
      <div className="gc-main">

        {/* TOP BAR */}
        <header className="gc-topbar">
          <div className="gc-topbar-left">
            <button
              className="gc-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={20} />
            </button>

            <div className="gc-breadcrumb">
              <span>GRIDCARE</span>
              <ChevronRight size={13} />
              <b>{activePage.toUpperCase()}</b>
            </div>
          </div>

          <div className="gc-topbar-right">
            <div className="gc-system-status">
              <span className="gc-live-dot" />
              <span>WORKSPACE LIVE</span>
            </div>

            <div className="gc-topbar-divider" />

            <span className="gc-clock">
              <Clock3 size={14} />
              {clock.toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </span>

            <button
              className="gc-icon-btn"
              aria-label="Search"
              onClick={() => setSearchOpen(value => !value)}
            >
              <Search size={17} />
            </button>

            <button
              className="gc-icon-btn"
              aria-label="Notifications"
            >
              <Bell size={17} />
              <i />
            </button>

            <div className="gc-profile">
              <div className="gc-avatar">M</div>

              <div>
                <b>GridCare Admin</b>
                <small>Administrator</small>
              </div>

              <ChevronDown size={14} />
            </div>
          </div>
        </header>

        {/* SEARCH */}
        {searchOpen && (
          <div className="gc-search-pop">
            <Search size={17} />

            <input
              autoFocus
              placeholder="Search workspace modules..."
              value={query}
              onChange={event => setQuery(event.target.value)}
            />

            <button
              onClick={() => {
                setSearchOpen(false)
                setQuery('')
              }}
            >
              <X size={16} />
            </button>

            <div className="gc-search-results">
              {filteredNavigation.flatMap(group => group.items).map(item => (
                <button
                  key={item.name}
                  onClick={() => {
                    setActivePage(item.name)
                    setSearchOpen(false)
                    setQuery('')
                  }}
                >
                  {item.name}
                  <ArrowUpRight size={14} />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* PAGE CONTENT */}
        <main className="gc-content">
          <div className="gc-page-container">
            {renderPage()}
          </div>
        </main>

        {/* FOOTER */}
        <footer className="gc-footer">
          <span>
            © {new Date().getFullYear()} GRIDCARE · ELECTRICAL ASSET INTELLIGENCE
          </span>

          <span>
            <i />
            SYSTEM OPERATIONAL
            <b>·</b>
            {clock.toLocaleDateString([], {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
            }).toUpperCase()}
          </span>
        </footer>

      </div>
    </div>
  )
}
