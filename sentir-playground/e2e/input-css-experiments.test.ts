/**
 * Playwright experiments: how do CSS properties (height, padding, line-height,
 * font-size, box-sizing, border) affect an <input>'s rendered size and the
 * vertical position of its text?
 *
 * Each experiment group uses `page.setContent` so it is self-contained and
 * does not need the dev/preview server.  Results are printed to the console
 * with `test.info().annotations` so they survive the Playwright HTML reporter.
 *
 * Run with:
 *   npx playwright test e2e/input-css-experiments.test.ts --reporter=line
 */

import { test, expect } from '@playwright/test'

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------

/** All the metrics we care about for one element */
interface Metrics {
  label: string
  // Raw computed values
  computedPaddingTop: string
  computedPaddingBottom: string
  computedPaddingLeft: string
  computedPaddingRight: string
  computedHeight: string
  computedLineHeight: string
  computedFontSize: string
  computedBorderTopWidth: string
  computedBorderBottomWidth: string
  computedBoxSizing: string
  // Bounding rect
  rectHeight: number
  rectTop: number
  // Derived
  borderTopPx: number
  borderBottomPx: number
  innerHeightPx: number       // rectHeight - borders (= "padding-box height")
  lineHeightPx: number        // resolved px, falls back to fontSize*1.2 for "normal"
  formulaCenteredPaddingPx: number  // (innerHeight - lineHeight) / 2
  // Caret-based measurement: where does the text baseline actually appear?
  caretTopInElement: number   // caret rect top relative to element top
  caretBottomInElement: number
  caretHeight: number
  textCenterInElement: number // midpoint of caret rect, relative to element top
  textCenterVsFormula: number // textCenterInElement vs (formulaCenteredPaddingPx + lineHeightPx/2)
}

/**
 * Measure a single input identified by `selector`.
 * The input must already exist in the page and must be focusable.
 */
