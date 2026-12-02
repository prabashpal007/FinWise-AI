import type { FinancialSnapshot, GoalComputed } from '../../lib/finance/math'
import type {
  DemoState,
  MentorChatMessage,
  MentorInsightCard,
  MentorLanguage,
} from '../../types/domain'
import { formatMoney } from '../../utils/money'

type IntentId =
  | 'risk_redirect'
  | 'affordability'
  | 'balance'
  | 'top_spending'
  | 'save_target'
  | 'running_out'
  | 'compound_interest'
  | 'inflation'
  | 'reduce_expenses'
  | 'general'

function extractRupeeAmountMinor(text: string): number | null {
  const m =
    /(?:₹\s*|rs\.?\s*|inr\s*)(\d[\d,]*(?:\.\d{1,2})?)|(\d[\d,]*(?:\.\d{1,2})?)\s*(?:rupees?|rs|रुपये|रुपए|rupaye|worth)/i.exec(
      text,
    )
  const raw = m?.[1] ?? m?.[2]
  if (!raw) return null
  const num = Number(raw.replace(/,/g, ''))
  if (!Number.isFinite(num) || num <= 0) return null
  return Math.round(num * 100)
}

function detectIntent(question: string): IntentId {
  const q = question.toLowerCase()
  if (/crypto|bitcoin|gambl|betting|casino|stock|trading|loan|borrow|satta|udhaar|निवेश|सट्टा|कर्ज/.test(q)) {
    return 'risk_redirect'
  }
  if (/afford|buy|purchase|worth|khareed|kharid|ले सकता|खरीद/.test(q)) {
    return 'affordability'
  }
  if (/how much.*left|balance|spendable|available|kitna.*bacha|कितने पैसे|बचा/.test(q)) {
    return 'balance'
  }
  if (/most money|where.*spend|top category|kahan.*kharch|कहाँ खर्च|सबसे ज्यादा/.test(q)) {
    return 'top_spending'
  }
  if (/how can i save|save ₹|save \d|bacha.*sakta|बचत|बचाने/.test(q)) {
    return 'save_target'
  }
  if (/running out|finish|empty|pocket money.*fast|jaldi khatam|जल्दी खत्म/.test(q)) {
    return 'running_out'
  }
  if (/compound interest|compounding|चक्रवृद्धि|chakravriddhi/.test(q)) {
    return 'compound_interest'
  }
  if (/inflation|prices rise|महंगाई|mahangai/.test(q)) {
    return 'inflation'
  }
  if (/reduce|cut|unnecessary|wants|कम कैसे|फालतू खर्च/.test(q)) {
    return 'reduce_expenses'
  }
  return 'general'
}

