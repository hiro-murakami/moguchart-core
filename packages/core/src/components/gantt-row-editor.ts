import type {
  GanttCellEditorContext,
  GanttColumnSelectOption,
  GridCellNavigationDirection,
} from '../core/types.js'
import type { MoguchartLocale } from '../core/i18n.js'
import { jaLocale } from '../core/i18n.js'

/**
 * 任意のセル値を複数選択エディタ用の選択配列へ正規化する
 */
export function normalizeMultiselectValue(raw: any): any[] {
  if (Array.isArray(raw)) {
    return [...raw]
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim()
    if (!trimmed) return []
    return trimmed
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)
  }
  if (raw === null || raw === undefined || raw === '') {
    return []
  }
  return [raw]
}

export interface MultiselectEditorHandle {
  element: HTMLElement
  destroy: () => void
}

/**
 * 組み込みの複数選択（multiselect）インラインセルエディタを生成する。
 * セル内に選択済みチップを表示し、body 直下のフローティングポップオーバーに
 * 検索入力・チェックボックス一覧・確定／クリアボタンを配置する。
 */
export function createBuiltinMultiselectEditor(
  context: GanttCellEditorContext,
  options: GanttColumnSelectOption[],
  locale?: MoguchartLocale,
): MultiselectEditorHandle {
  const currentLocale = locale ?? jaLocale
  const isDark = context.theme === 'dark'
  const selectedKeys = new Set<string>(normalizeMultiselectValue(context.value).map((v) => String(v)))
  const optionByKey = new Map<string, GanttColumnSelectOption>()
  for (const opt of options) {
    optionByKey.set(String(opt.value), opt)
  }

  let isClosed = false
  let searchQuery = ''

  const getSelectedValues = (): any[] => {
    const result: any[] = []
    for (const key of selectedKeys) {
      const opt = optionByKey.get(key)
      result.push(opt ? opt.value : key)
    }
    return result
  }

  const syncValue = () => {
    context.onChange?.(getSelectedValues())
  }

  // セル内のチップ表示ホスト
  const anchorEl = document.createElement('div')
  anchorEl.className = 'grid-cell-editor grid-cell-multiselect-anchor'
  anchorEl.tabIndex = 0
  anchorEl.style.cssText = `
    width: 100%;
    height: 100%;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 3px;
    padding: 0 4px;
    box-sizing: border-box;
    overflow: hidden;
    border-radius: 3px;
    border: 1.5px solid var(--moguchart-editor-border, ${isDark ? '#60a5fa' : '#3b82f6'});
    background: var(--moguchart-editor-bg, ${isDark ? '#1e293b' : '#ffffff'});
    color: var(--moguchart-editor-text, ${isDark ? '#f8fafc' : '#0f172a'});
    font-size: calc(11px * var(--moguchart-font-scale, 1));
    cursor: pointer;
    outline: none;
  `

  // フローティングポップオーバー
  const popover = document.createElement('div')
  popover.className = 'moguchart-multiselect-popover'
  popover.setAttribute('role', 'listbox')
  popover.setAttribute('aria-multiselectable', 'true')
  popover.style.cssText = `
    position: fixed;
    z-index: 10000;
    min-width: 200px;
    max-width: 300px;
    border-radius: 6px;
    border: 1px solid ${isDark ? '#334155' : '#cbd5e1'};
    background: ${isDark ? '#1e293b' : '#ffffff'};
    color: ${isDark ? '#f8fafc' : '#0f172a'};
    box-shadow: 0 8px 24px rgba(0, 0, 0, ${isDark ? '0.45' : '0.16'});
    padding: 6px;
    box-sizing: border-box;
    font-family: inherit;
    font-size: 12px;
  `

  const searchInput = document.createElement('input')
  searchInput.type = 'text'
  searchInput.className = 'moguchart-multiselect-search'
  searchInput.placeholder =
    currentLocale.grid?.multiselectSearchPlaceholder ?? '検索...'
  searchInput.autocomplete = 'off'
  searchInput.style.cssText = `
    width: 100%;
    box-sizing: border-box;
    padding: 4px 8px;
    margin-bottom: 6px;
    border-radius: 4px;
    border: 1px solid ${isDark ? '#475569' : '#cbd5e1'};
    background: ${isDark ? '#0f172a' : '#f8fafc'};
    color: ${isDark ? '#f8fafc' : '#0f172a'};
    font-size: 12px;
    outline: none;
  `

  const listEl = document.createElement('div')
  listEl.className = 'moguchart-multiselect-list'
  listEl.style.cssText = `
    max-height: 180px;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 2px;
  `

  const footerEl = document.createElement('div')
  footerEl.style.cssText = `
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 6px;
    margin-top: 6px;
    padding-top: 6px;
    border-top: 1px solid ${isDark ? '#334155' : '#e2e8f0'};
  `

  const clearBtn = document.createElement('button')
  clearBtn.type = 'button'
  clearBtn.textContent = currentLocale.grid?.multiselectClear ?? 'クリア'
  clearBtn.style.cssText = `
    padding: 3px 8px;
    border-radius: 4px;
    border: 1px solid ${isDark ? '#475569' : '#cbd5e1'};
    background: transparent;
    color: ${isDark ? '#cbd5e1' : '#475569'};
    font-size: 11px;
    cursor: pointer;
  `

  const applyBtn = document.createElement('button')
  applyBtn.type = 'button'
  applyBtn.textContent = currentLocale.grid?.multiselectApply ?? '確定'
  applyBtn.style.cssText = `
    padding: 3px 10px;
    border-radius: 4px;
    border: none;
    background: #3b82f6;
    color: #ffffff;
    font-size: 11px;
    font-weight: 600;
    cursor: pointer;
  `

  footerEl.appendChild(clearBtn)
  footerEl.appendChild(applyBtn)
  popover.appendChild(searchInput)
  popover.appendChild(listEl)
  popover.appendChild(footerEl)

  const renderAnchorChips = () => {
    anchorEl.innerHTML = ''
    const vals = getSelectedValues()
    if (vals.length === 0) {
      const placeholder = document.createElement('span')
      placeholder.textContent = '-'
      placeholder.style.opacity = '0.5'
      anchorEl.appendChild(placeholder)
      return
    }
    for (const v of vals) {
      const opt = optionByKey.get(String(v))
      const chip = document.createElement('span')
      chip.className = 'moguchart-multiselect-chip'
      chip.textContent = opt ? opt.label : String(v)
      chip.style.cssText = `
        display: inline-flex;
        align-items: center;
        padding: 1px 5px;
        border-radius: 3px;
        background: ${isDark ? 'rgba(96, 165, 250, 0.22)' : 'rgba(59, 130, 246, 0.12)'};
        color: ${isDark ? '#bfdbfe' : '#1d4ed8'};
        white-space: nowrap;
        flex-shrink: 0;
      `
      anchorEl.appendChild(chip)
    }
  }

  const renderOptions = () => {
    listEl.innerHTML = ''
    const q = searchQuery.trim().toLowerCase()
    const filtered = q
      ? options.filter(
          (opt) =>
            opt.label.toLowerCase().includes(q) || String(opt.value).toLowerCase().includes(q),
        )
      : options

    if (filtered.length === 0) {
      const empty = document.createElement('div')
      empty.textContent = currentLocale.grid?.multiselectEmpty ?? '該当する項目がありません'
      empty.style.cssText = `
        padding: 8px;
        text-align: center;
        opacity: 0.65;
        font-size: 11px;
      `
      listEl.appendChild(empty)
      return
    }

    for (const opt of filtered) {
      const key = String(opt.value)
      const labelEl = document.createElement('label')
      labelEl.setAttribute('role', 'option')
      labelEl.setAttribute('aria-selected', selectedKeys.has(key) ? 'true' : 'false')
      labelEl.style.cssText = `
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 4px 6px;
        border-radius: 4px;
        cursor: pointer;
        user-select: none;
        background: ${selectedKeys.has(key) ? (isDark ? 'rgba(96,165,250,0.16)' : 'rgba(59,130,246,0.08)') : 'transparent'};
      `
      const checkbox = document.createElement('input')
      checkbox.type = 'checkbox'
      checkbox.checked = selectedKeys.has(key)
      checkbox.value = key
      checkbox.style.margin = '0'
      checkbox.addEventListener('change', () => {
        if (checkbox.checked) {
          selectedKeys.add(key)
        } else {
          selectedKeys.delete(key)
        }
        renderAnchorChips()
        renderOptions()
        syncValue()
      })

      const textSpan = document.createElement('span')
      textSpan.textContent = opt.label
      textSpan.style.cssText = 'overflow: hidden; text-overflow: ellipsis; white-space: nowrap;'

      labelEl.appendChild(checkbox)
      labelEl.appendChild(textSpan)
      listEl.appendChild(labelEl)
    }
  }

  const positionPopover = () => {
    const rect = anchorEl.getBoundingClientRect()
    const viewportW = window.innerWidth || 1024
    const viewportH = window.innerHeight || 768
    const popWidth = Math.max(200, Math.min(300, rect.width || 220))
    popover.style.width = `${popWidth}px`

    let left = rect.left
    if (left + popWidth > viewportW - 8) {
      left = Math.max(8, viewportW - popWidth - 8)
    }
    popover.style.left = `${Math.max(8, left)}px`

    const estimatedHeight = 250
    if (rect.bottom + estimatedHeight > viewportH - 8 && rect.top > estimatedHeight) {
      popover.style.top = `${Math.max(8, rect.top - estimatedHeight - 4)}px`
    } else {
      popover.style.top = `${rect.bottom + 2}px`
    }
  }

  const destroy = () => {
    if (isClosed) return
    isClosed = true
    window.removeEventListener('pointerdown', handleOutsidePointerDown, true)
    if (popover.parentNode) {
      popover.parentNode.removeChild(popover)
    }
  }

  const finishCommit = (navDir?: GridCellNavigationDirection) => {
    if (isClosed) return
    const nextVal = getSelectedValues()
    destroy()
    context.commit(nextVal, navDir)
  }

  const finishCancel = () => {
    if (isClosed) return
    destroy()
    context.cancel()
  }

  const handleOutsidePointerDown = (e: PointerEvent) => {
    const path = typeof e.composedPath === 'function' ? e.composedPath() : []
    if (path.includes(popover) || path.includes(anchorEl)) return
    finishCommit()
  }

  const handleKeyDown = (e: KeyboardEvent) => {
    e.stopPropagation()
    if (e.isComposing || e.keyCode === 229) return
    if (e.key === 'Escape') {
      e.preventDefault()
      finishCancel()
    } else if (e.key === 'Tab') {
      e.preventDefault()
      finishCommit(e.shiftKey ? 'prev' : 'next')
    } else if (e.key === 'Enter') {
      e.preventDefault()
      finishCommit(e.shiftKey ? 'up' : 'down')
    }
  }

  searchInput.addEventListener('input', () => {
    searchQuery = searchInput.value
    renderOptions()
  })
  searchInput.addEventListener('keydown', handleKeyDown)
  anchorEl.addEventListener('keydown', handleKeyDown)
  popover.addEventListener('pointerdown', (e) => e.stopPropagation())
  popover.addEventListener('click', (e) => e.stopPropagation())

  clearBtn.addEventListener('click', (e) => {
    e.stopPropagation()
    selectedKeys.clear()
    renderAnchorChips()
    renderOptions()
    syncValue()
  })

  applyBtn.addEventListener('click', (e) => {
    e.stopPropagation()
    finishCommit()
  })

  renderAnchorChips()
  renderOptions()
  syncValue()

  document.body.appendChild(popover)
  positionPopover()
  window.addEventListener('pointerdown', handleOutsidePointerDown, true)

  queueMicrotask(() => {
    if (!isClosed) {
      positionPopover()
      searchInput.focus({ preventScroll: true })
    }
  })

  return { element: anchorEl, destroy }
}