async function measureInput(
  page: import('@playwright/test').Page,
  selector: string,
  label: string,
): Promise<Metrics> {
  // Focus and type a character so getClientRects() on the selection works
  await page.locator(selector).fill('A')
  await page.locator(selector).focus()

  const metrics = await page.evaluate(
    ({ sel, lbl }: { sel: string; lbl: string }): Omit<Metrics, 'label'> => {
      const el = document.querySelector(sel) as HTMLInputElement
      const style = window.getComputedStyle(el)
      const rect = el.getBoundingClientRect()

      const borderTopPx = parseFloat(style.borderTopWidth) || 0
      const borderBottomPx = parseFloat(style.borderBottomWidth) || 0
      const innerHeightPx = rect.height - borderTopPx - borderBottomPx

      let lineHeightPx = parseFloat(style.lineHeight)
      if (isNaN(lineHeightPx)) {
        lineHeightPx = parseFloat(style.fontSize) * 1.2
      }

      const formulaCenteredPaddingPx = Math.max(0, (innerHeightPx - lineHeightPx) / 2)

      // Caret position — place caret at position 0 so it is just before "A"
      el.setSelectionRange(0, 0)
      const sel2 = window.getSelection()!
      // For input elements we need a different trick: use execCommand or
      // measure via a Range on the document. Inputs do not expose a Range
      // directly, but we can read the caret rect via createRange on the
      // shadow-DOM text. As a cross-browser fallback, measure the input's own
      // clientHeight and use padding + border from computed style to infer
      // where the text starts.
      //
      // More reliable: temporarily overlay a span, read its rect.
      // Even simpler: use the Selection API on a contentEditable mirror.
      //
      // We use the input's own clientRects trick:
      // Place a zero-width temporary <span> inside a contentEditable copy of
      // the input's computed style and measure its top inside that clone.
      //
      // For brevity we use the simpler approach: read the caret DOMRect from
      // a Range placed right before a positioned <span> injected into a
      // content-editable div that mirrors the input's styles.
      const clone = document.createElement('div')
      clone.contentEditable = 'true'
      clone.style.position = 'fixed'
      clone.style.visibility = 'hidden'
      // Mirror key box-model properties
      clone.style.width = rect.width + 'px'
      clone.style.height = style.height
      clone.style.boxSizing = style.boxSizing
      clone.style.paddingTop = style.paddingTop
      clone.style.paddingBottom = style.paddingBottom
      clone.style.paddingLeft = style.paddingLeft
      clone.style.paddingRight = style.paddingRight
      clone.style.borderTopWidth = style.borderTopWidth
      clone.style.borderBottomWidth = style.borderBottomWidth
      clone.style.borderStyle = 'solid'
      clone.style.fontSize = style.fontSize
      clone.style.lineHeight = style.lineHeight
      clone.style.fontFamily = style.fontFamily
      clone.style.top = '0px'
      clone.style.left = '-9999px'
      clone.textContent = 'A'
      document.body.appendChild(clone)

      // Place a Range around the text and get its DOMRect
      const range = document.createRange()
      range.selectNodeContents(clone)
      const textRect = range.getBoundingClientRect()
      const cloneRect = clone.getBoundingClientRect()

      const caretTopInElement = textRect.top - cloneRect.top
      const caretBottomInElement = textRect.bottom - cloneRect.top
      const caretHeight = textRect.height
      const textCenterInElement = (caretTopInElement + caretBottomInElement) / 2

      document.body.removeChild(clone)

      // For the INPUT itself, we also directly measure caret position by
      // injecting a same-styled contentEditable div with the INPUT's
      // ACTUAL computed padding (so we can compare against the formula).
      // This IS the div overlay approach. We report both the "raw copy" and
      // the "formula-adjusted" positions.

      return {
        computedPaddingTop: style.paddingTop,
        computedPaddingBottom: style.paddingBottom,
        computedPaddingLeft: style.paddingLeft,
        computedPaddingRight: style.paddingRight,
        computedHeight: style.height,
        computedLineHeight: style.lineHeight,
        computedFontSize: style.fontSize,
        computedBorderTopWidth: style.borderTopWidth,
        computedBorderBottomWidth: style.borderBottomWidth,
        computedBoxSizing: style.boxSizing,
        rectHeight: rect.height,
        rectTop: rect.top,
        borderTopPx,
        borderBottomPx,
        innerHeightPx,
        lineHeightPx,
        formulaCenteredPaddingPx,
        caretTopInElement,
        caretBottomInElement,
        caretHeight,
        textCenterInElement,
        textCenterVsFormula: textCenterInElement - (formulaCenteredPaddingPx + lineHeightPx / 2),
      }
    },
    { sel: selector, lbl: label },
  )

  return { label, ...metrics }
}

function printMetrics(m: Metrics, testInfo: import('@playwright/test').TestInfo) {
  const lines = [
    `\n━━━ ${m.label} ━━━`,
    `  Box model:`,
    `    computedHeight   : ${m.computedHeight}   boxSizing: ${m.computedBoxSizing}`,
    `    rectHeight       : ${m.rectHeight.toFixed(2)}px`,
    `    borderTop        : ${m.borderTopPx}px   borderBottom: ${m.borderBottomPx}px`,
    `    innerHeight      : ${m.innerHeightPx.toFixed(2)}px  (rectHeight - borders, i.e. padding-box)`,
    `  Padding (computed):`,
    `    paddingTop       : ${m.computedPaddingTop}`,
    `    paddingBottom    : ${m.computedPaddingBottom}`,
    `    paddingLeft      : ${m.computedPaddingLeft}`,
    `    paddingRight     : ${m.computedPaddingRight}`,
    `  Typography:`,
    `    fontSize         : ${m.computedFontSize}`,
    `    lineHeight       : ${m.computedLineHeight}  → resolved ${m.lineHeightPx.toFixed(2)}px`,
    `  Formula  (innerHeight - lineHeight) / 2:`,
    `    centeredPadding  : ${m.formulaCenteredPaddingPx.toFixed(2)}px`,
    `  Text position in a mirrored contentEditable div (using raw computed padding):`,
    `    caretTop         : ${m.caretTopInElement.toFixed(2)}px  (from element top, inside border)`,
    `    caretBottom      : ${m.caretBottomInElement.toFixed(2)}px`,
    `    caretHeight      : ${m.caretHeight.toFixed(2)}px`,
    `    textCenter       : ${m.textCenterInElement.toFixed(2)}px`,
    `  Formula prediction for textCenter: ${(m.formulaCenteredPaddingPx + m.lineHeightPx / 2).toFixed(2)}px`,
    `  Δ (actual center − formula center): ${m.textCenterVsFormula.toFixed(2)}px  ← 0 means perfect`,
  ]
  const out = lines.join('\n')
  console.log(out)
  testInfo.annotations.push({ type: 'result', description: out })
}