export function generateSimulatedMentorReply(
  question: string,
  lang: MentorLanguage,
  state: DemoState,
  snapshot: FinancialSnapshot,
  goals: GoalComputed[],
): MentorChatMessage {
  const intent = detectIntent(question)
  const amountMinor = extractRupeeAmountMinor(question)
  const sortedCategories = Object.entries(snapshot.categoryTotalsMonth).sort((a, b) => b[1] - a[1])
  const topCat = sortedCategories[0]
  const secondCat = sortedCategories[1]

  const spendable = formatMoney(snapshot.spendableBalanceMinor)
  const available = formatMoney(snapshot.availableFundsMinor)
  const reserved = formatMoney(snapshot.allocatedSavingsMinor)
  const spent = formatMoney(snapshot.currentMonthExpensesMinor)

  let text = ''
  let insightCards: MentorInsightCard[] = []
  let followUps: string[] = []

  if (intent === 'risk_redirect') {
    text = {
      en: 'I focus on safe pocket-money budgeting, saving goals, and core concepts. For real investing, crypto, borrowing, or betting questions, please talk with a parent, guardian, or trusted teacher.',
      hi: 'मैं सुरक्षित पॉकेट-मनी बजट, बचत लक्ष्यों और बुनियादी सीख पर मदद करता हूँ। रियल निवेश, क्रिप्टो, उधार या सट्टे के बारे में अपने माता-पिता या किसी भरोसेमंद बड़े से बात करें।',
      hinglish:
        'Main safe pocket-money budgeting, savings goals aur basics mein help karta hoon. Crypto, betting ya borrowing jaise topics ke liye apne parents ya trusted adult se baat karo.',
    }[lang]
    followUps = ['How much money do I have left?', 'What is compound interest?']
  } else if (intent === 'affordability') {
    const price = amountMinor ?? 80000
    const afterSpendable = snapshot.spendableBalanceMinor - price
    const fits = afterSpendable >= 0
    const priceFmt = formatMoney(price)
    const afterFmt = formatMoney(afterSpendable)

    text = fits
      ? {
          en: `Yes, ${priceFmt} fits your current spendable balance of ${spendable}. After this purchase, you would have ${afterFmt} spendable left (keeping ${reserved} safely reserved in your goals). Check Purchase Advisor if you want to compare against upcoming school essentials.`,
          hi: `हाँ, ${priceFmt} तुम्हारे मौजूदा खर्च करने योग्य बैलेंस ${spendable} में फिट बैठता है। इसके बाद ${afterFmt} बाकी रहेंगे और लक्ष्य बचत ${reserved} सुरक्षित रहेगी।`,
          hinglish: `Haan, ${priceFmt} tumhare current spendable balance ${spendable} mein fit hota hai. Purchase ke baad ${afterFmt} spendable bachega aur ${reserved} goal savings safe rahegi.`,
        }[lang]
      : {
          en: `At ${priceFmt}, this exceeds your current spendable balance (${spendable}) by ${formatMoney(-afterSpendable)}. Wait until your next allowance on ${state.profile.nextAllowanceDate} or save weekly instead of dipping into goal reserves (${reserved}).`,
          hi: `${priceFmt} की कीमत तुम्हारे खर्च करने योग्य बैलेंस (${spendable}) से ${formatMoney(-afterSpendable)} अधिक है। अगली पॉकेट मनी (${state.profile.nextAllowanceDate}) तक रुकना बेहतर रहेगा।`,
          hinglish: `${priceFmt} tumhare spendable balance (${spendable}) se ${formatMoney(-afterSpendable)} zyada hai. Next allowance (${state.profile.nextAllowanceDate}) tak wait karo ya weekly save karo.`,
        }[lang]

    insightCards = [
      { label: 'Spendable Now', value: spendable, tone: 'emerald' },
      { label: 'After Purchase', value: afterFmt, tone: fits ? 'purple' : 'amber' },
      { label: 'Goals Protected', value: reserved, tone: 'navy' },
    ]
    followUps = ['How can I save ₹5,000?', 'How can I reduce unnecessary expenses?']
  } else if (intent === 'balance') {
    text = {
      en: `You currently have ${available} in available funds (${formatMoney(snapshot.monthlyPocketMoneyMinor)} pocket money + ${formatMoney(snapshot.previousSavingsMinor)} prior savings - ${spent} spent this month). With ${reserved} allocated to goals, your spendable balance is ${spendable}.`,
      hi: `तुम्हारे पास कुल उपलब्ध रकम ${available} है। इसमें से ${reserved} बचत लक्ष्यों में अलग रखे हैं, इसलिए अभी खर्च करने योग्य बैलेंस ${spendable} है।`,
      hinglish: `Tumhare paas total available funds ${available} hain. ${reserved} goals mein reserve karne ke baad, tumhara spendable balance ${spendable} hai.`,
    }[lang]
    insightCards = [
      { label: 'Available Funds', value: available, tone: 'navy' },
      { label: 'Allocated Savings', value: reserved, tone: 'purple' },
      { label: 'Spendable Balance', value: spendable, tone: 'emerald' },
    ]
    followUps = ['Can I afford headphones worth ₹800?', 'Where am I spending the most money?']
  } else if (intent === 'top_spending') {
    const topName = topCat ? topCat[0] : 'No expenses yet'
    const topAmt = topCat ? formatMoney(topCat[1]) : '₹0.00'
    const sharePct =
      topCat && snapshot.currentMonthExpensesMinor > 0
        ? Math.round((topCat[1] * 100) / snapshot.currentMonthExpensesMinor)
        : 0
    text = {
      en: `This month you have spent ${spent} in total. Your largest category is ${topName} at ${topAmt} (${sharePct}% of monthly spending)${secondCat ? `, followed by ${secondCat[0]} (${formatMoney(secondCat[1])})` : ''}.`,
      hi: `इस महीने तुम्हारा कुल खर्च ${spent} है। सबसे ज्यादा खर्च ${topName} पर (${topAmt}, यानी ${sharePct}%) हुआ है।`,
      hinglish: `Is month tumne total ${spent} kharch kiye hain. Sabse zyada spending ${topName} par hai: ${topAmt} (${sharePct}%).`,
    }[lang]
    insightCards = sortedCategories.slice(0, 3).map(([cat, val], idx) => ({
      label: cat,
      value: formatMoney(val),
      tone: idx === 0 ? 'amber' : idx === 1 ? 'purple' : 'navy',
    }))
    followUps = ['How can I reduce unnecessary expenses?', 'Why am I running out of pocket money?']
  } else if (intent === 'save_target') {
    const targetMinor = amountMinor ?? 500000
    const targetFmt = formatMoney(targetMinor)
    const realisticMonthlySave = Math.max(
      25000,
      Math.round(state.profile.monthlyAllowanceMinor * 0.3),
    )
    const months = Math.ceil(targetMinor / realisticMonthlySave)
    const perWeek = formatMoney(Math.ceil(targetMinor / (months * 4)))
    text = {
      en: `To reach ${targetFmt} without touching school essentials, setting aside ${formatMoney(realisticMonthlySave)}/month (about ${perWeek}/week) from your ${formatMoney(state.profile.monthlyAllowanceMinor)} allowance gets you there in roughly ${months} months. You can also redirect part of your ${formatMoney(snapshot.discretionaryMonthExpensesMinor)} discretionary spend.`,
      hi: `${targetFmt} बचाने के लिए हर महीने ${formatMoney(realisticMonthlySave)} (लगभग ${perWeek}/हफ्ता) अलग रखने पर लगभग ${months} महीनों में लक्ष्य पूरा हो सकता है।`,
      hinglish: `${targetFmt} save karne ke liye agar tum har month ${formatMoney(realisticMonthlySave)} (lagbhag ${perWeek}/week) alag rakho, toh roughly ${months} months mein target poora ho jayega.`,
    }[lang]
    insightCards = [
      { label: 'Target', value: targetFmt, tone: 'purple' },
      { label: 'Suggested Pace', value: `${formatMoney(realisticMonthlySave)}/mo`, tone: 'emerald' },
      { label: 'Est. Timeline', value: `~${months} months`, tone: 'navy' },
    ]
    followUps = ['What is compound interest?', 'How much money do I have left?']
  } else if (intent === 'running_out') {
    const discPct =
      snapshot.currentMonthExpensesMinor > 0
        ? Math.round((snapshot.discretionaryMonthExpensesMinor * 100) / snapshot.currentMonthExpensesMinor)
        : 0
    text = {
      en: `Currently ${discPct}% (${formatMoney(snapshot.discretionaryMonthExpensesMinor)}) of this month's spending went to discretionary categories like ${topCat?.[0] ?? 'wants'}. Protecting essentials first and setting a weekly cap of ${formatMoney(Math.floor(Math.max(0, snapshot.spendableBalanceMinor) / 4))} keeps pocket money lasting until ${state.profile.nextAllowanceDate}.`,
      hi: `इस महीने का ${discPct}% खर्च वैकल्पिक चीज़ों (${formatMoney(snapshot.discretionaryMonthExpensesMinor)}) में गया है। पहले ज़रूरी खर्च अलग रखकर साप्ताहिक सीमा तय करने से पैसे महीने भर चलेंगे।`,
      hinglish: `Is month ka ${discPct}% spend wants/discretionary items (${formatMoney(snapshot.discretionaryMonthExpensesMinor)}) mein gaya hai. Essentials protect karke weekly cap set karne se pocket money poora month chalegi.`,
    }[lang]
    insightCards = [
      { label: 'Essentials (Month)', value: formatMoney(snapshot.essentialMonthExpensesMinor), tone: 'emerald' },
      { label: 'Discretionary', value: formatMoney(snapshot.discretionaryMonthExpensesMinor), tone: 'amber' },
      { label: 'Spendable Left', value: spendable, tone: 'navy' },
    ]
    followUps = ['How can I reduce unnecessary expenses?', 'Where am I spending the most money?']
  } else if (intent === 'compound_interest') {
    text = {
      en: 'Compound interest means earning interest not only on your starting amount, but also on the interest earned in earlier periods. For example, ₹1,000 growing at 10% annually becomes ₹1,100 after year 1 and ₹1,210 after year 2 (the extra ₹10 comes from compounding). Try it with sliders in Money Lab!',
      hi: 'चक्रवृद्धि ब्याज (Compound Interest) में तुम्हें सिर्फ मूल रकम पर नहीं, बल्कि पहले से मिले ब्याज पर भी ब्याज मिलता है। उदाहरण: 10% सालाना पर ₹1,000 एक साल में ₹1,100 और दो साल में ₹1,210 बन जाते हैं।',
      hinglish:
        'Compound interest ka matlab hai original money ke saath-saath purane interest par bhi interest milna. Example: ₹1,000 at 10% yearly pehle saal ₹1,100 aur doosre saal ₹1,210 bante hain!',
    }[lang]
    insightCards = [
      { label: 'Year 0', value: '₹1,000.00', tone: 'navy' },
      { label: 'Year 1 (10%)', value: '₹1,100.00', tone: 'emerald' },
      { label: 'Year 2 (10%)', value: '₹1,210.00', tone: 'purple' },
    ]
    followUps = ['What is inflation?', 'How can I save ₹5,000?']
  } else if (intent === 'inflation') {
    text = {
      en: 'Inflation is the gradual rise in general prices over time, which means each ₹100 buys slightly less than it used to. At 6% annual inflation, a ₹100 snack combo would cost about ₹106 next year—that is why tracking prices and planning savings ahead matters.',
      hi: 'महंगाई (Inflation) का मतलब समय के साथ चीज़ों की सामान्य कीमतों का बढ़ना है। अगर महंगाई 6% है, तो आज ₹100 में आने वाला सामान अगले साल लगभग ₹106 का हो सकता है।',
      hinglish:
        'Inflation ka matlab hai time ke saath prices ka badhna. Agar 6% inflation ho, toh aaj ₹100 ka snack agle saal ₹106 ka ho sakta hai, isliye smart saving zaroori hai.',
    }[lang]
    insightCards = [
      { label: 'Today Basket', value: '₹100.00', tone: 'navy' },
      { label: 'At 6% (1 Yr)', value: '₹106.00', tone: 'amber' },
    ]
    followUps = ['What is compound interest?', 'Can I afford headphones worth ₹800?']
  } else if (intent === 'reduce_expenses') {
    const wants = sortedCategories.filter(([c]) =>
      ['Entertainment', 'Games', 'Shopping', 'Gifts'].includes(c),
    )
    const wantTotal = wants.reduce((acc, [, v]) => acc + v, 0)
    const trim25 = Math.round(wantTotal * 0.25)
    text = {
      en: `You spent ${formatMoney(wantTotal)} this month on Entertainment, Games, Shopping, and Gifts. Trimming those by just 25% frees up ${formatMoney(trim25)}/month—enough to speed up your "${goals[0]?.name ?? 'Headphones'}" goal significantly.`,
      hi: `इस महीने Entertainment, Games, Shopping और Gifts पर ${formatMoney(wantTotal)} खर्च हुए। इनमें 25% कटौती से हर महीने ${formatMoney(trim25)} अतिरिक्त बच सकते हैं।`,
      hinglish: `Tumne is month Entertainment, Games, Shopping aur Gifts par ${formatMoney(wantTotal)} kharch kiye hain. Inhe sirf 25% kam karne se ${formatMoney(trim25)}/month extra save ho sakte hain!`,
    }[lang]
    insightCards = [
      { label: 'Wants Spend', value: formatMoney(wantTotal), tone: 'amber' },
      { label: '25% Trim Gain', value: `+${formatMoney(trim25)}/mo`, tone: 'emerald' },
    ]
    followUps = ['How can I save ₹5,000?', 'How much money do I have left?']
  } else {
    text = {
      en: `Hi ${state.profile.name}! Your spendable balance is ${spendable}, with ${spent} spent this month and ${reserved} reserved across ${goals.length} savings goals. Ask me about affording an item, top expenses, saving ₹5,000, or concepts like compound interest and inflation.`,
      hi: `नमस्ते ${state.profile.name}! अभी तुम्हारा खर्च करने योग्य बैलेंस ${spendable} है और ${reserved} बचत लक्ष्यों में रखे हैं। तुम खर्च, बचत या चक्रवृद्धि ब्याज के बारे में पूछ सकते हो।`,
      hinglish: `Hi ${state.profile.name}! Abhi tumhara spendable balance ${spendable} hai aur ${reserved} goals mein save hai. Tum affordability, top spending, ya saving plan ke baare mein pooch sakte ho!`,
    }[lang]
    insightCards = [
      { label: 'Spendable', value: spendable, tone: 'emerald' },
      { label: 'Month Spent', value: spent, tone: 'amber' },
    ]
    followUps = [
      'Can I afford headphones worth ₹800?',
      'Where am I spending the most money?',
      'What is compound interest?',
    ]
  }

  return {
    id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    role: 'assistant',
    language: lang,
    timestamp: new Date().toISOString(),
    sourceLabel: 'AI Mentor — Simulation Mode',
    text,
    insightCards,
    followUps,
  }
}
