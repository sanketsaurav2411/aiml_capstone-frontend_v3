export const quickPrompts = [
  'What is the tariff percentage of horses for polo?',
  'Classify a 2-inch industrial stainless steel ball valve, hand-operated with a lever for water pipelines.',
  'Calculate the Indian customs duty and effective tariff % for CIF USD 5,000 at 85 INR/USD with 7.5% BCD and 18% IGST.',
  'What is the HS Code for internal combustion engines (ICE)?',
  'Which section and chapter of ITC talks about tariff for live animals?',
]

export const initialMessages = [
  {
    id: 1,
    sender: 'bot',
    text:
      'Hello! I am **TariffFlow AI** powered by **Hierarchical Customs RAG v0.80** (`chroma_db_m3_8_v0.80` + BGE-M3) and **Customs Agent V1.7**.\n\nAsk me to classify products to 8-digit ITC-HS codes, calculate Indian Customs duties (`BCD + SWS + IGST`), analyze uploaded invoices/images, or switch to **Direct RAG v0.80** mode for direct statutory adjudication reports.',
  },
]