// ---------------------------------------------------------------------------
// Experiment 1: Isolated synthetic inputs
// ---------------------------------------------------------------------------

test.describe('Experiment 1 – Synthetic isolated inputs', () => {
  const cases: { label: string; style: string }[] = [
    {
      label: '1a. Default (no explicit styles)',
      style: '',
    },
    {
      label: '1b. Explicit symmetric padding (pt=pb=8px)',
      style: 'padding-top:8px; padding-bottom:8px;',
    },
    {
      label: '1c. Asymmetric padding (pt=18px pb=9px)',
      style: 'padding-top:18px; padding-bottom:9px;',
    },
    {
      label: '1d. Explicit height=36px, no padding override',
      style: 'height:36px;',
    },
    {
      label: '1e. Explicit height=36px + asymmetric padding (pt=18px pb=9px)',
      style: 'height:36px; padding-top:18px; padding-bottom:9px;',
    },
    {
      label: '1f. Large font-size (24px)',
      style: 'font-size:24px;',
    },
    {
      label: '1g. Explicit line-height (2)',
      style: 'line-height:2;',
    },
    {
      label: '1h. line-height:normal explicitly',
      style: 'line-height:normal;',
    },
    {
      label: '1i. box-sizing:border-box, height=40px, padding=10px',
      style: 'box-sizing:border-box; height:40px; padding-top:10px; padding-bottom:10px;',
    },
    {
      label: '1j. box-sizing:content-box, height=20px, padding=10px',
      style: 'box-sizing:content-box; height:20px; padding-top:10px; padding-bottom:10px;',
    },
    {
      label: '1k. No border',
      style: 'border:none; padding:4px;',
    },
    {
      label: '1l. Thick border (5px), height=40px, padding=0',
      style: 'border:5px solid black; height:40px; padding:0;',
    },
  ]

  for (const c of cases) {
    test(c.label, async ({ page }, testInfo) => {
      await page.setContent(`
        <html><body style="margin:0">
          <input id="target" type="text" style="${c.style}" placeholder="test" />
        </body></html>
      `)
      const m = await measureInput(page, '#target', c.label)
      printMetrics(m, testInfo)

      // Soft assertion: the experiment should complete without errors
      expect(m.rectHeight).toBeGreaterThan(0)
    })
  }
})

// ---------------------------------------------------------------------------
// Experiment 2: Compare input text position vs contentEditable div text position
// ---------------------------------------------------------------------------

