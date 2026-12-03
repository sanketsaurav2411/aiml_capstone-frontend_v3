import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CHAT_STORAGE_PREFIX, ROUTES } from '../config/appConfig'
import { CHAT_COPY, CHAT_FILE_ACCEPT } from '../config/chatConfig'
import { quickPrompts } from '../data/chatData'
import { resetChatSession, sendChatMessage } from '../services/chatApi'
import ThemeToggle from '../components/ThemeToggle'
import ChatMessageBubble from '../components/ChatMessageBubble'
import TariffCalculatorModal from '../components/TariffCalculatorModal'

const createLocalId = (prefix) => `${prefix}-${Math.random().toString(36).slice(2, 9)}`

function getInitialConversations(storageKey) {
  try {
    const raw = localStorage.getItem(storageKey)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) {
        return parsed
      }
    }
  } catch {
    // Ignore storage read error
  }

  return []
}

function ChatPage({ user, authToken, onLogout }) {
  const navigate = useNavigate()
  const fileInputRef = useRef(null)
  const messagesEndRef = useRef(null)

  const userName = useMemo(() => user?.name || CHAT_COPY.fallbackUserName, [user])
  const storageKey = useMemo(
    () => `${CHAT_STORAGE_PREFIX}${(user?.email || 'default').toLowerCase()}`,
    [user?.email]
  )

  const [conversations, setConversations] = useState(() => getInitialConversations(storageKey))
  const [activeConversationId, setActiveConversationId] = useState('')
  const [activeTitle, setActiveTitle] = useState('New Inquiry')
  const [messages, setMessages] = useState([])
  const [engineMode, setEngineMode] = useState('agent')

  const [draft, setDraft] = useState('')
  const [selectedFiles, setSelectedFiles] = useState([])
  const [isSending, setIsSending] = useState(false)

  // Extra UI Controls (Collapsible Sidebar, Calculator, Search, Rename)
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 960 : false
  )
  const [isCalcOpen, setIsCalcOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [editingConvId, setEditingConvId] = useState(null)
  const [editingTitleText, setEditingTitleText] = useState('')

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(conversations))
    } catch {
      // Ignore storage quota error
    }
  }, [conversations, storageKey])

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeConversationId) || null,
    [conversations, activeConversationId]
  )

  const filteredConversations = useMemo(() => {
    if (!searchQuery.trim()) return conversations
    const q = searchQuery.toLowerCase()
    return conversations.filter(
      (c) => c.title.toLowerCase().includes(q) || (c.lastMessage && c.lastMessage.toLowerCase().includes(q))
    )
  }, [conversations, searchQuery])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isSending])

  const closeSidebarOnMobile = () => {
    if (typeof window !== 'undefined' && window.innerWidth <= 960) {
      setIsSidebarCollapsed(true)
    }
  }

  const handleSelectConversation = (conv) => {
    if (conv.id === activeConversationId || isSending) {
      closeSidebarOnMobile()
      return
    }
    setActiveConversationId(conv.id)
    setActiveTitle(conv.title)
    setMessages(conv.messages || [])
    setEngineMode(conv.engineMode || 'agent')
    closeSidebarOnMobile()
  }

  const handleNewChat = () => {
    if (isSending) return
    setActiveConversationId('')
    setActiveTitle('New Inquiry')
    setMessages([])
    setDraft('')
    setSelectedFiles([])
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
    closeSidebarOnMobile()
  }

  const handleDeleteConversation = (e, convId) => {
    e.stopPropagation()
    if (isSending) return
    const remaining = conversations.filter((c) => c.id !== convId)
    setConversations(remaining)

    resetChatSession({ token: authToken, conversationId: convId }).catch(() => {})

    if (activeConversationId === convId) {
      if (remaining.length > 0) {
        setActiveConversationId(remaining[0].id)
        setActiveTitle(remaining[0].title)
        setMessages(remaining[0].messages || [])
        setEngineMode(remaining[0].engineMode || 'agent')
      } else {
        handleNewChat()
      }
    }
  }

  const handleModeChange = (nextMode) => {
    if (isSending) return
    setEngineMode(nextMode)
    if (activeConversationId) {
      setConversations((prev) =>
        prev.map((c) => (c.id === activeConversationId ? { ...c, engineMode: nextMode } : c))
      )
    }
  }

  const handleStartRename = (e, conv) => {
    e.stopPropagation()
    setEditingConvId(conv.id)
    setEditingTitleText(conv.title)
  }

  const handleSaveRename = (e, convId) => {
    e.preventDefault()
    e.stopPropagation()
    const trimmed = editingTitleText.trim()
    if (!trimmed) {
      setEditingConvId(null)
      return
    }

    setConversations((prev) =>
      prev.map((c) => (c.id === convId ? { ...c, title: trimmed } : c))
    )
    if (activeConversationId === convId) {
      setActiveTitle(trimmed)
    }
    setEditingConvId(null)
  }

  const handleExportTranscript = () => {
    if (messages.length === 0) return

    let content = `# TARIFFFLOW AI - TRADE INQUIRY TRANSCRIPT\n`
    content += `Title: ${activeTitle}\n`
    content += `Engine Mode: ${engineMode === 'rag' ? CHAT_COPY.ragModeLabel : CHAT_COPY.agentModeLabel}\n`
    content += `Export Date: ${new Date().toISOString()}\n`
    content += `Operator: ${userName} (${user?.company || CHAT_COPY.fallbackCompany})\n\n---\n\n`

    messages.forEach((m) => {
      const sender = m.sender === 'user' ? userName : 'TariffFlow AI Engine'
      content += `### [${sender}]\n`
      content += `${m.text}\n`
      if (m.files && m.files.length > 0) {
        content += `Attachments: ${m.files.map((f) => f.name).join(', ')}\n`
      }
      content += `\n`
    })

    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `tariff-transcript-${activeConversationId || 'session'}.md`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleFileChange = (event) => {
    const files = Array.from(event.target.files || [])
    setSelectedFiles(files)
  }

  const handleLogout = async () => {
    await onLogout()
    navigate(ROUTES.login)
  }

  const handleSend = async () => {
    if (isSending) return

    const trimmedMessage = draft.trim()
    if (!trimmedMessage && selectedFiles.length === 0) {
      return
    }

    const filesToSend = [...selectedFiles]
    const previewText = trimmedMessage || CHAT_COPY.emptyMessageFallback
    const targetConvId = activeConversationId || createLocalId('session')
    const autoTitle = previewText.length > 36 ? `${previewText.slice(0, 36)}...` : previewText

    const userMessage = {
      id: Date.now(),
      sender: 'user',
      text: previewText,
      files: filesToSend.map((file) => ({ name: file.name, size: file.size })),
      createdAt: new Date().toISOString(),
    }

    const withUserMessages = [...messages, userMessage]
    setMessages(withUserMessages)
    setDraft('')
    setSelectedFiles([])
    setIsSending(true)

    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }

    if (!activeConversationId) {
      setActiveConversationId(targetConvId)
      setActiveTitle(autoTitle)
      setConversations((prev) => [
        {
          id: targetConvId,
          title: autoTitle,
          lastMessage: previewText,
          messages: withUserMessages,
          engineMode,
          activeProfile: null,
          lastClassification: null,
          updatedAt: new Date().toISOString(),
        },
        ...prev,
      ])
    } else {
      setConversations((prev) =>
        prev.map((c) =>
          c.id === targetConvId
            ? {
                ...c,
                lastMessage: previewText,
                messages: withUserMessages,
                engineMode,
                updatedAt: new Date().toISOString(),
              }
            : c
        )
      )
    }

    try {
      const responseData = await sendChatMessage({
        token: authToken,
        message: trimmedMessage,
        conversationId: targetConvId,
        mode: engineMode,
        files: filesToSend,
      })

      const formattedText = responseData.reply || 'No response generated.'
      const meta = responseData.meta || {}

      const botMessage = {
        id: Date.now() + 1,
        sender: 'bot',
        text: formattedText,
        meta,
        createdAt: responseData.createdAt || new Date().toISOString(),
      }

      const finalMessages = [...withUserMessages, botMessage]
      setMessages(finalMessages)
      setConversations((prev) =>
        prev.map((c) =>
          c.id === targetConvId
            ? {
                ...c,
                lastMessage: previewText,
                messages: finalMessages,
                engineMode,
                activeProfile: meta.active_product_profile || c.activeProfile || null,
                lastClassification: meta.classification || c.lastClassification || null,
                updatedAt: new Date().toISOString(),
              }
            : c
        )
      )
    } catch (err) {
      if (err?.status === 401) {
        const expiredMsg = {
          id: Date.now() + 1,
          sender: 'bot',
          text: '### Session Expired\n\nYour authentication session has expired or is invalid. Redirecting you to sign in...',
          createdAt: new Date().toISOString(),
        }
        setMessages([...withUserMessages, expiredMsg])
        await onLogout()
        navigate(ROUTES.login, { replace: true })
        return
      }

      const errorBotMessage = {
        id: Date.now() + 1,
        sender: 'bot',
        text: `### Request Failed\n\n${err?.message || 'Unable to reach the tariff intelligence service. Please ensure the backend and AI servers are running.'}`,
        createdAt: new Date().toISOString(),
      }
      const errorMessages = [...withUserMessages, errorBotMessage]
      setMessages(errorMessages)
      setConversations((prev) =>
        prev.map((c) =>
          c.id === targetConvId
            ? {
                ...c,
                messages: errorMessages,
                updatedAt: new Date().toISOString(),
              }
            : c
        )
      )
    } finally {
      setIsSending(false)
    }
  }

  const activeProfile = activeConversation?.activeProfile
  const lastClassification = activeConversation?.lastClassification
  const hasMemoryContext =
    engineMode === 'agent' &&
    ((activeProfile && Object.keys(activeProfile).length > 0) || Boolean(lastClassification?.final_itc_hs_code))

  return (
    <div className="chat-layout">
      {!isSidebarCollapsed && (
        <div
          className="sidebar-backdrop"
          onClick={() => setIsSidebarCollapsed(true)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar: Navigation, Profile, Chat History, Memory, Suggested Prompts */}
      <aside className={`chat-sidebar ${isSidebarCollapsed ? 'collapsed' : ''}`}>
        <div className="sidebar-header">
          <div className="brand-wrap">
            <div className="brand-mark">TF</div>
            <div className="brand-text">
              <span className="brand-name">TariffFlow AI</span>
              <span className="brand-tag">Trade Assistant</span>
            </div>
          </div>
          <button
            type="button"
            className="collapse-sidebar-btn"
            onClick={() => setIsSidebarCollapsed(true)}
            title="Hide left sidebar"
            aria-label="Hide left sidebar"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
        </div>

        <div className="profile-hud">
          {user?.avatar ? (
            <img src={user.avatar} alt={userName} className="avatar" style={{ objectFit: 'cover' }} />
          ) : (
            <div className="avatar">{userName.charAt(0)}</div>
          )}
          <div className="profile-details">
            <div className="profile-name">
              <span>{userName}</span>
              {user?.provider === 'google' && (
                <span
                  style={{
                    fontSize: '0.65rem',
                    marginLeft: '6px',
                    padding: '2px 6px',
                    borderRadius: '4px',
                    background: 'rgba(66, 133, 244, 0.15)',
                    color: '#4285f4',
                    fontWeight: 600,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                  title="Authenticated with Google"
                >
                  Google
                </span>
              )}
            </div>
            <div className="profile-company">{user?.email || user?.company || CHAT_COPY.fallbackCompany}</div>
          </div>
        </div>

        <button type="button" className="new-chat-btn" onClick={handleNewChat} disabled={isSending}>
          <span>+</span> New Chat
        </button>

        <div className="sidebar-scrollable">
          <div className="sidebar-section">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
              <h3>Chat History ({conversations.length})</h3>
            </div>

            {conversations.length > 2 && (
              <div className="session-search-box">
                <input
                  type="text"
                  placeholder="Search conversations..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="session-search-input"
                />
              </div>
            )}

            {filteredConversations.length === 0 ? (
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', padding: '8px 0' }}>
                {conversations.length === 0
                  ? 'No saved chats yet. Start a conversation below.'
                  : 'No matching conversations.'}
              </div>
            ) : (
              <div className="conversations-container">
                {filteredConversations.map((conv) => (
                  <div
                    key={conv.id}
                    className={`conversation-item ${conv.id === activeConversationId ? 'active' : ''}`}
                    onClick={() => handleSelectConversation(conv)}
                  >
                    <div className="conv-info">
                      {editingConvId === conv.id ? (
                        <form onSubmit={(e) => handleSaveRename(e, conv.id)} className="inline-rename-form">
                          <input
                            type="text"
                            value={editingTitleText}
                            autoFocus
                            onChange={(e) => setEditingTitleText(e.target.value)}
                            onBlur={(e) => handleSaveRename(e, conv.id)}
                            className="inline-rename-input"
                          />
                        </form>
                      ) : (
                        <>
                          <div className="conv-title">{conv.title}</div>
                          <div className="conv-preview">{conv.lastMessage}</div>
                        </>
                      )}
                    </div>
                    <div className="conv-actions">
                      <button
                        type="button"
                        className="conv-edit-btn"
                        title="Rename conversation"
                        onClick={(e) => handleStartRename(e, conv)}
                      >
                        ✎
                      </button>
                      <button
                        type="button"
                        className="conv-delete-btn"
                        title="Delete conversation"
                        onClick={(e) => handleDeleteConversation(e, conv.id)}
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {hasMemoryContext && (
            <div className="sidebar-section">
              <h3>Active Session Memory</h3>
              <div className="sidebar-memory-card">
                {lastClassification?.final_itc_hs_code && (
                  <div className="memory-row">
                    <span className="memory-label">HS Code</span>
                    <span className="memory-value font-mono">
                      {lastClassification.final_itc_hs_code}
                      {lastClassification.duty_rate ? ` (${lastClassification.duty_rate})` : ''}
                    </span>
                  </div>
                )}
                {activeProfile &&
                  Object.entries(activeProfile)
                    .filter(([, val]) => Boolean(val))
                    .slice(0, 4)
                    .map(([key, val]) => (
                      <div key={key} className="memory-row">
                        <span className="memory-label">{key.replace(/_/g, ' ')}</span>
                        <span className="memory-value">{String(val)}</span>
                      </div>
                    ))}
              </div>
            </div>
          )}

          <div className="sidebar-section">
            <h3>Suggested Questions</h3>
            <div className="quick-prompts-list">
              {quickPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  className="quick-prompt-btn"
                  onClick={() => {
                    setDraft(prompt)
                    closeSidebarOnMobile()
                  }}
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="sidebar-footer">
          <button
            type="button"
            className="secondary-button"
            style={{ width: '100%', fontSize: '0.82rem' }}
            onClick={handleLogout}
          >
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Chat Workspace */}
      <main className="chat-panel">
        <header className="chat-header">
          <div className="header-left-group">
            {isSidebarCollapsed && (
              <button
                type="button"
                className="open-sidebar-btn"
                onClick={() => setIsSidebarCollapsed(false)}
                title="Show left sidebar"
                aria-label="Show left sidebar"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </button>
            )}
            <div className="chat-header-title">
              <span className="eyebrow" style={{ marginBottom: 0 }}>AI Customs &amp; Trade Assistant</span>
              <h2>
                {activeTitle}
                {activeConversationId && (
                  <span className="active-chat-pill">Active Session</span>
                )}
              </h2>
            </div>
          </div>
          <div className="chat-header-actions">
            <div className="engine-mode-toggle" role="group" aria-label="Engine mode selector">
              <button
                type="button"
                className={`engine-mode-btn ${engineMode === 'agent' ? 'active' : ''}`}
                onClick={() => handleModeChange('agent')}
                title={CHAT_COPY.agentModeHint}
                disabled={isSending}
              >
                {CHAT_COPY.agentModeLabel}
              </button>
              <button
                type="button"
                className={`engine-mode-btn ${engineMode === 'rag' ? 'active' : ''}`}
                onClick={() => handleModeChange('rag')}
                title={CHAT_COPY.ragModeHint}
                disabled={isSending}
              >
                {CHAT_COPY.ragModeLabel}
              </button>
            </div>

            <button
              type="button"
              className="secondary-button small-button header-calc-btn"
              onClick={() => setIsCalcOpen(true)}
              title="Open Landed Duty Estimator"
            >
              ⚡ Calculator
            </button>

            {messages.length > 0 && (
              <button
                type="button"
                className="secondary-button small-button header-export-btn"
                onClick={handleExportTranscript}
                title="Export chat transcript as Markdown"
              >
                ↓ Export
              </button>
            )}

            <ThemeToggle />

            <button
              type="button"
              className="secondary-button small-button header-signout-btn"
              onClick={handleLogout}
            >
              Sign Out
            </button>
          </div>
        </header>

        <div className="chat-messages">
          {messages.length === 0 ? (
            <div className="chat-empty-state">
              <div className="empty-state-badge">
                {engineMode === 'rag' ? CHAT_COPY.ragModeLabel : CHAT_COPY.agentModeLabel}
              </div>
              <h3>How can I help with your trade &amp; customs today?</h3>
              <p>
                Ask about import duties, calculate landed costs, verify HS code classifications,
                or upload an invoice PDF/image for automated extraction &amp; adjudication.
              </p>
              <div className="empty-prompt-chips">
                {quickPrompts.slice(0, 3).map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    className="empty-prompt-chip"
                    onClick={() => setDraft(prompt)}
                  >
                    <span>↳</span> {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((message) => (
              <ChatMessageBubble key={message.id} message={message} userName={userName} />
            ))
          )}

          {isSending && (
            <div className="message-row bot">
              <div className="analyzing-hud">
                <div className="analyzing-pulse-bars">
                  <div className="pulse-bar" />
                  <div className="pulse-bar" />
                  <div className="pulse-bar" />
                </div>
                <div className="analyzing-text">
                  <span className="analyzing-title">
                    {engineMode === 'rag'
                      ? 'RUNNING HIERARCHICAL RAG v0.80'
                      : 'RUNNING CUSTOMS AGENT V1.7 & RAG v0.80'}
                  </span>
                  <span className="analyzing-subtitle">
                    Querying BGE-M3 ChromaDB v0.80 collections and synthesizing statutory report...
                  </span>
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Bottom Floating Pill Composer Bar */}
        <div className="floating-composer-wrap">
          <div className="floating-composer-inner">
            {selectedFiles.length > 0 && (
              <div className="pill-attachments-row">
                {selectedFiles.map((file, idx) => (
                  <span key={`${file.name}-${idx}`} className="attachment-pill">
                    📎 {file.name}
                    <button
                      type="button"
                      style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'inherit', marginLeft: '6px' }}
                      onClick={() => setSelectedFiles((prev) => prev.filter((_, i) => i !== idx))}
                      title="Remove document"
                    >
                      ✕
                    </button>
                  </span>
                ))}
              </div>
            )}

            <div className="composer-pill">
              <label className="pill-action-btn" title={CHAT_COPY.uploadLabel}>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept={CHAT_FILE_ACCEPT}
                  onChange={handleFileChange}
                  disabled={isSending}
                />
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="12" y1="5" x2="12" y2="19" />
                  <line x1="5" y1="12" x2="19" y2="12" />
                </svg>
              </label>

              <button
                type="button"
                className="pill-action-btn"
                onClick={() => setIsCalcOpen(true)}
                title="Open Landed Duty Estimator"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect width="16" height="20" x="4" y="2" rx="2" />
                  <line x1="8" x2="16" y1="6" y2="6" />
                  <line x1="16" x2="16" y1="14" y2="18" />
                  <path d="M16 10h.01" />
                  <path d="M12 10h.01" />
                  <path d="M8 10h.01" />
                  <path d="M12 14h.01" />
                  <path d="M8 14h.01" />
                  <path d="M12 18h.01" />
                  <path d="M8 18h.01" />
                </svg>
              </button>

              <textarea
                className="pill-input"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    handleSend()
                  }
                }}
                rows={3}
                placeholder={CHAT_COPY.composerPlaceholder}
                disabled={isSending}
              />

              <button
                type="button"
                className={`pill-send-btn ${!isSending && (draft.trim() || selectedFiles.length > 0) ? 'active' : ''}`}
                disabled={isSending || (!draft.trim() && selectedFiles.length === 0)}
                onClick={handleSend}
                title="Send message (Enter)"
                aria-label="Send message"
              >
                {isSending ? (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="12" y1="2" x2="12" y2="6" />
                    <line x1="12" y1="18" x2="12" y2="22" />
                    <line x1="4.93" y1="4.93" x2="7.76" y2="7.76" />
                    <line x1="16.24" y1="16.24" x2="19.07" y2="19.07" />
                  </svg>
                ) : (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="12" y1="19" x2="12" y2="5" />
                    <polyline points="5 12 12 5 19 12" />
                  </svg>
                )}
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* Interactive Tariff Calculator Modal */}
      <TariffCalculatorModal
        isOpen={isCalcOpen}
        onClose={() => setIsCalcOpen(false)}
        onInsertPrompt={(prompt) => setDraft(prompt)}
      />
    </div>
  )
}

export default ChatPage
