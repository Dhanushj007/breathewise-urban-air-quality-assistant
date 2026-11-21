import { spawn } from 'node:child_process'
import { readFile, unlink } from 'node:fs/promises'
import { resolve } from 'node:path'
import { chromium } from '@playwright/test'

const origin = 'http://127.0.0.1:4175'
const reportPath = resolve('lighthouse-report.json')
const viteCli = resolve('node_modules/vite/bin/vite.js')
const lighthouseCli = resolve('node_modules/lighthouse/cli/index.js')
const preview = spawn(
  process.execPath,
  [viteCli, 'preview', '--host', '127.0.0.1', '--port', '4175', '--strictPort'],
  { stdio: 'ignore', windowsHide: true },
)

function start(command, args, options = {}) {
  const child = spawn(command, args, {
    stdio: 'inherit',
    windowsHide: true,
    detached: process.platform !== 'win32',
    ...options,
  })
  const exited = new Promise((resolveExit, rejectExit) => {
    child.once('error', rejectExit)
    child.once('exit', (code, signal) => resolveExit({ code, signal }))
  })
  return { child, exited }
}

async function stopProcessTree(child) {
  if (child.exitCode !== null || child.killed) return
  if (process.platform === 'win32' && child.pid) {
    const killer = spawn('taskkill', ['/PID', String(child.pid), '/T', '/F'], {
      stdio: 'ignore',
      windowsHide: true,
    })
    await Promise.race([
      new Promise((resolveStop) => {
        killer.once('error', resolveStop)
        killer.once('exit', resolveStop)
      }),
      new Promise((resolveStop) => setTimeout(resolveStop, 2500)),
    ])
    if (killer.exitCode === null) killer.kill()
    child.kill()
  } else if (child.pid) {
    try {
      process.kill(-child.pid, 'SIGTERM')
    } catch {
      child.kill('SIGTERM')
    }
  }
}

async function waitForReport(exited) {
  const reportReady = (async () => {
    for (let attempt = 0; attempt < 120; attempt += 1) {
      try {
        return JSON.parse(await readFile(reportPath, 'utf8'))
      } catch {
        await new Promise((resolveDelay) => setTimeout(resolveDelay, 500))
      }
    }
    throw new Error('Lighthouse did not write its report within 60 seconds.')
  })()
  const outcome = await Promise.race([
    exited.then((result) => ({ type: 'exit', result })),
    reportReady.then((report) => ({ type: 'report', report })),
  ])
  if (outcome.type === 'report') return outcome.report
  if (outcome.result.code !== 0) {
    throw new Error(
      `Lighthouse exited with status ${outcome.result.code ?? outcome.result.signal}.`,
    )
  }
  return JSON.parse(await readFile(reportPath, 'utf8'))
}

try {
  let ready = false
  for (let attempt = 0; attempt < 60; attempt += 1) {
    if (preview.exitCode !== null) throw new Error('Vite preview stopped before it became ready.')
    try {
      const response = await fetch(origin)
      ready = response.ok
      if (ready) break
    } catch {
      await new Promise((resolveDelay) => setTimeout(resolveDelay, 250))
    }
  }
  if (!ready) throw new Error('Vite preview did not become ready for Lighthouse.')

  await unlink(reportPath).catch(() => {})
  const lighthouse = start(
    process.execPath,
    [
      lighthouseCli,
      origin,
      '--only-categories=accessibility,performance',
      '--output=json',
      `--output-path=${reportPath}`,
      '--chrome-flags=--headless --no-sandbox --disable-dev-shm-usage',
      '--quiet',
    ],
    { env: { ...process.env, CHROME_PATH: chromium.executablePath() } },
  )
  const report = await waitForReport(lighthouse.exited)
  await stopProcessTree(lighthouse.child)
  const accessibility = report.categories?.accessibility?.score
  const performance = report.categories?.performance?.score
  if (typeof accessibility !== 'number' || typeof performance !== 'number')
    throw new Error('Lighthouse did not report an accessibility score.')
  const lcp = report.audits?.['largest-contentful-paint']?.numericValue
  const blocking = report.audits?.['total-blocking-time']?.numericValue
  const layoutShift = report.audits?.['cumulative-layout-shift']?.numericValue
  console.log(
    `Lighthouse mobile: accessibility ${Math.round(accessibility * 100)}/100; performance ${Math.round(performance * 100)}/100; LCP ${Math.round(lcp ?? 0)} ms; TBT ${Math.round(blocking ?? 0)} ms; CLS ${(layoutShift ?? 0).toFixed(3)}`,
  )
  if (accessibility < 0.95)
    throw new Error('Lighthouse accessibility score is below the 95/100 release threshold.')
} finally {
  await stopProcessTree(preview)
}