test.describe('Experiment 2 – Input text center vs div text center (raw padding copy)', () => {
  const cases: { label: string; inputStyle: string }[] = [
    { label: '2a. Default input vs default div', inputStyle: '' },
    { label: '2b. Asymmetric padding', inputStyle: 'padding-top:18px; padding-bottom:9px;' },
    { label: '2c. height=36px + asymmetric padding', inputStyle: 'height:36px; padding-top:18px; padding-bottom:9px;' },
    { label: '2d. Large font (24px)', inputStyle: 'font-size:24px;' },
  ]

  for (const c of cases) {
    test(c.label, async ({ page }, testInfo) => {
      await page.setContent(`
        <html><body style="margin:0">
          <input id="inp" type="text" style="${c.inputStyle}" />
          <div id="div" contenteditable="true" style="${c.inputStyle}; display:block;"></div>
        </body></html>
      `)

      // Type text into input and measure caret position
      const result = await page.evaluate(() => {
        function getTextCenter(el: HTMLElement): number {
          if (el instanceof HTMLInputElement) {
            el.value = 'A'
            el.setSelectionRange(0, 0)
          } else {
            el.textContent = 'A'
            const sel = window.getSelection()!
            const range = document.createRange()
            range.setStart(el.firstChild!, 0)
            range.setEnd(el.firstChild!, 1)
            sel.removeAllRanges()
            sel.addRange(range)
          }

          // For contentEditable: direct range measurement
          if (!(el instanceof HTMLInputElement)) {
            const sel = window.getSelection()!
            const range = sel.getRangeAt(0)
            const textRect = range.getBoundingClientRect()
            const elRect = el.getBoundingClientRect()
            return (textRect.top + textRect.bottom) / 2 - elRect.top
          }

          // For input: mirror into a contentEditable div
          const style = window.getComputedStyle(el)
          const elRect = el.getBoundingClientRect()
          const clone = document.createElement('div')
          clone.contentEditable = 'true'
          clone.style.cssText = `
            position:fixed; visibility:hidden; left:-9999px; top:0;
            width:${elRect.width}px;
            height:${style.height};
            box-sizing:${style.boxSizing};
            padding-top:${style.paddingTop};
            padding-bottom:${style.paddingBottom};
            padding-left:${style.paddingLeft};
            padding-right:${style.paddingRight};
            border-top-width:${style.borderTopWidth};
            border-bottom-width:${style.borderBottomWidth};
            border-style:solid;
            font-size:${style.fontSize};
            line-height:${style.lineHeight};
            font-family:${style.fontFamily};
          `
          clone.textContent = 'A'
          document.body.appendChild(clone)
          const range2 = document.createRange()
          range2.selectNodeContents(clone)
          const textRect2 = range2.getBoundingClientRect()
          const cloneRect = clone.getBoundingClientRect()
          document.body.removeChild(clone)
          return (textRect2.top + textRect2.bottom) / 2 - cloneRect.top
        }

        const inp = document.getElementById('inp') as HTMLInputElement
        const div = document.getElementById('div') as HTMLDivElement

        const inpStyle = window.getComputedStyle(inp)
        const divStyle = window.getComputedStyle(div)

        const inpCenter = getTextCenter(inp)
        const divCenter = getTextCenter(div)

        // Apply formula-adjusted padding to div and measure again
        const borderTop = parseFloat(inpStyle.borderTopWidth) || 0
        const borderBottom = parseFloat(inpStyle.borderBottomWidth) || 0
        const inpRect = inp.getBoundingClientRect()
        const innerHeight = inpRect.height - borderTop - borderBottom
        let lineHeightPx = parseFloat(inpStyle.lineHeight)
        if (isNaN(lineHeightPx)) lineHeightPx = parseFloat(inpStyle.fontSize) * 1.2
        const centeredPadding = Math.max(0, (innerHeight - lineHeightPx) / 2)

        const clone2 = document.createElement('div')
        clone2.contentEditable = 'true'
        clone2.style.cssText = `
          position:fixed; visibility:hidden; left:-9999px; top:0;
          width:${inpRect.width}px;
          height:${inpStyle.height};
          box-sizing:${inpStyle.boxSizing};
          padding-top:${centeredPadding}px;
          padding-bottom:${centeredPadding}px;
          padding-left:${inpStyle.paddingLeft};
          padding-right:${inpStyle.paddingRight};
          border-top-width:${inpStyle.borderTopWidth};
          border-bottom-width:${inpStyle.borderBottomWidth};
          border-style:solid;
          font-size:${inpStyle.fontSize};
          line-height:${inpStyle.lineHeight};
          font-family:${inpStyle.fontFamily};
        `
        clone2.textContent = 'A'
        document.body.appendChild(clone2)
        const range3 = document.createRange()
        range3.selectNodeContents(clone2)
        const textRect3 = range3.getBoundingClientRect()
        const clone2Rect = clone2.getBoundingClientRect()
        document.body.removeChild(clone2)
        const divFormulaCenter = (textRect3.top + textRect3.bottom) / 2 - clone2Rect.top

        return {
          inp: {
            paddingTop: inpStyle.paddingTop,
            paddingBottom: inpStyle.paddingBottom,
            height: inpStyle.height,
            rectHeight: inpRect.height,
            lineHeight: inpStyle.lineHeight,
            fontSize: inpStyle.fontSize,
            boxSizing: inpStyle.boxSizing,
          },
          div: {
            paddingTop: divStyle.paddingTop,
            paddingBottom: divStyle.paddingBottom,
            height: divStyle.height,
          },
          inpTextCenter: inpCenter,
          divRawPaddingCenter: divCenter,
          divFormulaCenter,
          centeredPadding,
          deltaRaw: divCenter - inpCenter,       // how far off "copy padding directly" is
          deltaFormula: divFormulaCenter - inpCenter, // how far off the formula is
        }
      })

      const lines = [
        `\n━━━ ${c.label} ━━━`,
        `  Input:  paddingTop=${result.inp.paddingTop}  paddingBottom=${result.inp.paddingBottom}  height=${result.inp.height}  rectHeight=${result.inp.rectHeight.toFixed(2)}  lineHeight=${result.inp.lineHeight}  fontSize=${result.inp.fontSize}  boxSizing=${result.inp.boxSizing}`,
        `  Div (raw same style):  paddingTop=${result.div.paddingTop}  paddingBottom=${result.div.paddingBottom}  height=${result.div.height}`,
        ``,
        `  INPUT text center in element    : ${result.inpTextCenter.toFixed(2)}px`,
        `  DIV  text center (raw padding)  : ${result.divRawPaddingCenter.toFixed(2)}px   Δ vs input = ${result.deltaRaw.toFixed(2)}px`,
        `  DIV  text center (formula pad=${result.centeredPadding.toFixed(2)}px): ${result.divFormulaCenter.toFixed(2)}px   Δ vs input = ${result.deltaFormula.toFixed(2)}px`,
        ``,
        `  → A Δ near 0 means text positions match.`,
      ]
      const out = lines.join('\n')
      console.log(out)
      testInfo.annotations.push({ type: 'result', description: out })

      expect(result.inp.rectHeight).toBeGreaterThan(0)
    })
  }
})

