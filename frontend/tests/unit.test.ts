import { describe, expect, it } from 'vitest'
import {
  computeFinancialSnapshot,
  computeGroupBalancesAndSettlements,
  splitEqualPaise,
} from '../src/lib/finance/math'
import {
  runDigitalTwinSimulation,
  runMoneyLabCalculator,
} from '../src/lib/simulation/engines'
import { createInitialDemoState } from '../src/mocks/seedData'
import { generateSimulatedMentorReply } from '../src/services/demo/mentorSimulator'
import {
  formatCompactMoney,
  formatMoney,
  paiseToInput,
  parseRupeesToPaise,
} from '../src/utils/money'

describe('integer-paise currency helpers', () => {
  it('formats paise deterministically without floating-point drift', () => {
    expect(formatMoney(0)).toBe('₹0.00')
    expect(formatMoney(8050)).toBe('₹80.50')
    expect(formatMoney(100000)).toBe('₹1,000.00')
    expect(formatMoney(-12345)).toBe('-₹123.45')
    expect(formatCompactMoney(50000)).toBe('₹500')
    expect(formatCompactMoney(50025)).toBe('₹500.25')
  })

  it('parses decimal rupee strings into exact integer paise', () => {
    expect(parseRupeesToPaise('80.50')).toBe(8050)
    expect(parseRupeesToPaise('80.5')).toBe(8050)
    expect(parseRupeesToPaise('1,250')).toBe(125000)
    expect(parseRupeesToPaise('0.01')).toBe(1)
    expect(parseRupeesToPaise('0')).toBe(0)
  })

  it('rejects invalid, negative, or over-precise inputs', () => {
    expect(parseRupeesToPaise('')).toBeNull()
    expect(parseRupeesToPaise('-10')).toBeNull()
    expect(parseRupeesToPaise('12.345')).toBeNull()
    expect(parseRupeesToPaise('abc')).toBeNull()
  })

  it('converts paise back to clean decimal input strings', () => {
    expect(paiseToInput(50000)).toBe('500')
    expect(paiseToInput(8050)).toBe('80.50')
    expect(paiseToInput(8005)).toBe('80.05')
  })
})

describe('seeded demo dataset mathematical consistency', () => {
  it('produces exact Alex baseline figures for any date', () => {
    const today = '2026-12-03'
    const seed = createInitialDemoState(today)
    const snap = computeFinancialSnapshot(seed.transactions, seed.goals, today)

    expect(seed.profile.name).toBe('Alex')
    expect(seed.profile.age).toBe(16)
    expect(snap.monthlyPocketMoneyMinor).toBe(300000) // ₹3,000
    expect(snap.previousSavingsMinor).toBe(50000) // ₹500
    expect(snap.currentMonthExpensesMinor).toBe(125000) // ₹1,250
    expect(snap.availableFundsMinor).toBe(225000) // ₹2,250
    expect(snap.allocatedSavingsMinor).toBe(75000) // ₹750
    expect(snap.spendableBalanceMinor).toBe(150000) // ₹1,500
  })
})

describe('group expense splitter and simulations', () => {
  it('distributes fractional paise fairly and settles balances to zero', () => {
    const splits = splitEqualPaise(100, ['a', 'b', 'c'])
    expect(Object.values(splits).reduce((x, y) => x + y, 0)).toBe(100)
    const { balances, settlements } = computeGroupBalancesAndSettlements({
      id: 'g1',
      name: 'Test',
      members: [
        { id: 'a', name: 'A' },
        { id: 'b', name: 'B' },
        { id: 'c', name: 'C' },
      ],
      expenses: [
        {
          id: 'e1',
          description: 'Snacks',
          amountMinor: 100,
          payerId: 'a',
          method: 'equal',
          splits,
          createdAt: '2026-12-01',
        },
      ],
    })
    for (const s of settlements) {
      balances[s.senderId] += s.amountMinor
      balances[s.recipientId] -= s.amountMinor
    }
    expect(Object.values(balances).every((v) => v === 0)).toBe(true)
  })

  it('computes compound interest and digital twin outputs deterministically', () => {
    const lab = runMoneyLabCalculator({
      mode: 'compound_interest',
      principalMinor: 10000,
      monthlyMinor: 0,
      annualRatePercent: 10,
      years: 2,
    })
    expect(lab.endingMinor).toBe(12100)

    const twin = runDigitalTwinSimulation(150000, {
      horizonDays: 30,
      monthlyAllowanceMinor: 300000,
      dailyExpenditureMinor: 5000,
      monthlyEssentialMinor: 90000,
      monthlySavingsMinor: 60000,
      plannedPurchaseMinor: 0,
      plannedPurchaseDay: 1,
    })
    expect(twin.points).toHaveLength(31)
    expect(twin.totalNewSavingsMinor).toBeGreaterThan(0)
  })

  it('generates context-aware simulated AI mentor responses using live balance', () => {
    const today = '2026-12-03'
    const seed = createInitialDemoState(today)
    const snap = computeFinancialSnapshot(seed.transactions, seed.goals, today)
    const reply = generateSimulatedMentorReply(
      'Can I afford headphones worth ₹800?',
      'en',
      seed,
      snap,
      [],
    )
    expect(reply.sourceLabel).toBe('AI Mentor — Simulation Mode')
    expect(reply.text).toContain('₹1,500.00')
    expect(reply.text).toContain('₹700.00')
  })
})
