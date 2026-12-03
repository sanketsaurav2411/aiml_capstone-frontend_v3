import { useState } from 'react'
import { Link } from 'react-router-dom'
import ThemeToggle from '../components/ThemeToggle'

const presets = [
  {
    name: 'Smartphones (HS 8517.12)',
    route: 'US [JFK] ──► IN [BOM]',
    usd: 899,
    fxRate: 86.5,
    bcdRate: 0.20,
    swsRate: 0.10,
    igstRate: 0.18,
    freight: 4500,
  },
  {
    name: 'Industrial Robotics (HS 8479.50)',
    route: 'DE [FRA] ──► IN [MAA]',
    usd: 12500,
    fxRate: 86.5,
    bcdRate: 0.075,
    swsRate: 0.10,
    igstRate: 0.18,
    freight: 28000,
  },
  {
    name: 'Biotech Reagents (HS 3822.00)',
    route: 'JP [HND] ──► IN [DEL]',
    usd: 2400,
    fxRate: 86.5,
    bcdRate: 0.10,
    swsRate: 0.10,
    igstRate: 0.12,
    freight: 8500,
  },
]

const architectureTiers = [
  {
    title: 'Disambiguation Agent',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
      </svg>
    ),
    description:
      'Invoices often omit critical technical details. The Disambiguation Agent detects missing parameters (material %, weave type, cellular transceiver, voltage) and prompts with targeted options before assigning a code.',
  },
  {
    title: 'Hierarchical RAG Pipeline',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
        <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
      </svg>
    ),
    description:
      'Indexes CBIC Schedules across 21 Sections and 98 Chapters. Traverses Section → Chapter (2-digit) → Heading (4-digit) → Subheading (6-digit) → National Tariff Item (8-digit).',
  },
  {
    title: 'GRI Legal Reasoning Agent',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z" />
        <path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z" />
        <path d="M7 21h10" />
        <path d="M12 3v18" />
        <path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2" />
      </svg>
    ),
    description:
      'Executes sequential tests under the General Rules of Interpretation (GRIs 1–6). Applies GRI 3(b) Essential Character for composite hampers and cites binding CAAR and CESTAT precedents.',
  },
]

const benchmarkRows = [
  {
    capability: '8-Digit Tariff Item Accuracy',
    standard: '64.2%',
    tariffFlow: '93.8% (+29.6% gain)',
  },
  {
    capability: 'Composite Goods Handling',
    standard: 'Fails on mixture goods',
    tariffFlow: 'Resolved via GRI 3(b) Essential Character',
  },
  {
    capability: 'Chapter Exclusionary Notes',
    standard: 'Ignored by text similarity',
    tariffFlow: 'Strictly enforced before heading selection',
  },
  {
    capability: 'Precedent Citation',
    standard: 'Hallucinates unverified rules',
    tariffFlow: 'Cites confirmed CAAR & CESTAT rulings',
  },
]