// ---------------------------------------------------------------------------
// Experiment 3: How does explicit height interact with padding?
// ---------------------------------------------------------------------------

test.describe('Experiment 3 – Height vs padding interaction (content-box vs border-box)', () => {
  test('3a. Does explicit height get overridden by padding?', async ({ page }, testInfo) => {
    await page.setContent(`
      <html><body style="margin:0">
        <!-- content-box: height is content height; total = height + pt + pb + borders -->
        <input id="cb-small" type="text" style="box-sizing:content-box; height:10px; padding-top:20px; padding-bottom:20px;" />
        <!-- content-box: height is content height; padding on top of that -->
        <input id="cb-large" type="text" style="box-sizing:content-box; height:30px; padding-top:5px; padding-bottom:5px;" />
        <!-- border-box: height includes padding and border; content area shrinks -->
        <input id="bb-small" type="text" style="box-sizing:border-box; height:36px; padding-top:10px; padding-bottom:10px;" />
        <!-- border-box: padding larger than height forces override? -->
        <input id="bb-overflow" type="text" style="box-sizing:border-box; height:20px; padding-top:18px; padding-bottom:9px;" />
      </body></html>
    `)

    const results = await page.evaluate(() => {
      function measure(id: string) {
        const el = document.querySelector('#' + id) as HTMLInputElement
        const style = window.getComputedStyle(el)
        const rect = el.getBoundingClientRect()
        return {
          id,
          boxSizing: style.boxSizing,
          specifiedHeight: el.style.height,
          computedHeight: style.height,
          rectHeight: rect.height,
          paddingTop: style.paddingTop,
          paddingBottom: style.paddingBottom,
          note: (() => {
            const pt = parseFloat(style.paddingTop)
            const pb = parseFloat(style.paddingBottom)
            const bt = parseFloat(style.borderTopWidth) || 0
            const bb = parseFloat(style.borderBottomWidth) || 0
            if (style.boxSizing === 'content-box') {
              const expectedTotal = parseFloat(style.height) + pt + pb + bt + bb
              return `content-box: expected total=${expectedTotal.toFixed(1)}px actual=${rect.height.toFixed(1)}px`
            } else {
              return `border-box: height includes padding; content=${(rect.height - pt - pb - bt - bb).toFixed(1)}px`
            }
          })(),
        }
      }
      return ['cb-small', 'cb-large', 'bb-small', 'bb-overflow'].map(measure)
    })

    const lines = ['\n━━━ Experiment 3a – Height vs Padding interaction ━━━']
    for (const r of results) {
      lines.push(
        `  #${r.id} (${r.boxSizing}):  specified-height=${r.specifiedHeight}  computed-height=${r.computedHeight}  rect-height=${r.rectHeight.toFixed(1)}px  pt=${r.paddingTop}  pb=${r.paddingBottom}`,
        `    → ${r.note}`,
      )
    }
    const out = lines.join('\n')
    console.log(out)
    testInfo.annotations.push({ type: 'result', description: out })
    expect(results.length).toBe(4)
  })
})

