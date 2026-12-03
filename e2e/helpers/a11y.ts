import AxeBuilder from '@axe-core/playwright'
import { expect, type Page, type TestInfo } from '@playwright/test'

type Violation = Awaited<ReturnType<AxeBuilder['analyze']>>['violations'][number]

/** One readable line per rule, e.g. "color-contrast (serious): ... → 2 element(s): .badge, h2" */
function summarize(violations: Violation[]) {
  return violations.map(
    (violation) =>
      `${violation.id} (${violation.impact}): ${violation.help} → ` +
      `${violation.nodes.length} element(s): ${violation.nodes.map((node) => node.target.join(' ')).join(', ')}`,
  )
}

/**
 * Scans the current page against WCAG 2.1 A/AA rules.
 * The full axe result is attached to the HTML report.
 */
export async function expectNoA11yViolations(page: Page, testInfo: TestInfo) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .exclude('nextjs-portal') // Next.js dev tools overlay: not part of our app
    .analyze()

  await testInfo.attach('axe-violations.json', {
    body: JSON.stringify(results.violations, null, 2),
    contentType: 'application/json',
  })

  expect(summarize(results.violations)).toEqual([])
}
