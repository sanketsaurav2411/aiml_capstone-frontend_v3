import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import rehypeRaw from 'rehype-raw'
import rehypeSanitize from 'rehype-sanitize'
import remarkGfm from 'remark-gfm'

function splitMessageSegments(text = '') {
  const codeBlockRegex = /```landed_cost\s*([\s\S]*?)```/g
  const segments = []
  let lastIndex = 0
  let match

  while ((match = codeBlockRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ type: 'markdown', content: text.slice(lastIndex, match.index) })
    }
    segments.push({ type: 'landed_cost', content: match[1].trim() })
    lastIndex = codeBlockRegex.lastIndex
  }
  if (lastIndex < text.length) {
    segments.push({ type: 'markdown', content: text.slice(lastIndex) })
  }

  return segments.length > 0 ? segments : [{ type: 'markdown', content: text }]
}

function getReadableReportText(rawText = '') {
  return rawText
    .replace(/```landed_cost\s*([\s\S]*?)```/g, (_, jsonStr) => {
      try {
        const d = JSON.parse(jsonStr)
        const sym = d.currency_symbol || '₹'
        return (
          `\n--- DECLARED SHIPMENT LANDED COST ---\n` +
          `• Assessable Value (CIF): ${sym}${Number(d.cif_value).toLocaleString()}\n` +
          `• Basic Customs Duty (${d.bcd_rate}%): ${sym}${Number(d.bcd_amount).toLocaleString()}\n` +
          `• Social Welfare Surcharge (10% of BCD): ${sym}${Number(d.sws_amount).toLocaleString()}\n` +
          `• Integrated GST (${d.igst_rate}%): ${sym}${Number(d.igst_amount).toLocaleString()}\n` +
          `• Total Landed Shipment Cost: ${sym}${Number(d.total_landed_cost).toLocaleString()}\n` +
          `• Effective Cumulative Duty: ~${d.effective_duty_pct}% on CIF\n` +
          `-------------------------------------\n`
        )
      } catch {
        return ''
      }
    })
    .trim()
}

function parseLandedCost(jsonText) {
  try {
    return JSON.parse(jsonText)
  } catch {
    return null
  }
}

function LandedCostCard({ jsonText }) {
  const data = parseLandedCost(jsonText)
  if (!data) return null
  const sym = data.currency_symbol || '₹'
  return (
    <div className="calc-results-box" style={{ margin: '12px 0' }}>
      <div className="results-row">
        <span>Assessable Value (CIF):</span>
        <strong className="font-mono">{sym}{Number(data.cif_value).toLocaleString()}</strong>
      </div>
      <div className="results-row">
        <span>Basic Customs Duty ({data.bcd_rate}%):</span>
        <strong className="font-mono">{sym}{Number(data.bcd_amount).toLocaleString()}</strong>
      </div>
      <div className="results-row">
        <span>Social Welfare Surcharge (10% of BCD):</span>
        <strong className="font-mono">{sym}{Number(data.sws_amount).toLocaleString()}</strong>
      </div>
      <div className="results-row">
        <span>Integrated GST ({data.igst_rate}%):</span>
        <strong className="font-mono">{sym}{Number(data.igst_amount).toLocaleString()}</strong>
      </div>
      <div className="results-row highlight">
        <span>Total Landed Shipment Cost:</span>
        <strong className="font-mono landed-total">{sym}{Number(data.total_landed_cost).toLocaleString()}</strong>
      </div>
      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', textAlign: 'right', marginTop: '4px' }}>
        Effective Cumulative Duty: ~{data.effective_duty_pct}% on CIF (Total Duties: {sym}{Number(data.total_duty).toLocaleString()})
      </div>
    </div>
  )
}

const markdownComponents = {
  h1: ({ children }) => <h4 className="bot-msg-heading">{children}</h4>,
  h2: ({ children }) => <h4 className="bot-msg-heading">{children}</h4>,
  h3: ({ children }) => <h4 className="bot-msg-heading">{children}</h4>,
  h4: ({ children }) => <h5 className="bot-msg-subheading">{children}</h5>,
  p: ({ children }) => <p className="bot-msg-paragraph">{children}</p>,
  ul: ({ children }) => <ul className="bot-bullet-list">{children}</ul>,
  hr: () => <hr className="bot-divider" />,
  blockquote: ({ children }) => <blockquote className="bot-blockquote">{children}</blockquote>,
  table: ({ children }) => (
    <div className="bot-table-wrap">
      <table className="bot-markdown-table">{children}</table>
    </div>
  ),
  code: ({ className, children, ...props }) => {
    const isBlock = Boolean(className)
    if (isBlock) {
      return (
        <code className={className} {...props}>
          {children}
        </code>
      )
    }
    return (
      <code className="bot-code-pill" {...props}>
        {children}
      </code>
    )
  },
}