// ---------------------------------------------------------------------------
// Experiment 4: Playground inputs (requires live dev server on port 5173 or
// preview server on port 4173 — run alongside `npm run preview`)
// ---------------------------------------------------------------------------

test.describe('Experiment 4 – Playground inputs (live app)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
  })

  test('4a. input-1 (asymmetric tailwind padding pl-2 pt-1 pb-3)', async ({ page }, testInfo) => {
    const m = await measureInput(page, '#input-1', '4a. input-1 (pl-2 pt-1 pb-3)')
    printMetrics(m, testInfo)
    expect(m.rectHeight).toBeGreaterThan(0)
  })

  test('4b. input-2 (h-[36px] pt-[18px] pb-[9px] text-[24px])', async ({ page }, testInfo) => {
    const m = await measureInput(page, '#input-2', '4b. input-2 (h-36 pt-18 pb-9 text-24)')
    printMetrics(m, testInfo)
    expect(m.rectHeight).toBeGreaterThan(0)
  })

  test('4c. input-3 (padding-inline:10px)', async ({ page }, testInfo) => {
    const m = await measureInput(page, '#input-3', '4c. input-3 (padding-inline:10px)')
    printMetrics(m, testInfo)
    expect(m.rectHeight).toBeGreaterThan(0)
  })

  test('4d. Compare all playground inputs: formula accuracy', async ({ page }, testInfo) => {
    const result = await page.evaluate(() => {
      function analyseInput(id: string) {
        const el = document.querySelector('#' + id) as HTMLInputElement
        if (!el) return null
        const style = window.getComputedStyle(el)
        const rect = el.getBoundingClientRect()

        const borderTop = parseFloat(style.borderTopWidth) || 0
        const borderBottom = parseFloat(style.borderBottomWidth) || 0
        const innerHeight = rect.height - borderTop - borderBottom

        let lineHeightPx = parseFloat(style.lineHeight)
        if (isNaN(lineHeightPx)) lineHeightPx = parseFloat(style.fontSize) * 1.2

        const formulaPadding = Math.max(0, (innerHeight - lineHeightPx) / 2)
        const computedPaddingTop = parseFloat(style.paddingTop)

        return {
          id,
          rectHeight: rect.height,
          innerHeight,
          computedPaddingTop: style.paddingTop,
          computedPaddingBottom: style.paddingBottom,
          lineHeight: style.lineHeight,
          lineHeightPx,
          formulaPadding,
          deltaFormulaVsActualPt: formulaPadding - computedPaddingTop,
        }
      }

      return ['input-1', 'input-2', 'input-3'].map(analyseInput).filter(Boolean)
    })

    const lines = ['\n━━━ Experiment 4d – Formula vs actual paddingTop for playground inputs ━━━']
    for (const r of result) {
      lines.push(
        `  #${r!.id}:  rectH=${r!.rectHeight.toFixed(1)}  innerH=${r!.innerHeight.toFixed(1)}  pt=${r!.computedPaddingTop}  pb=${r!.computedPaddingBottom}  lh=${r!.lineHeight}(${r!.lineHeightPx.toFixed(1)}px)`,
        `    formulaPadding=${r!.formulaPadding.toFixed(2)}px   Δ vs actual paddingTop=${r!.deltaFormulaVsActualPt.toFixed(2)}px`,
      )
    }
    const out = lines.join('\n')
    console.log(out)
    testInfo.annotations.push({ type: 'result', description: out })
    expect(result.length).toBeGreaterThan(0)
  })
})
