export const CHAT_COPY = Object.freeze({
  fallbackUserName: 'Business User',
  fallbackCompany: 'Import & Export',
  missingToken: 'Session token is missing. Please log in again.',
  chatFailed: 'Unable to get a response right now. Please try again.',
  logoutFailed: 'Unable to log out. Please try again.',
  logoutLabel: 'Log out',
  logoutLoadingLabel: 'Logging out...',
  sendLoadingLabel: 'Analyzing...',
  emptyMessageFallback: 'Please review the attached document.',
  replyFallbackTopic: 'customs document',
  composerPlaceholder:
    'Ask about HS classification, customs tariff %, duty calculation, or upload an invoice PDF/image... (Enter to send)',
  uploadLabel: 'Attach invoice PDF or image',
  sendLabel: 'Send',
  newChatLabel: '+ New Chat',
  agentModeLabel: 'Agent V1.7',
  ragModeLabel: 'Direct RAG v0.80',
  agentModeHint: 'Stateful multi-turn agent with RAG v0.80, duty calculator, invoice vision & web tools',
  ragModeHint: 'Single-turn Hierarchical RAG v0.80 (3 Chroma collections + BGE-M3 + Gemini adjudication)',
})

export const CHAT_FILE_ACCEPT = '.pdf,.png,.jpg,.jpeg,.webp,application/pdf,image/png,image/jpeg,image/webp'
