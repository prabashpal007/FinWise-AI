import { expect, test } from '@playwright/test'
import path from 'node:path'

const shotDir = process.env.SCREENSHOT_DIR ?? ''
async function snap(page: import('@playwright/test').Page, name: string) {
  if (!shotDir) return
  await page.screenshot({ path: path.join(shotDir, `${name}.png`), fullPage: true })
}

test('standalone demo opens directly to dashboard and runs all 11 sections with zero backend or console errors', async ({
  page,
}) => {
  const consoleErrors: string[] = []
  const failedRequests: string[] = []

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text())
    }
  })
  page.on('requestfailed', (req) => {
    failedRequests.push(`${req.method()} ${req.url()}`)
  })
  page.on('response', (res) => {
    if (res.status() >= 400 && res.url().includes('/api/')) {
      failedRequests.push(`${res.status()} ${res.url()}`)
    }
  })

  // 1. Direct dashboard access without login
  await page.goto('/')
  await expect(page.getByRole('heading', { name: /Welcome back, Alex/i })).toBeVisible()
  await expect(page.getByText('₹3,000.00').first()).toBeVisible()
  await expect(page.getByText('₹2,250.00').first()).toBeVisible()
  await expect(page.getByText('₹1,250.00').first()).toBeVisible()
  await expect(page.getByText('₹750.00').first()).toBeVisible()
  await expect(page.getByText('₹1,500.00').first()).toBeVisible()
  await snap(page, 'demo-01-overview-dark')

  // 2. Transactions: create, verify live math + persistence across refresh, then delete
  await page.getByRole('link', { name: 'Transactions' }).click()
  await expect(page.getByRole('heading', { name: /Transactions & Pocket Money/i })).toBeVisible()
  await page.getByLabel('Amount (₹)').fill('100')
  await page.getByLabel('Description').fill('Canteen pizza treat')
  await page.getByRole('button', { name: 'Auto-Tag' }).click()
  await page.getByRole('button', { name: 'Save Transaction' }).click()
  await expect(page.getByText('Transaction added and balances updated.')).toBeVisible()
  await page.reload()
  await expect(page.getByText('Canteen pizza treat')).toBeVisible()
  await snap(page, 'demo-02-transactions')

  // Verify dashboard recalculated spendable balance to ₹1,400.00
  await page.getByRole('link', { name: 'Overview' }).click()
  await expect(page.getByText('₹1,400.00').first()).toBeVisible()

  // Delete that added transaction to verify deletion
  await page.getByRole('link', { name: 'Transactions' }).click()
  await page.getByRole('button', { name: /Delete Canteen pizza treat/i }).click()
  await expect(page.getByText('Canteen pizza treat')).toHaveCount(0)

  // 3. AI Mentor — Simulation Mode
  await page.getByRole('link', { name: 'AI Mentor' }).click()
  await expect(page.getByRole('heading', { name: /AI Mentor — Simulation Mode/i })).toBeVisible()
  await page.getByRole('button', { name: 'Can I afford headphones worth ₹800?' }).first().click()
  await expect(page.getByText(/₹700\.00/i).first()).toBeVisible()
  await snap(page, 'demo-03-mentor')

  // 4. Budget Planner
  await page.getByRole('link', { name: 'Budget Planner' }).click()
  await expect(page.getByRole('heading', { name: 'Smart Budget Planner' })).toBeVisible()
  await page.getByRole('button', { name: 'Save Budget Limits' }).click()
  await expect(page.getByText('Category budgets saved and persisted.')).toBeVisible()
  await snap(page, 'demo-04-budgets')

  // 5. Savings Goals
  await page.getByRole('link', { name: 'Savings Goals' }).click()
  await expect(page.getByRole('heading', { name: 'Savings Goals' })).toBeVisible()
  await page.getByPlaceholder(/Goal name/i).fill('Guitar')
  await page.getByPlaceholder('Target ₹').fill('4000')
  await page.getByRole('button', { name: 'Create' }).click()
  await expect(page.getByRole('heading', { name: 'Guitar' })).toBeVisible()
  await snap(page, 'demo-05-savings')

  // 6. Purchase Advisor
  await page.getByRole('link', { name: 'Purchase Advisor' }).click()
  await expect(page.getByRole('heading', { name: 'Smart Purchase Advisor' })).toBeVisible()
  await page.getByRole('button', { name: 'Analyze Before Buying' }).click()
  await expect(page.getByText(/Before vs. After Purchase Comparison/i)).toBeVisible()
  await snap(page, 'demo-06-purchase')

  // 7. Financial Digital Twin
  await page.getByRole('link', { name: 'Financial Digital Twin' }).click()
  await expect(page.getByRole('heading', { name: 'Financial Digital Twin' })).toBeVisible()
  await page.getByRole('button', { name: '90D' }).click()
  await expect(page.getByText('90-Day Trajectory Comparison (Simulation)')).toBeVisible()
  await snap(page, 'demo-07-twin')

  // 8. Money Lab
  await page.getByRole('link', { name: 'Money Lab' }).click()
  await expect(page.getByRole('heading', { name: /Virtual Money Lab/i })).toBeVisible()
  await snap(page, 'demo-08-moneylab')

  // 9. Expense Splitter
  await page.getByRole('link', { name: 'Expense Splitter' }).click()
  await expect(page.getByRole('heading', { name: 'Group Expense Splitter' })).toBeVisible()
  await page.getByPlaceholder('Description').fill('Science snacks')
  await page.getByPlaceholder('Total ₹').fill('300')
  await page.getByRole('button', { name: 'Record Shared Expense' }).click()
  await expect(page.getByText('Group expense split and reconciled.')).toBeVisible()
  await snap(page, 'demo-09-groups')

  // 10. Achievements & Quiz completion
  await page.getByRole('link', { name: 'Achievements' }).click()
  await expect(page.getByRole('heading', { name: /Achievements, Lessons & Challenges/i })).toBeVisible()
  await page.getByText('₹100/day').click()
  await page.getByRole('button', { name: /Submit Quiz/i }).nth(1).click()
  await expect(page.getByText(/Correct!/i)).toBeVisible()
  await snap(page, 'demo-10-achievements')

  // 11. Settings: Theme toggle + Reset Demo Data
  await page.getByRole('link', { name: 'Settings' }).click()
  await expect(page.getByRole('heading', { name: /Settings & Demo Controls/i })).toBeVisible()
  await page.getByRole('button', { name: /Switch to Light Mode/i }).click()
  await expect(page.locator('html')).not.toHaveClass(/dark/)
  await page.getByRole('button', { name: 'Reset Demo Data' }).click()
  await page.getByRole('button', { name: 'Confirm Reset' }).click()
  await expect(page.getByText(/original deterministic snapshot/i)).toBeVisible()
  await snap(page, 'demo-11-settings-light')

  // Mobile responsiveness check
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('link', { name: 'Overview' }).first().click()
  await expect(page.getByLabel('Mobile quick navigation')).toBeVisible()
  await snap(page, 'demo-12-mobile-overview')

  expect(consoleErrors).toEqual([])
  expect(failedRequests).toEqual([])
})