function HomePage({ isLoggedIn }) {
  const [selectedPreset, setSelectedPreset] = useState(0)
  const current = presets[selectedPreset]

  // Real-world trade duty calculation
  const assessableValueInr = Math.round(current.usd * current.fxRate)
  const bcd = Math.round(assessableValueInr * current.bcdRate)
  const sws = Math.round(bcd * current.swsRate)
  const subtotalBeforeIgst = assessableValueInr + bcd + sws
  const igst = Math.round(subtotalBeforeIgst * current.igstRate)
  const totalLandedCost = assessableValueInr + bcd + sws + igst + current.freight

  return (
    <>
      {/* Frozen / Sticky Topbar */}
      <div className="topbar-wrapper">
        <header className="topbar-container">
          {/* Zone 1: Brand mark & title */}
          <Link to="/" className="brand-wrap">
            <div className="brand-mark">TF</div>
            <div className="brand-text">
              <span className="brand-name">TariffFlow AI</span>
              <span className="brand-tag">Customs & Trade Intelligence</span>
            </div>
          </Link>

          {/* Zone 2: Navigation Links */}
          <nav className="nav-links">
            <a href="#simulator" className="nav-link">Duty Calculator</a>
            <a href="#architecture" className="nav-link">Architecture</a>
            <a href="#benchmark" className="nav-link">Benchmark</a>
            <Link to="/request-demo" className="nav-link">Request Demo</Link>
          </nav>

          {/* Zone 3: Primary Action + Theme Toggle */}
          <div className="nav-actions">
            <ThemeToggle />
            <Link to={isLoggedIn ? '/chat' : '/login'} className="primary-button small-button">
              {isLoggedIn ? 'Customs Terminal' : 'Sign In'}
            </Link>
          </div>
        </header>
      </div>

      <div className="page-shell">

        {/* Hero Section */}
        <main className="hero-section">
          <section className="hero-copy">
            <div className="eyebrow">
              <span>AUTONOMOUS CUSTOMS INTELLIGENCE</span>
              <span aria-hidden="true">·</span>
              <span>GRI 1–6 REASONING</span>
            </div>

            <h1>Autonomous Customs Tariff Compliance & Landed Cost Intelligence</h1>

            <p>
              Map commercial goods to legally defensible 8-digit ITC-HS codes using General Rules of Interpretation (GRIs 1–6), compute multi-tiered landed import duties, and audit customs notices against binding CAAR and Supreme Court precedents.
            </p>

            <div className="action-row">
              <Link to={isLoggedIn ? '/chat' : '/login'} className="primary-button">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z" />
                  <path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z" />
                  <path d="M7 21h10" />
                  <path d="M12 3v18" />
                  <path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2" />
                </svg>
                <span>Open Customs Terminal</span>
              </Link>
              <Link to="/request-demo" className="secondary-button">
                Request Walkthrough
              </Link>
            </div>

            <div className="stats-grid">
              <div className="stat-card">
                <span className="stat-value tabular-nums">93.8%</span>
                <span className="stat-label">8-Digit Top-1 Accuracy</span>
              </div>
              <div className="stat-card">
                <span className="stat-value tabular-nums">99.2%</span>
                <span className="stat-label">GRI Legal Faithfulness</span>
              </div>
              <div className="stat-card">
                <span className="stat-value tabular-nums">1.34s</span>
                <span className="stat-label">Reasoning Latency</span>
              </div>
            </div>
          </section>

          {/* Live Duty Simulator Panel */}
          <aside id="simulator" className="scientific-panel">
            <div className="panel-top-hud">
              <div className="panel-title">
                <span>Duty Estimator</span>
                <span aria-hidden="true">·</span>
                <span>Live Breakdown</span>
              </div>
              <div className="route-indicator">{current.route}</div>
            </div>

            {/* Preset Selector Tabs */}
            <div style={{ display: 'flex', gap: '6px', marginBottom: '16px' }}>
              {presets.map((preset, idx) => (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => setSelectedPreset(idx)}
                  style={{
                    flex: 1,
                    padding: '6px 8px',
                    borderRadius: '6px',
                    fontSize: '0.72rem',
                    fontFamily: 'var(--font-mono)',
                    fontWeight: 600,
                    cursor: 'pointer',
                    border: '1px solid',
                    borderColor: selectedPreset === idx ? 'var(--accent-cyan)' : 'var(--border-hairline)',
                    background: selectedPreset === idx ? 'var(--bg-surface-elevated)' : 'transparent',
                    color: selectedPreset === idx ? 'var(--accent-cyan)' : 'var(--text-muted)',
                    transition: 'all 0.15s ease',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {preset.name.split(' ')[0]}
                </button>
              ))}
            </div>

            <div className="sim-query-box">
              <h3>{current.name}</h3>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px', fontFamily: 'var(--font-mono)' }}>
                Declared Value: US${current.usd.toLocaleString()} · Exchange Rate: ₹{current.fxRate}
              </div>
            </div>

            <div className="telemetry-grid">
              <div className="telemetry-cell">
                <div className="cell-label">Assessable Value (CIF)</div>
                <div className="cell-value">₹{assessableValueInr.toLocaleString()}</div>
              </div>
              <div className="telemetry-cell">
                <div className="cell-label">Basic Duty ({(current.bcdRate * 100).toFixed(1)}%)</div>
                <div className="cell-value">₹{bcd.toLocaleString()}</div>
              </div>
              <div className="telemetry-cell">
                <div className="cell-label">SWS (10% on BCD)</div>
                <div className="cell-value">₹{sws.toLocaleString()}</div>
              </div>
              <div className="telemetry-cell">
                <div className="cell-label">Integrated GST ({(current.igstRate * 100).toFixed(0)}%)</div>
                <div className="cell-value">₹{igst.toLocaleString()}</div>
              </div>
            </div>

            <div className="landed-cost-banner">
              <div>
                <div className="landed-cost-label">Total Landed Import Cost</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', marginTop: '2px' }}>
                  Inclusive of freight, BCD, SWS & IGST
                </div>
              </div>
              <div className="landed-cost-value">₹{totalLandedCost.toLocaleString()}</div>
            </div>
          </aside>
        </main>

        {/* The Three-Tier Classification Architecture */}
        <section id="architecture" className="features-section">
          <div className="section-heading-centered">
            <h2>The Three-Tier Classification Architecture</h2>
            <p>
              Unlike generic LLMs that guess codes by surface keyword matching, TariffFlow AI executes structured legal interpretations.
            </p>
          </div>

          <div className="feature-grid">
            {architectureTiers.map((tier) => (
              <article className="feature-card" key={tier.title}>
                <div className="feature-card-header">
                  <span className="feature-card-icon">{tier.icon}</span>
                  <h3>{tier.title}</h3>
                </div>
                <p>{tier.description}</p>
              </article>
            ))}
          </div>
        </section>

        {/* Golden Evaluation Benchmark Results */}
        <section id="benchmark" className="benchmark-section">
          <div className="section-heading-centered">
            <h2>Golden Evaluation Benchmark Results</h2>
            <p>
              Validated on 120 historical complex commercial invoices with verified CAAR and Supreme Court judgments.
            </p>
          </div>

          <div className="benchmark-table-wrap">
            <table className="benchmark-table">
              <thead>
                <tr>
                  <th style={{ width: '32%' }}>Capability</th>
                  <th style={{ width: '34%' }}>Standard Flat Vector Search</th>
                  <th className="highlight-col" style={{ width: '34%' }}>TariffFlow Hierarchical Agentic GRI</th>
                </tr>
              </thead>
              <tbody>
                {benchmarkRows.map((row) => (
                  <tr key={row.capability}>
                    <td className="capability-cell">{row.capability}</td>
                    <td>{row.standard}</td>
                    <td className="highlight-cell">{row.tariffFlow}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Home Page Footer */}
        <footer className="home-footer">
          <div className="home-footer-brand">
            <div className="home-footer-title">TariffFlow AI</div>
            <div className="home-footer-desc">Autonomous Customs Tariff Compliance, Valuation & Dispute Scrutiny.</div>
          </div>
          <div className="home-footer-links">
            <Link to={isLoggedIn ? '/chat' : '/login'} className="home-footer-link">
              Customs Terminal
            </Link>
            <Link to="/request-demo" className="home-footer-link">
              Request Demo
            </Link>
          </div>
        </footer>

      </div>
    </>
  )
}

export default HomePage