function BotMetadataBadges({ meta }) {
  if (!meta || typeof meta !== 'object') return null

  const mode = meta.mode
  const cls = meta.classification && typeof meta.classification === 'object' ? meta.classification : null
  const evidence = meta.evidence_summary && typeof meta.evidence_summary === 'object' ? meta.evidence_summary : null
  const evidenceCounts = []
  if (evidence?.tables_count) evidenceCounts.push(`${evidence.tables_count} tables`)
  if (evidence?.text_count) evidenceCounts.push(`${evidence.text_count} notes`)
  if (evidence?.gris_count) evidenceCounts.push(`${evidence.gris_count} GRIs`)
  if (evidence?.rulings_count) evidenceCounts.push(`${evidence.rulings_count} rulings`)

  if (!mode && !cls?.final_itc_hs_code && evidenceCounts.length === 0 && !meta.blocked_by_harness) {
    return null
  }

  return (
    <div className="bot-meta-badges">
      {mode && (
        <span className="bot-meta-chip mode">
          {mode === 'rag' ? 'Direct RAG v0.80' : 'Agent V1.7'}
        </span>
      )}
      {cls?.final_itc_hs_code && (
        <span className="bot-meta-chip hs">
          HS {cls.final_itc_hs_code}
          {cls.duty_rate ? ` · BCD ${cls.duty_rate}` : ''}
        </span>
      )}
      {evidenceCounts.length > 0 && (
        <span className="bot-meta-chip evidence">
          Evidence: {evidenceCounts.join(' · ')}
        </span>
      )}
      {meta.blocked_by_harness && (
        <span className="bot-meta-chip warn">Security / Domain Gate</span>
      )}
    </div>
  )
}

export default function ChatMessageBubble({ message }) {
  const [copied, setCopied] = useState(false)
  const isBot = message.sender === 'bot'

  const handleCopy = async () => {
    const textToCopy = getReadableReportText(message.text)
    let copiedSuccess = false

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(textToCopy)
        copiedSuccess = true
      } else {
        throw new Error('Clipboard API unavailable')
      }
    } catch {
      try {
        const textArea = document.createElement('textarea')
        textArea.value = textToCopy
        textArea.style.position = 'fixed'
        textArea.style.left = '-9999px'
        textArea.style.top = '-9999px'
        textArea.setAttribute('readonly', '')
        document.body.appendChild(textArea)
        textArea.focus()
        textArea.select()
        copiedSuccess = document.execCommand('copy')
        document.body.removeChild(textArea)
      } catch (err) {
        console.warn('Fallback copy error:', err)
      }
    }

    if (copiedSuccess) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const handleDownloadReport = () => {
    const textToExport = getReadableReportText(message.text)
    const content = `# TARIFFFLOW AI - CUSTOMS ASSESSMENT REPORT\nGenerated: ${new Date().toISOString()}\n\n${textToExport}\n\n---\n*Disclaimer: Automated statutory customs and trade guidance for commercial reference.*`
    try {
      const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `tariff-assessment-${Date.now()}.md`
      a.style.display = 'none'
      document.body.appendChild(a)
      a.click()
      setTimeout(() => {
        document.body.removeChild(a)
        URL.revokeObjectURL(url)
      }, 150)
    } catch (e) {
      console.warn('Download error:', e)
    }
  }

  if (!isBot) {
    return (
      <div className="message-row user">
        <div className="message-bubble user-bubble">
          <p className="user-text">{message.text}</p>
          {message.files && message.files.length > 0 && (
            <div className="attachment-list">
              {message.files.map((file, idx) => (
                <span key={`${file.name}-${idx}`} className="attachment-pill">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                  </svg>
                  {file.name}
                  {file.size ? <span className="file-size-tag">({(file.size / 1024).toFixed(0)} KB)</span> : null}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    )
  }

  const segments = splitMessageSegments(message.text)

  return (
    <div className="message-row bot">
      <div className="message-bubble bot-bubble">
        <div className="bot-hover-actions">
          <button
            type="button"
            className={`bot-action-pill ${copied ? 'copied' : ''}`}
            onClick={handleCopy}
            title="Copy response to clipboard"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              {copied ? (
                <polyline points="20 6 9 17 4 12" />
              ) : (
                <>
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                </>
              )}
            </svg>
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>

          <button
            type="button"
            className="bot-action-pill"
            onClick={handleDownloadReport}
            title="Download Markdown assessment"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            <span>Download</span>
          </button>
        </div>

        <BotMetadataBadges meta={message.meta} />

        <div className="bot-formatted-content">
          {segments.map((seg, idx) =>
            seg.type === 'landed_cost' ? (
              <LandedCostCard key={`landed-${idx}`} jsonText={seg.content} />
            ) : (
              <ReactMarkdown
                key={`md-${idx}`}
                remarkPlugins={[remarkGfm]}
                rehypePlugins={[rehypeRaw, rehypeSanitize]}
                components={markdownComponents}
              >
                {seg.content}
              </ReactMarkdown>
            )
          )}
        </div>
      </div>
    </div>
  )
}
