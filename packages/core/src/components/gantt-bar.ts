import { LitElement, html, css, nothing, unsafeCSS, type PropertyValues } from 'lit'
import { customElement, property, state } from 'lit/decorators.js'
import type {
  GanttTask,
  GanttChartOption,
  GanttBarLabelPosition,
  DependencyEndpoint,
  TaskProgressChangeEventDetail,
  TaskDeadlineChangeEventDetail,
  TaskFloatInfo,
} from '../core/types.js'
import { jaLocale } from '../core/i18n.js'
import { getPatternStyle } from '../core/patterns.js'
import {
  dateToX,
  xToDate,
  clampProgress,
  calculateTaskDelay,
  calculateTaskDeadline,
  isMilestoneTask,
  sanitizeCssValue,
  sanitizeInlineStyle,
} from '../core/utils.js'
import { DEFAULT_BAR_COLOR, DEFAULT_BAR_HEIGHT, DEFAULT_BAR_MARGIN, DEFAULT_BAR_CORNER_RADIUS } from '../core/constants.js'

/**
 * タスク名ラベルの推定描画幅 (px) を算出する ('auto' 配置モードの判定用)
 */
export function estimateTaskLabelWidth(text: string, fontScale = 1): number {
  if (!text) return 0
  let width = 0
  for (const ch of text) {
    width += ch.charCodeAt(0) > 255 ? 12.5 : 7.5
  }
  return Math.ceil(width * fontScale) + 14
}

@customElement('gantt-bar')
export class GanttBarElement extends LitElement {
  @property({ type: Object }) task!: GanttTask
  @property({ type: Object }) option!: GanttChartOption
  @property({ type: Number }) lane = 0
  @property({ type: Boolean, reflect: true }) selected = false
  @property({ type: Boolean, reflect: true }) focused = false
  @property({ type: Number }) multiDragDx = 0
  @property({ type: Number }) multiDragDy = 0
  @property({ type: Boolean }) multiDragActive = false
  @property({ type: Boolean }) multiDragSameRow = false
  @property({ type: Boolean, reflect: true, attribute: 'connector-drop-target' }) connectorDropTarget = false
  @property({ type: Boolean, reflect: true }) isExporting = false
  @property({ type: Boolean, reflect: true, attribute: 'critical-path' }) isCriticalPath = false
  @property({ type: Boolean, reflect: true, attribute: 'touch-active' }) touchActive = false
  @property({ attribute: false }) floatInfo: TaskFloatInfo | null = null
  @state() private _dragProgress: number | null = null
  @state() private _isDraggingProgress = false
  @state() private _progressHandlePlacement: 'auto' | 'top' | 'bottom' = 'auto'
  @state() private _dragDeadline: Date | null = null
  @state() private _isDraggingDeadline = false
  private _currentDragCursor: string | null = null
  private _dragAnimationFrame: number | null = null
  private _autoScrollTimer: number | null = null
  private _longPressTimer: number | null = null
  private _wasDragging = false
  private _connectorEdgeThreshold = 30
  /** 進捗ノブを上下に表示するために必要な最小クリアランス (px) */
  private static readonly PROGRESS_HANDLE_CLEARANCE = 12

  static styles = css`
    :host {
      display: block;
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
      user-select: none;
      -webkit-user-select: none;
    }
    :host([isexporting]) *,
    :host([isexporting]) .bar,
    :host([isexporting]) .task-group {
      box-shadow: none !important;
    }
    .task-group {
      position: absolute;
      box-sizing: border-box;
      pointer-events: auto;
      z-index: 3;
      user-select: none;
      -webkit-user-select: none;
    }
    :host([selected]) .task-group {
      z-index: 4;
    }
    .task-group:hover {
      z-index: 50;
    }
    .task-group.dragging {
      opacity: 0.5;
      z-index: 15;
    }
    .task-group.touch-dragging {
      opacity: 0.85;
      z-index: 25;
      filter: drop-shadow(0 6px 14px rgba(0, 0, 0, 0.35));
    }
    .bar {
      cursor: grab;
      width: 100%;
      height: 100%;
      position: absolute;
      top: 0;
      left: 0;
      background-color: ${unsafeCSS(DEFAULT_BAR_COLOR)};
      user-select: none;
      -webkit-user-select: none;
    }
    .bar.summary-bar {
      cursor: default !important;
      background-color: var(--moguchart-summary-bar-color, #334155);
      clip-path: polygon(
        0% 0%,
        100% 0%,
        100% 100%,
        calc(100% - 6px) 55%,
        6px 55%,
        0% 100%
      );
    }
    .bar.milestone-bar {
      background-color: var(--moguchart-milestone-bar-color, #8b5cf6);
      transform: rotate(45deg) scale(0.76);
      border-radius: 2px;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.25);
    }
    :host([selected]) .bar.milestone-bar {
      outline: 2px solid #3b82f6;
      outline-offset: 1px;
      box-shadow: 0 0 8px rgba(59, 130, 246, 0.6);
    }
    :host([focused]) .bar.milestone-bar {
      outline: 2px dashed #3b82f6;
      outline-offset: 2px;
    }
    :host([selected]) .bar {
      outline: 2px solid #3b82f6;
      outline-offset: 1px;
      box-shadow: 0 0 8px rgba(59, 130, 246, 0.5);
    }
    :host([focused]) .bar {
      outline: 2px dashed #3b82f6;
      outline-offset: 2px;
    }
    :host([selected][focused]) .bar {
      outline: 2px solid #3b82f6;
      outline-offset: 1px;
      box-shadow: 0 0 8px rgba(59, 130, 246, 0.5);
    }
    .handle-left,
    .handle-right {
      background: transparent;
      cursor: col-resize;
      position: absolute;
      top: 0;
      bottom: 0;
      width: 10px;
      z-index: 11;
      touch-action: none;
    }
    .handle-left {
      left: 0px;
    }
    .handle-right {
      right: 0px;
    }
    .handle-left:hover,
    .handle-right:hover {
      background: rgba(255, 255, 255, 0.3);
    }
    :host([touch-active][selected]) .handle-left::after,
    :host([touch-active][selected]) .handle-right::after {
      content: '';
      position: absolute;
      top: 50%;
      transform: translateY(-50%);
      width: 2px;
      height: 55%;
      max-height: 12px;
      border-radius: 1px;
      background: rgba(255, 255, 255, 0.85);
      box-shadow: 0 0 2px rgba(0, 0, 0, 0.45);
      pointer-events: none;
    }
    :host([touch-active][selected]) .handle-left::after {
      left: 2px;
    }
    :host([touch-active][selected]) .handle-right::after {
      right: 2px;
    }
    :host([touch-active][selected]) .handle-left::before,
    :host([touch-active][selected]) .handle-right::before {
      content: '';
      position: absolute;
      top: -4px;
      bottom: -4px;
      width: 18px;
    }
    :host([touch-active][selected]) .handle-left::before {
      left: -8px;
    }
    :host([touch-active][selected]) .handle-right::before {
      right: -8px;
    }
    @media (pointer: coarse) {
      :host([selected]) .handle-left::after,
      :host([selected]) .handle-right::after {
        content: '';
        position: absolute;
        top: 50%;
        transform: translateY(-50%);
        width: 2px;
        height: 55%;
        max-height: 12px;
        border-radius: 1px;
        background: rgba(255, 255, 255, 0.85);
        box-shadow: 0 0 2px rgba(0, 0, 0, 0.45);
        pointer-events: none;
      }
      :host([selected]) .handle-left::after {
        left: 2px;
      }
      :host([selected]) .handle-right::after {
        right: 2px;
      }
      .handle-left::before,
      .handle-right::before {
        content: '';
        position: absolute;
        top: -4px;
        bottom: -4px;
        width: 18px;
      }
      .handle-left::before {
        left: -8px;
      }
      .handle-right::before {
        right: -8px;
      }
    }
    .connector-left,
    .connector-right {
      position: absolute;
      top: 50%;
      width: 10px;
      height: 10px;
      border-radius: 50%;
      background: #3b82f6;
      border: 2px solid #fff;
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.25);
      transform: translateY(-50%);
      cursor: crosshair;
      z-index: 10;
      opacity: 0;
      transition: opacity 0.15s ease;
      pointer-events: auto;
      touch-action: none;
    }
    .connector-left::before,
    .connector-right::before {
      content: '';
      position: absolute;
      inset: -6px;
    }
    .connector-left.show-connector,
    .connector-right.show-connector,
    :host([touch-active][selected]) .connector-left,
    :host([touch-active][selected]) .connector-right {
      opacity: 1;
    }
    @media (pointer: coarse) {
      :host([selected]) .connector-left,
      :host([selected]) .connector-right {
        opacity: 1;
      }
      .connector-left::before,
      .connector-right::before {
        inset: -10px;
      }
    }
    .connector-left {
      left: -10px;
    }
    .connector-right {
      right: -10px;
    }
    .connector-left:hover,
    .connector-right:hover {
      background: #2563eb;
      transform: translateY(-50%) scale(1.2);
    }
    :host([connector-drop-target]) .bar {
      outline: 2px solid #3b82f6;
      outline-offset: 2px;
      box-shadow: 0 0 12px rgba(59, 130, 246, 0.6);
    }
    :host([critical-path]) .bar {
      outline: 2px solid var(--critical-path-color, rgba(220, 38, 38, 0.85));
      outline-offset: 1px;
    }
    :host([selected][critical-path]) .bar {
      outline: 2px solid #3b82f6;
      outline-offset: 1px;
      box-shadow: 0 0 8px rgba(59, 130, 246, 0.5);
    }
    .bar-label {
      color: white;
      font-size: calc(12px * var(--moguchart-font-scale, 1));
      pointer-events: none;
      user-select: none;
      -webkit-user-select: none;
      position: absolute;
      top: 2px;
      left: 6px;
      white-space: nowrap;
      z-index: 5;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: calc(100% - 12px);
    }
    .bar-label.pos-right {
      left: calc(100% + 6px);
      top: 50%;
      transform: translateY(-50%);
      color: inherit !important;
      text-shadow: none !important;
      max-width: none;
      overflow: visible;
      text-overflow: clip;
    }
    .bar-label.pos-left {
      left: auto;
      right: calc(100% + 6px);
      top: 50%;
      transform: translateY(-50%);
      color: inherit !important;
      text-shadow: none !important;
      max-width: none;
      overflow: visible;
      text-overflow: clip;
    }
    .task-group.milestone-task-group .bar-label.pos-right {
      left: calc(100% + 6px);
      font-weight: 600;
    }
    .task-group.milestone-task-group .bar-label.pos-left {
      right: calc(100% + 6px);
      font-weight: 600;
    }
    :host([isexporting]) .bar,
    :host([isexporting]) .bar * {
      text-overflow: clip !important;
    }
    .progress-bar {
      position: absolute;
      top: 0;
      left: 0;
      height: 100%;
      pointer-events: none;
      background-color: var(--moguchart-progress-color, rgba(0, 0, 0, 0.18));
      border-radius: inherit;
      transition: width 0.05s ease;
      z-index: 2;
    }
    .bar.summary-bar .progress-bar {
      background-color: var(
        --moguchart-summary-progress-color,
        rgba(255, 255, 255, 0.28)
      );
    }
    .progress-bar.dragging {
      transition: none;
    }
    .progress-bar.indicator-bottom {
      top: auto;
      bottom: 0;
      height: 4px;
      border-top-left-radius: 0;
      border-top-right-radius: 0;
    }
    .progress-bar.indicator-top {
      top: 0;
      bottom: auto;
      height: 4px;
      border-bottom-left-radius: 0;
      border-bottom-right-radius: 0;
    }
    .handle-progress {
      position: absolute;
      top: 0;
      bottom: 0;
      width: 14px;
      margin-left: -7px;
      z-index: 12;
      pointer-events: none;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: flex-end;
      user-select: none;
      opacity: 0;
      transition: opacity 0.15s ease;
    }
    .handle-progress.flip-top {
      justify-content: flex-start;
    }
    .task-group:hover .handle-progress,
    :host([touch-active][selected]) .handle-progress,
    .handle-progress.dragging {
      opacity: 1;
    }
    .handle-left:hover ~ .handle-progress:not(.dragging),
    .handle-right:hover ~ .handle-progress:not(.dragging) {
      opacity: 0.35;
    }
    @media (pointer: coarse) {
      :host([selected]) .handle-progress {
        opacity: 1;
      }
    }
    .handle-progress-line {
      position: absolute;
      top: 0;
      bottom: 0;
      left: 6px;
      width: 2px;
      background: rgba(255, 255, 255, 0.9);
      box-shadow: 0 0 2px rgba(0, 0, 0, 0.7);
      pointer-events: none;
      transition: opacity 0.15s ease;
    }
    .handle-progress.at-start:not(.dragging) .handle-progress-line,
    .handle-progress.at-end:not(.dragging) .handle-progress-line {
      opacity: 0;
    }
    .handle-progress-knob {
      position: relative;
      box-sizing: border-box;
      width: 10px;
      height: 11px;
      margin-bottom: -7px;
      background: var(--moguchart-progress-handle, #3b82f6);
      border: 1.5px solid #ffffff;
      border-radius: 5px 5px 2px 2px;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.6);
      transition: transform 0.15s ease, background-color 0.15s ease;
      pointer-events: auto;
      cursor: ew-resize;
      z-index: 1;
      touch-action: none;
    }
    .handle-progress.flip-top .handle-progress-knob {
      margin-bottom: 0;
      margin-top: -7px;
      border-radius: 2px 2px 5px 5px;
    }
    .handle-progress-knob::before {
      content: '';
      position: absolute;
      top: -1px;
      bottom: -5px;
      left: -4px;
      right: -4px;
    }
    .handle-progress.flip-top .handle-progress-knob::before {
      top: -5px;
      bottom: -1px;
    }
    .handle-progress.at-start .handle-progress-knob::before {
      left: 0;
    }
    .handle-progress.at-end .handle-progress-knob::before {
      right: 0;
    }
    :host([touch-active]) .handle-progress-knob::before {
      top: -2px;
      bottom: -9px;
      left: -8px;
      right: -8px;
    }
    :host([touch-active]) .handle-progress.flip-top .handle-progress-knob::before {
      top: -9px;
      bottom: -2px;
    }
    :host([touch-active]) .handle-progress.at-start .handle-progress-knob::before {
      left: -2px;
    }
    :host([touch-active]) .handle-progress.at-end .handle-progress-knob::before {
      right: -2px;
    }
    @media (pointer: coarse) {
      .handle-progress-knob::before {
        top: -2px;
        bottom: -9px;
        left: -8px;
        right: -8px;
      }
      .handle-progress.flip-top .handle-progress-knob::before {
        top: -9px;
        bottom: -2px;
      }
      .handle-progress.at-start .handle-progress-knob::before {
        left: -2px;
      }
      .handle-progress.at-end .handle-progress-knob::before {
        right: -2px;
      }
    }
    .handle-progress:hover .handle-progress-knob,
    .handle-progress.dragging .handle-progress-knob {
      transform: scale(1.25);
      background: #2563eb;
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.8);
    }
    .handle-progress:hover .handle-progress-line,
    .handle-progress.dragging .handle-progress-line {
      background: #ffffff;
      box-shadow: 0 0 4px rgba(59, 130, 246, 0.8);
    }
    .progress-label {
      position: absolute;
      font-size: calc(11px * var(--moguchart-font-scale, 1));
      font-weight: bold;
      pointer-events: none;
      user-select: none;
      white-space: nowrap;
      z-index: 6;
      line-height: 1;
    }
    .progress-label.pos-inside {
      right: 6px;
      top: 50%;
      transform: translateY(-50%);
      color: rgba(255, 255, 255, 0.95);
      text-shadow: 0 1px 2px rgba(0, 0, 0, 0.6);
    }
    .progress-label.pos-center {
      left: 50%;
      top: 50%;
      transform: translate(-50%, -50%);
      color: rgba(255, 255, 255, 0.95);
      text-shadow: 0 1px 2px rgba(0, 0, 0, 0.6);
    }
    .progress-label.pos-right {
      left: calc(100% + 6px);
      top: 50%;
      transform: translateY(-50%);
      color: inherit;
    }
    .progress-label.pos-left {
      right: calc(100% + 6px);
      top: 50%;
      transform: translateY(-50%);
      color: inherit;
    }
    .task-group.summary-task-group .progress-label.pos-inside {
      top: 28%;
      right: 10px;
    }
    .task-group.summary-task-group .progress-label.pos-center {
      top: 28%;
    }
    .task-group.summary-task-group .progress-label.pos-right {
      top: 28%;
    }
    .task-group.summary-task-group .progress-label.pos-left {
      top: 28%;
    }
    @keyframes pop-in {
      0% {
        transform: scale(0.5);
        opacity: 0;
      }
      60% {
        transform: scale(1.1);
      }
      100% {
        transform: scale(1);
        opacity: 1;
      }
    }
    @keyframes fade-out {
      0% {
        transform: scale(1);
        opacity: 1;
      }
      100% {
        transform: scale(0.5);
        opacity: 0;
      }
    }
    @keyframes collab-pulse {
      0%,
      100% {
        outline-offset: 2px;
        filter: brightness(1);
      }
      50% {
        outline-offset: 3px;
        filter: brightness(1.08);
      }
    }
    .baseline-group {
      position: absolute;
      box-sizing: border-box;
      pointer-events: auto;
      z-index: 2;
    }
    .baseline-group.baseline-overlay {
      opacity: 0.4;
      z-index: 1;
      border: 1.5px dashed var(--moguchart-baseline-color, #94a3b8);
      border-radius: 4px;
      pointer-events: none;
    }
    .baseline-bar {
      width: 100%;
      height: 100%;
      position: absolute;
      top: 0;
      left: 0;
      background-color: var(--moguchart-baseline-color, #94a3b8);
      opacity: 0.85;
      transition: opacity 0.15s ease;
      cursor: pointer;
    }
    .baseline-group:hover .baseline-bar {
      opacity: 1;
    }
    .baseline-progress-bar {
      position: absolute;
      top: 0;
      left: 0;
      height: 100%;
      background-color: var(--moguchart-baseline-progress-color, rgba(0, 0, 0, 0.28));
      border-radius: inherit;
    }
    .task-group.task-delayed .bar {
      box-shadow: 0 0 0 1.5px var(--moguchart-delay-color, #ef4444);
    }
    .task-group.task-delayed::after {
      content: '';
      position: absolute;
      right: 0;
      top: 0;
      bottom: 0;
      width: 3.5px;
      background-color: var(--moguchart-delay-color, #ef4444);
      border-top-right-radius: inherit;
      border-bottom-right-radius: inherit;
      pointer-events: none;
      z-index: 6;
    }
    .task-group.task-delayed.filtered-out::after {
      opacity: 0.2;
    }
    .task-group.task-overdue .bar {
      box-shadow:
        0 0 0 2px var(--moguchart-overdue-color, #ef4444),
        0 0 8px rgba(239, 68, 68, 0.35);
    }
    .task-group.task-overdue .bar.milestone-bar {
      box-shadow:
        0 0 0 2px var(--moguchart-overdue-color, #ef4444),
        0 0 8px rgba(239, 68, 68, 0.45);
    }
    .deadline-connector {
      position: absolute;
      height: 0;
      border-top: 1.5px dashed var(--moguchart-deadline-color, #f59e0b);
      opacity: 0.75;
      pointer-events: none;
      z-index: 2;
      transform: translateY(-50%);
    }
    .deadline-connector.overdue {
      border-top: 2px dashed var(--moguchart-overdue-color, #ef4444);
      opacity: 0.9;
      z-index: 4;
    }
    .deadline-connector.filtered-out,
    .deadline-marker.filtered-out {
      opacity: 0.2;
    }
    .deadline-marker {
      position: absolute;
      width: 8px;
      margin-left: -6px;
      box-sizing: border-box;
      border-right: 2.5px solid var(--moguchart-deadline-color, #f59e0b);
      border-top: 2px solid var(--moguchart-deadline-color, #f59e0b);
      border-bottom: 2px solid var(--moguchart-deadline-color, #f59e0b);
      border-top-right-radius: 2px;
      border-bottom-right-radius: 2px;
      pointer-events: auto;
      cursor: pointer;
      z-index: 12;
      transition: transform 0.1s ease;
    }
    .deadline-marker.editable {
      cursor: ew-resize;
      touch-action: none;
    }
    .deadline-marker.editable::after {
      content: '';
      position: absolute;
      inset: -4px -5px;
    }
    .deadline-marker.editable:hover,
    .deadline-marker.dragging {
      transform: scaleX(1.15);
      z-index: 55;
    }
    .deadline-marker::before {
      content: '';
      position: absolute;
      right: 1px;
      top: 50%;
      transform: translateY(-50%);
      width: 0;
      height: 0;
      border-top: 4px solid transparent;
      border-bottom: 4px solid transparent;
      border-left: 5px solid var(--moguchart-deadline-color, #f59e0b);
    }
    .deadline-marker.overdue {
      --moguchart-deadline-color: var(--moguchart-overdue-color, #ef4444);
      filter: drop-shadow(0 0 3px rgba(239, 68, 68, 0.45));
    }
    .deadline-overdue-badge {
      position: absolute;
      top: -13px;
      right: -2px;
      background-color: var(--moguchart-overdue-color, #ef4444);
      color: #ffffff;
      font-size: 9px;
      font-weight: 700;
      line-height: 1;
      padding: 2px 3.5px;
      border-radius: 3px;
      white-space: nowrap;
      pointer-events: none;
      box-shadow: 0 1px 2px rgba(0, 0, 0, 0.25);
    }
    .deadline-drag-badge {
      position: absolute;
      bottom: calc(100% + 4px);
      left: 50%;
      transform: translateX(-50%);
      background-color: #1e293b;
      color: #f8fafc;
      font-size: 10px;
      font-weight: 600;
      line-height: 1;
      padding: 3px 6px;
      border-radius: 4px;
      white-space: nowrap;
      pointer-events: none;
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.35);
      z-index: 60;
    }
    .float-bar-total,
    .float-bar-free {
      position: absolute;
      box-sizing: border-box;
      pointer-events: none;
      z-index: 2;
      border-radius: 0 3px 3px 0;
    }
    .float-bar-total {
      background-color: var(--moguchart-total-float-bar-color, var(--moguchart-total-float-color, rgba(148, 163, 184, 0.45)));
      border-top: 1px dashed rgba(100, 116, 139, 0.7);
      border-bottom: 1px dashed rgba(100, 116, 139, 0.7);
      border-right: 2px solid rgba(100, 116, 139, 0.85);
    }
    .float-bar-free {
      background-color: var(--moguchart-free-float-bar-color, var(--moguchart-free-float-color, rgba(56, 189, 248, 0.45)));
      border-top: 1px solid rgba(2, 132, 199, 0.7);
      border-bottom: 1px solid rgba(2, 132, 199, 0.7);
      border-right: 2px solid rgba(2, 132, 199, 0.85);
    }
    .float-bar-total.filtered-out,
    .float-bar-free.filtered-out,
    .float-bar-label.filtered-out {
      opacity: 0.25;
    }
    .float-bar-label {
      position: absolute;
      transform: translateY(-50%);
      padding: 0 4px;
      font-size: calc(10px * var(--moguchart-font-scale, 1));
      font-weight: 600;
      line-height: 1.2;
      white-space: nowrap;
      pointer-events: none;
      z-index: 2;
      color: var(--moguchart-text, #475569);
      opacity: 0.85;
    }
    .float-bar-label.negative {
      color: var(--moguchart-negative-float-bar-color, var(--moguchart-negative-float-color, #ef4444));
      font-weight: 700;
      opacity: 1;
    }
    .task-group.task-negative-float .bar {
      box-shadow: 0 0 0 1.5px var(--moguchart-negative-float-bar-color, var(--moguchart-negative-float-color, #ef4444));
    }
    .task-group.dragging ~ .float-bar-total,
    .task-group.dragging ~ .float-bar-free,
    .task-group.dragging ~ .float-bar-label {
      opacity: 0;
    }
  `

  private getX(date: Date) {
    return dateToX(
      date,
      this.option.calendar.start,
      this.option.calendar.pxPerDay ?? 50,
      this.option.calendar.pxPerMonth,
    )
  }

  private _autoScrollPointerX = 0
  private _autoScrollPointerY = 0

  private safeSetPointerCapture(target: HTMLElement | null | undefined, pointerId: number) {
    if (!target || typeof target.setPointerCapture !== 'function') return
    try {
      target.setPointerCapture(pointerId)
    } catch {
      // 合成イベントや未接続要素での例外を無視
    }
  }

  private safeReleasePointerCapture(target: HTMLElement | null | undefined, pointerId: number) {
    if (!target || typeof target.releasePointerCapture !== 'function') return
    try {
      target.releasePointerCapture(pointerId)
    } catch {
      // 未キャプチャ時の例外を無視
    }
  }

  private updateAutoScrollPointer(clientX: number, clientY: number) {
    this._autoScrollPointerX = clientX
    this._autoScrollPointerY = clientY
  }

  private stopEdgeAutoScroll() {
    if (this._autoScrollTimer !== null) {
      window.clearInterval(this._autoScrollTimer)
      this._autoScrollTimer = null
    }
  }

  private clearLongPressTimer() {
    if (this._longPressTimer !== null) {
      window.clearTimeout(this._longPressTimer)
      this._longPressTimer = null
    }
  }

  private startEdgeAutoScroll(
    initialClientX: number,
    initialClientY: number,
    axes: { allowX: boolean; allowY: boolean },
    onTick: (clientX: number, clientY: number) => void,
  ) {
    this.stopEdgeAutoScroll()
    if (this.option?.calendar?.autoScrollOnDrag === false) return
    this._autoScrollPointerX = initialClientX
    this._autoScrollPointerY = initialClientY

    const chartEl = this.getGanttChartElement() as any
    const scrollContainer = chartEl?.shadowRoot?.querySelector('.scroll-container') as HTMLElement | null
    if (!scrollContainer) return

    const EDGE_THRESHOLD = 44
    const MAX_STEP = 18

    this._autoScrollTimer = window.setInterval(() => {
      if (!scrollContainer.isConnected) {
        this.stopEdgeAutoScroll()
        return
      }
      const rect = scrollContainer.getBoundingClientRect()
      const leftEdge = rect.left + (chartEl?.currentRowHeaderWidth ?? 0)
      const rightEdge = rect.right
      const topEdge = rect.top + (chartEl?.calendarHeight ?? 0)
      const bottomEdge = rect.bottom

      let stepX = 0
      let stepY = 0

      if (axes.allowX && rightEdge > leftEdge) {
        if (this._autoScrollPointerX < leftEdge + EDGE_THRESHOLD && scrollContainer.scrollLeft > 0) {
          const ratio = Math.min(1, Math.max(0.15, (leftEdge + EDGE_THRESHOLD - this._autoScrollPointerX) / EDGE_THRESHOLD))
          stepX = -Math.ceil(MAX_STEP * ratio)
        } else if (this._autoScrollPointerX > rightEdge - EDGE_THRESHOLD) {
          const maxScrollLeft = Math.max(0, scrollContainer.scrollWidth - scrollContainer.clientWidth)
          if (scrollContainer.scrollLeft < maxScrollLeft) {
            const ratio = Math.min(1, Math.max(0.15, (this._autoScrollPointerX - (rightEdge - EDGE_THRESHOLD)) / EDGE_THRESHOLD))
            stepX = Math.ceil(MAX_STEP * ratio)
          }
        }
      }

      if (axes.allowY && bottomEdge > topEdge) {
        if (this._autoScrollPointerY < topEdge + EDGE_THRESHOLD && scrollContainer.scrollTop > 0) {
          const ratio = Math.min(1, Math.max(0.15, (topEdge + EDGE_THRESHOLD - this._autoScrollPointerY) / EDGE_THRESHOLD))
          stepY = -Math.ceil(MAX_STEP * ratio)
        } else if (this._autoScrollPointerY > bottomEdge - EDGE_THRESHOLD) {
          const maxScrollTop = Math.max(0, scrollContainer.scrollHeight - scrollContainer.clientHeight)
          if (scrollContainer.scrollTop < maxScrollTop) {
            const ratio = Math.min(1, Math.max(0.15, (this._autoScrollPointerY - (bottomEdge - EDGE_THRESHOLD)) / EDGE_THRESHOLD))
            stepY = Math.ceil(MAX_STEP * ratio)
          }
        }
      }

      if (stepX === 0 && stepY === 0) return

      const prevLeft = scrollContainer.scrollLeft
      const prevTop = scrollContainer.scrollTop
      if (stepX !== 0) {
        scrollContainer.scrollLeft = Math.max(0, scrollContainer.scrollLeft + stepX)
      }
      if (stepY !== 0) {
        scrollContainer.scrollTop = Math.max(0, scrollContainer.scrollTop + stepY)
      }

      if (scrollContainer.scrollLeft !== prevLeft || scrollContainer.scrollTop !== prevTop) {
        onTick(this._autoScrollPointerX, this._autoScrollPointerY)
      }
    }, 20)
  }

  private setupDragEvents(
    target: HTMLElement,
    pointerId: number,
    onMove: (e: PointerEvent) => void,
    onEnd: (isCancel: boolean, e?: PointerEvent) => void,
  ) {
    const isMatchingPointer = (e: PointerEvent) => {
      if (e.pointerType === 'touch' && pointerId !== 0 && e.pointerId !== pointerId) {
        return false
      }
      return true
    }

    const cleanup = () => {
      this.stopEdgeAutoScroll()
      this.safeReleasePointerCapture(target, pointerId)
      window.removeEventListener('pointermove', handleMove)
      window.removeEventListener('pointerup', handleUp)
      window.removeEventListener('pointercancel', handleCancel)
      window.removeEventListener('keydown', handleKeyDown)
    }

    const handleMove = (e: PointerEvent) => {
      if (!isMatchingPointer(e)) return
      onMove(e)
    }

    const handleUp = (e: PointerEvent) => {
      if (!isMatchingPointer(e)) return
      cleanup()
      onEnd(false, e)
    }

    const handleCancel = (e: PointerEvent) => {
      if (!isMatchingPointer(e)) return
      cleanup()
      onEnd(true, e)
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        cleanup()
        onEnd(true)
      }
    }

    window.addEventListener('pointermove', handleMove)
    window.addEventListener('pointerup', handleUp)
    window.addEventListener('pointercancel', handleCancel)
    window.addEventListener('keydown', handleKeyDown)
  }

  private onResizeStart(e: PointerEvent, handle: 'left' | 'right') {
    e.stopPropagation()
    this.syncTouchActive(e)
    if (e.pointerType === 'touch' && e.cancelable) {
      e.preventDefault()
    }
    const target = e.target as HTMLElement

    const movable = this.task.movable ?? 'both'
    const resizable = this.task.resizable

    let canResize = !this.option.readOnly
    if (canResize) {
      if (resizable !== undefined) {
        canResize = resizable
      } else {
        canResize = !(movable === 'y' || movable === 'none')
      }
    }

    if (!canResize) return

    const barEl = this.shadowRoot?.querySelector('.bar') as HTMLElement
    if (!barEl) {
      return
    }
    barEl.style.pointerEvents = 'none'

    const taskGroup = this.shadowRoot?.querySelector('.task-group') as HTMLElement
    taskGroup?.classList.add('dragging')

    this.safeSetPointerCapture(target, e.pointerId)
    const chartEl = this.getGanttChartElement()
    const scrollContainer = chartEl?.shadowRoot?.querySelector('.scroll-container') as HTMLElement | null
    const initialScrollLeft = scrollContainer?.scrollLeft ?? 0

    const startX = e.clientX
    const originalStart = new Date(this.task.start)
    const originalEnd = new Date(this.task.end)
    let currentStart = new Date(originalStart)
    let currentEnd = new Date(originalEnd)
    let hasAppliedResize = false

    const applyResizeAt = (clientX: number, clientY: number) => {
      const scrollDeltaX = (scrollContainer?.scrollLeft ?? 0) - initialScrollLeft
      const deltaX = clientX - startX + scrollDeltaX

      let newStart = new Date(originalStart)
      let newEnd = new Date(originalEnd)

      const pxPerDay = this.option.calendar.pxPerDay ?? 50
      const pxPerMonth = this.option.calendar.pxPerMonth
      const snapDuration = Math.max(this.option.snapDuration ?? 1440, 1)

      if (!pxPerMonth) {
        const pxPerMinute = pxPerDay / (24 * 60)
        const snapPx = pxPerMinute * snapDuration
        const snappedDeltaX = Math.round(deltaX / snapPx) * snapPx
        const minutesDiff = Math.round(snappedDeltaX / pxPerMinute)

        if (handle === 'left') {
          newStart = new Date(originalStart.getTime() + minutesDiff * 60 * 1000)
          if (newStart >= newEnd) {
            newStart = new Date(newEnd.getTime() - snapDuration * 60 * 1000)
          }
        } else {
          newEnd = new Date(originalEnd.getTime() + minutesDiff * 60 * 1000)
          if (newEnd <= newStart) {
            newEnd = new Date(newStart.getTime() + snapDuration * 60 * 1000)
          }
        }
      } else {
        const originalStartXBase = this.getX(originalStart)
        const originalEndXBase = this.getX(originalEnd)

        if (handle === 'left') {
          const rawNewStart = xToDate(originalStartXBase + deltaX, this.option.calendar.start, pxPerDay, pxPerMonth)
          if (rawNewStart.getDate() > 15) rawNewStart.setMonth(rawNewStart.getMonth() + 1)
          rawNewStart.setDate(1)
          rawNewStart.setHours(0, 0, 0, 0)
          newStart = rawNewStart
          if (newStart >= newEnd) {
            newStart = new Date(newEnd)
            newStart.setMonth(newStart.getMonth() - 1)
          }
        } else {
          const rawNewEnd = xToDate(originalEndXBase + deltaX, this.option.calendar.start, pxPerDay, pxPerMonth)
          if (rawNewEnd.getDate() > 15) rawNewEnd.setMonth(rawNewEnd.getMonth() + 1)
          rawNewEnd.setDate(1)
          rawNewEnd.setHours(0, 0, 0, 0)
          newEnd = rawNewEnd
          if (newEnd <= newStart) {
            newEnd = new Date(newStart)
            newEnd.setMonth(newEnd.getMonth() + 1)
          }
        }
      }

      if (
        hasAppliedResize &&
        newStart.getTime() === currentStart.getTime() &&
        newEnd.getTime() === currentEnd.getTime()
      ) {
        return
      }
      hasAppliedResize = true
      currentStart = newStart
      currentEnd = newEnd

      if (taskGroup) {
        const newX = this.getX(newStart)
        const newWidth = this.getX(newEnd) - newX
        taskGroup.style.left = `${newX}px`
        taskGroup.style.width = `${newWidth}px`
      }

      if (this._dragAnimationFrame) {
        cancelAnimationFrame(this._dragAnimationFrame)
      }

      this._dragAnimationFrame = requestAnimationFrame(() => {
        const barRect = taskGroup?.getBoundingClientRect()
        this.dispatchEvent(
          new CustomEvent('task-update', {
            detail: {
              ...this.task,
              start: newStart,
              end: newEnd,
              dy: 0,
              isDragging: true,
              x: clientX,
              y: clientY,
              barX: barRect ? barRect.left + barRect.width / 2 : undefined,
              barTop: barRect?.top,
              barBottom: barRect?.bottom,
            },
            bubbles: true,
            composed: true,
          }),
        )
      })
    }

    this.startEdgeAutoScroll(
      e.clientX,
      e.clientY,
      { allowX: true, allowY: false },
      (cx, cy) => applyResizeAt(cx, cy),
    )

    this.setupDragEvents(
      target,
      e.pointerId,
      (moveEvent) => {
        this.updateAutoScrollPointer(moveEvent.clientX, moveEvent.clientY)
        applyResizeAt(moveEvent.clientX, moveEvent.clientY)
      },
      (isCancel) => {
        taskGroup?.classList.remove('dragging')
        barEl.style.pointerEvents = ''
        if (this._dragAnimationFrame) {
          cancelAnimationFrame(this._dragAnimationFrame)
          this._dragAnimationFrame = null
        }

        if (isCancel) {
          // キャンセル時：元の位置に戻してからLitの再描画を要求
          if (taskGroup) {
            const originalX = this.getX(originalStart)
            const originalWidth = this.getX(originalEnd) - originalX
            taskGroup.style.left = `${originalX}px`
            taskGroup.style.width = `${originalWidth}px`
          }
          this.requestUpdate()
          this.dispatchEvent(
            new CustomEvent('task-update', {
              detail: {
                ...this.task,
                start: originalStart,
                end: originalEnd,
                dy: 0,
                isDragging: false,
              },
              bubbles: true,
              composed: true,
            }),
          )
        } else {
          // 確定時：taskGroupは現在のスナップ済み位置を維持したまま、
          // rAFでLit更新を次フレームに遅らせてフリーズを防ぐ
          requestAnimationFrame(() => {
            this.dispatchEvent(
              new CustomEvent('task-update', {
                detail: {
                  ...this.task,
                  start: currentStart,
                  end: currentEnd,
                  dy: 0,
                  isDragging: false,
                },
                bubbles: true,
                composed: true,
              }),
            )
          })
        }
      },
    )
  }

  private getGanttChartElement(): HTMLElement | null {
    let node: Node | null = this
    while (node) {
      if (node instanceof HTMLElement && node.tagName.toLowerCase() === 'gantt-chart') {
        return node
      }
      if (node.parentNode) {
        node = node.parentNode
      } else if ((node as ShadowRoot).host) {
        node = (node as ShadowRoot).host
      } else {
        break
      }
    }
    return null
  }

  // --- 追加: 移動（Move）ロジック ---
  /** ドラッグ開始と判定するための移動閾値（px） */
  private static readonly DRAG_THRESHOLD = 3

  private syncTouchActive(e: PointerEvent) {
    if (e.pointerType === 'touch' && this.option?.touch?.enabled !== false) {
      this.touchActive = true
    } else if (e.pointerType === 'mouse' && this.touchActive) {
      this.touchActive = false
    }
  }

  private onTaskGroupPointerDown = (e: PointerEvent) => {
    this.syncTouchActive(e)
    this.updateProgressHandlePlacement()
  }

  /**
   * ビューポート・スクロールコンテナ下端・集計フッター等との空きスペースを計算し、
   * 下側に余裕がない場合は進捗ノブを上辺側へ反転（flip-top）させる。
   */
  public updateProgressHandlePlacement(): void {
    if (this._isDraggingProgress) return
    if (!this.shadowRoot?.querySelector('.handle-progress')) return
    const taskGroup = this.shadowRoot?.querySelector('.task-group') as HTMLElement | null
    if (!taskGroup) return

    const barRect = taskGroup.getBoundingClientRect()
    if (barRect.width === 0 && barRect.height === 0) {
      if (this._progressHandlePlacement !== 'auto') {
        this._progressHandlePlacement = 'auto'
      }
      return
    }

    let bottomLimit =
      typeof window !== 'undefined' && window.innerHeight > 0
        ? window.innerHeight
        : Number.POSITIVE_INFINITY
    let topLimit = 0

    const chartEl = this.getGanttChartElement() as any
    if (chartEl) {
      const chartRect = chartEl.getBoundingClientRect?.() as DOMRect | undefined
      if (chartRect && (chartRect.width > 0 || chartRect.height > 0)) {
        bottomLimit = Math.min(bottomLimit, chartRect.bottom)
        topLimit = Math.max(topLimit, chartRect.top)
      }

      const scrollContainer = chartEl.shadowRoot?.querySelector?.('.scroll-container') as HTMLElement | null
      if (scrollContainer) {
        const scRect = scrollContainer.getBoundingClientRect()
        if (scRect.width > 0 || scRect.height > 0) {
          const visibleBottom =
            scrollContainer.clientHeight > 0
              ? scRect.top + scrollContainer.clientHeight
              : scRect.bottom
          bottomLimit = Math.min(bottomLimit, visibleBottom)
          const calHeight = typeof chartEl.calendarHeight === 'number' ? chartEl.calendarHeight : 0
          topLimit = Math.max(topLimit, scRect.top + calHeight)
        }
      }

      const footerEl = chartEl.shadowRoot?.querySelector?.('.grid-footer-row') as HTMLElement | null
      if (footerEl) {
        const footerRect = footerEl.getBoundingClientRect()
        if (footerRect.height > 0) {
          bottomLimit = Math.min(bottomLimit, footerRect.top)
        }
      }
    }

    const hasTopBaseline =
      this.option?.baseline?.enabled === true &&
      this.option?.baseline?.position === 'top' &&
      !!this.task?.baseline?.start &&
      !!this.task?.baseline?.end
    const clearance = GanttBarElement.PROGRESS_HANDLE_CLEARANCE
    const bottomClearance = hasTopBaseline ? 7 : clearance

    const spaceBelow = bottomLimit - barRect.bottom
    const spaceAbove = barRect.top - topLimit

    let nextPlacement: 'auto' | 'top' | 'bottom' = 'auto'
    if (spaceBelow < bottomClearance && spaceAbove >= 7 && spaceAbove > spaceBelow) {
      nextPlacement = 'top'
    } else if (spaceAbove < clearance && spaceBelow >= 7 && spaceBelow > spaceAbove) {
      nextPlacement = 'bottom'
    }

    if (this._progressHandlePlacement !== nextPlacement) {
      this._progressHandlePlacement = nextPlacement
    }
  }

  private onMoveStart(e: PointerEvent) {
    // 右クリック（button === 2）はコンテキストメニュー用なので無視
    if (e.button === 2) return
    e.stopPropagation()
    this._wasDragging = false
    this.clearLongPressTimer()

    const target = e.target as HTMLElement
    const taskGroup = this.shadowRoot?.querySelector('.task-group') as HTMLElement

    if (!target || !taskGroup) {
      return
    }

    const isTouch = e.pointerType === 'touch' && this.option?.touch?.enabled !== false
    this.syncTouchActive(e)

    const movable = this.task.movable ?? 'both'
    if (movable === 'none') return

    const chartEl = this.getGanttChartElement()
    const scrollContainer = chartEl?.shadowRoot?.querySelector('.scroll-container') as HTMLElement | null
    let initialScrollLeft = scrollContainer?.scrollLeft ?? 0
    let initialScrollTop = scrollContainer?.scrollTop ?? 0

    const startX = e.clientX
    const startY = e.clientY
    // 開始時の一時的な日付を保持
    const originalStart = new Date(this.task.start)
    const originalEnd = new Date(this.task.end)

    const snapDuration = this.option.snapDuration ?? 1440

    // ドラッグ閾値を超えたかどうかを追跡
    let dragStarted = false
    let lastModifierCopy = false

    // ドラッグ開始時にチャート外枠と行リスト上下端をキャッシュして毎フレームのLayout Thrashingを防ぐ
    const initialChartRect = chartEl?.getBoundingClientRect() ?? null
    const hasValidChartRect = Boolean(
      initialChartRect && (initialChartRect.width > 0 || initialChartRect.height > 0),
    )
    let cachedRowsTop: number | null = null
    let cachedRowsBottom: number | null = null
    let cachedRowsScrollTop = initialScrollTop
    if (chartEl && this.option.enableCrossRowMove !== false) {
      const rows = chartEl.shadowRoot?.querySelectorAll('gantt-row')
      if (rows && rows.length > 0) {
        const firstRowRect = rows[0].getBoundingClientRect()
        const lastRowRect = rows[rows.length - 1].getBoundingClientRect()
        if (lastRowRect.bottom > firstRowRect.top) {
          cachedRowsTop = firstRowRect.top
          cachedRowsBottom = lastRowRect.bottom
          cachedRowsScrollTop = scrollContainer?.scrollTop ?? initialScrollTop
        }
      }
    }

    const checkIsOutside = (clientX: number, clientY: number) => {
      if (!chartEl) return false
      const rect = hasValidChartRect ? initialChartRect! : chartEl.getBoundingClientRect()
      if (
        clientX < rect.left ||
        clientX > rect.right ||
        clientY < rect.top ||
        clientY > rect.bottom
      ) {
        return true
      }

      // 行を跨ぐ移動が有効な場合、行が存在しないエリア（ヘッダー上や行リスト外）も外側扱いにする
      if (this.option.enableCrossRowMove !== false) {
        if (cachedRowsTop !== null && cachedRowsBottom !== null) {
          const scrollShiftY = (scrollContainer?.scrollTop ?? cachedRowsScrollTop) - cachedRowsScrollTop
          const rowsTop = cachedRowsTop - scrollShiftY
          const rowsBottom = cachedRowsBottom - scrollShiftY
          if (clientY < rowsTop || clientY > rowsBottom) {
            return true
          }
        } else {
          const rows = chartEl.shadowRoot?.querySelectorAll('gantt-row')
          if (rows && rows.length > 0) {
            const firstRowRect = rows[0].getBoundingClientRect()
            const lastRowRect = rows[rows.length - 1].getBoundingClientRect()
            if (lastRowRect.bottom > firstRowRect.top) {
              if (clientY < firstRowRect.top || clientY > lastRowRect.bottom) {
                return true
              }
            }
          }
        }
      }
      return false
    }

    const computeSnappedMove = (clientX: number, clientY: number) => {
      const scrollDeltaX = (scrollContainer?.scrollLeft ?? 0) - initialScrollLeft
      const scrollDeltaY = (scrollContainer?.scrollTop ?? 0) - initialScrollTop
      const rawDeltaX = clientX - startX + scrollDeltaX
      const rawDeltaY = clientY - startY + scrollDeltaY

      let deltaX = rawDeltaX
      let deltaY = rawDeltaY

      if (movable === 'y') deltaX = 0
      if (movable === 'x') deltaY = 0
      if (this.option.enableCrossRowMove === false) deltaY = 0
      // 複数ドラッグ中：同じ行のバーのみ選択されている場合は縦移動を許可
      if (this.multiDragActive && !this.multiDragSameRow) deltaY = 0

      let translateX = deltaX
      if (!this.option.calendar.pxPerMonth) {
        const pxPerMinute = (this.option.calendar.pxPerDay ?? 50) / (24 * 60)
        const snapPx = pxPerMinute * snapDuration
        translateX = Math.round(deltaX / snapPx) * snapPx
      } else {
        // Monthモードでの移動時は常に1ヶ月単位でスナップ
        // 元の開始日をベースにどれだけ月をまたいだかを計算する
        const rawDate = xToDate(
          this.getX(originalStart) + deltaX,
          this.option.calendar.start,
          50,
          this.option.calendar.pxPerMonth,
        )
        const diffMonths =
          (rawDate.getFullYear() - originalStart.getFullYear()) * 12 +
          (rawDate.getMonth() - originalStart.getMonth()) +
          (rawDate.getDate() > 15 ? 1 : 0)

        const snappedStart = new Date(originalStart)
        snappedStart.setMonth(snappedStart.getMonth() + diffMonths)
        translateX = this.getX(snappedStart) - this.getX(originalStart)
      }

      return { rawDeltaX, rawDeltaY, translateX, deltaY }
    }

    const updateMoveAt = (clientX: number, clientY: number, isCopy: boolean) => {
      lastModifierCopy = isCopy
      if (!isTouch) {
        const newCursor = isCopy ? 'copy' : 'grabbing'
        this._currentDragCursor = newCursor
        target.style.cursor = newCursor
      }

      const isOutside = checkIsOutside(clientX, clientY)

      if (isOutside) {
        // ガントチャート外または行外の場合はバーを元の位置に表示
        taskGroup.style.transform = ''

        if (this._dragAnimationFrame) {
          cancelAnimationFrame(this._dragAnimationFrame)
        }

        this._dragAnimationFrame = requestAnimationFrame(() => {
          this.dispatchEvent(
            new CustomEvent('task-update', {
              detail: {
                ...this.task,
                start: originalStart,
                end: originalEnd,
                dx: 0,
                dy: 0,
                isDragging: true,
                isOutside: true,
                x: clientX,
                y: clientY,
                mode: isCopy ? 'copy' : 'move',
              },
              bubbles: true,
              composed: true,
            }),
          )
        })
        return
      }

      const { translateX, deltaY } = computeSnappedMove(clientX, clientY)
      taskGroup.style.transform = `translate(${translateX}px, ${deltaY}px)`

      if (this._dragAnimationFrame) {
        cancelAnimationFrame(this._dragAnimationFrame)
      }

      this._dragAnimationFrame = requestAnimationFrame(() => {
        const barRect = taskGroup?.getBoundingClientRect()
        this.dispatchEvent(
          new CustomEvent('task-update', {
            detail: {
              ...this.task,
              start: originalStart,
              end: originalEnd,
              dx: translateX,
              dy: deltaY,
              isDragging: true,
              isOutside: false,
              x: clientX,
              y: clientY,
              barX: barRect ? barRect.left + barRect.width / 2 : undefined,
              barTop: barRect?.top,
              barBottom: barRect?.bottom,
              mode: isCopy ? 'copy' : 'move',
            },
            bubbles: true,
            composed: true,
          }),
        )
      })
    }

    const finishMove = (isCancel: boolean, upEvent?: PointerEvent) => {
      this._currentDragCursor = null
      taskGroup.classList.remove('dragging', 'touch-dragging')
      taskGroup.style.transform = ''
      target.style.cursor = ''
      if (this._dragAnimationFrame) {
        cancelAnimationFrame(this._dragAnimationFrame)
        this._dragAnimationFrame = null
      }

      // ドラッグ閾値を超えていなかった場合はクリックとして扱う
      if (!dragStarted) {
        if (upEvent) {
          this.dispatchEvent(
            new CustomEvent('bar-click', {
              detail: {
                task: this.task,
                event: upEvent,
                isMultiSelect: upEvent.metaKey || upEvent.ctrlKey,
              },
              bubbles: true,
              composed: true,
            }),
          )
          this._wasDragging = true
        }
        return
      }

      const isOutside = upEvent ? checkIsOutside(upEvent.clientX, upEvent.clientY) : false

      if (isCancel || isOutside) {
        this._wasDragging = true
        this.requestUpdate()
        this.dispatchEvent(
          new CustomEvent('task-update', {
            detail: {
              ...this.task,
              start: originalStart,
              end: originalEnd,
              dx: 0,
              dy: 0,
              isDragging: false,
              isCancel: true,
              isOutside,
            },
            bubbles: true,
            composed: true,
          }),
        )
      } else if (upEvent) {
        const { translateX: finalTranslateX, deltaY: finalDeltaY } = computeSnappedMove(
          upEvent.clientX,
          upEvent.clientY,
        )

        // 移動量が閾値以下の場合はクリックとして扱う
        if (finalTranslateX === 0 && Math.abs(finalDeltaY) < 5) {
          // クリックイベントを発火（task-updateは発火しない）
          this.dispatchEvent(
            new CustomEvent('bar-click', {
              detail: {
                task: this.task,
                event: upEvent,
                isMultiSelect: upEvent.metaKey || upEvent.ctrlKey,
              },
              bubbles: true,
              composed: true,
            }),
          )
          // onClickでの重複発火を防止
          this._wasDragging = true
          return
        }

        const isCopy = !isTouch && (upEvent.ctrlKey || upEvent.altKey)

        // 実際にドラッグが行われたのでフラグを設定
        this._wasDragging = true

        // 複数選択ドラッグ中はbar-clickを発火しない。
        // bar-click(isMultiSelect: false)を発火すると selectedTasks が単一にリセットされ、
        // 続く task-update で isMultiDrag が false になって他バーが元の位置に戻ってしまう。
        if (!this.multiDragActive) {
          // 単一ドラッグ時のみ、ドラッグしたバーに選択を移す
          this.dispatchEvent(
            new CustomEvent('bar-click', {
              detail: {
                task: this.task,
                event: upEvent,
                isMultiSelect: false,
              },
              bubbles: true,
              composed: true,
            }),
          )
        }

        this.dispatchEvent(
          new CustomEvent('task-update', {
            detail: {
              ...this.task,
              start: originalStart,
              end: originalEnd,
              dx: finalTranslateX,
              dy: finalDeltaY,
              isDragging: false, // ドロップしたことを示す
              isOutside: false,
              mode: isCopy ? 'copy' : 'move',
            },
            bubbles: true,
            composed: true,
          }),
        )
      }
    }

    // --- タッチ入力: 短押しタップ＝選択、スワイプ＝ネイティブスクロール、長押し＝移動ドラッグ開始 ---
    if (isTouch) {
      const longPressDelay = Math.max(0, this.option?.touch?.longPressDelay ?? 250)
      const moveSlop = Math.max(1, this.option?.touch?.moveSlop ?? 8)
      const activePointerId = e.pointerId
      let latestClientX = startX
      let latestClientY = startY

      const isMatchingTouch = (ev: PointerEvent) =>
        activePointerId === 0 || ev.pointerId === 0 || ev.pointerId === activePointerId

      const preventNativeTouchScroll = (te: TouchEvent) => {
        if (dragStarted && te.cancelable) {
          te.preventDefault()
        }
      }

      const cleanupTouchListeners = () => {
        this.clearLongPressTimer()
        this.stopEdgeAutoScroll()
        this.safeReleasePointerCapture(target, activePointerId)
        window.removeEventListener('pointermove', onTouchPointerMove)
        window.removeEventListener('pointerup', onTouchPointerUp)
        window.removeEventListener('pointercancel', onTouchPointerCancel)
        window.removeEventListener('moguchart-pinch-start', onPinchStart)
        window.removeEventListener('touchmove', preventNativeTouchScroll)
        window.removeEventListener('keydown', onTouchEscape)
      }

      const activateTouchDrag = () => {
        this.clearLongPressTimer()
        initialScrollLeft = scrollContainer?.scrollLeft ?? 0
        initialScrollTop = scrollContainer?.scrollTop ?? 0
        dragStarted = true
        this.safeSetPointerCapture(target, activePointerId)
        taskGroup.classList.add('dragging', 'touch-dragging')
        window.addEventListener('touchmove', preventNativeTouchScroll, { passive: false })

        if (this.option?.touch?.hapticFeedback && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          try {
            navigator.vibrate(10)
          } catch {
            // 非対応環境では無視
          }
        }

        this.startEdgeAutoScroll(
          latestClientX,
          latestClientY,
          {
            allowX: movable !== 'y',
            allowY: movable !== 'x' && this.option.enableCrossRowMove !== false,
          },
          (cx, cy) => updateMoveAt(cx, cy, false),
        )
        updateMoveAt(latestClientX, latestClientY, false)
      }

      const onTouchPointerMove = (moveEvent: PointerEvent) => {
        if (!isMatchingTouch(moveEvent)) return
        latestClientX = moveEvent.clientX
        latestClientY = moveEvent.clientY

        if (!dragStarted) {
          const dist = Math.hypot(moveEvent.clientX - startX, moveEvent.clientY - startY)
          if (dist > moveSlop) {
            // スワイプ開始とみなし、長押しタイマーを破棄してネイティブスクロールに委譲
            cleanupTouchListeners()
          }
          return
        }

        if (moveEvent.cancelable) moveEvent.preventDefault()
        this.updateAutoScrollPointer(moveEvent.clientX, moveEvent.clientY)
        updateMoveAt(moveEvent.clientX, moveEvent.clientY, false)
      }

      const onTouchPointerUp = (upEvent: PointerEvent) => {
        if (!isMatchingTouch(upEvent)) return
        const wasStarted = dragStarted
        cleanupTouchListeners()
        if (!wasStarted) {
          // 長押し成立前の離指はタスク選択タップとして扱う
          this.dispatchEvent(
            new CustomEvent('bar-click', {
              detail: {
                task: this.task,
                event: upEvent,
                isMultiSelect: false,
              },
              bubbles: true,
              composed: true,
            }),
          )
          this._wasDragging = true
          return
        }
        finishMove(false, upEvent)
      }

      const onTouchPointerCancel = (cancelEvent: PointerEvent) => {
        if (!isMatchingTouch(cancelEvent)) return
        const wasStarted = dragStarted
        cleanupTouchListeners()
        if (wasStarted) {
          finishMove(true, cancelEvent)
        }
      }

      const onPinchStart = () => {
        const wasStarted = dragStarted
        cleanupTouchListeners()
        if (wasStarted) {
          finishMove(true)
        }
      }

      const onTouchEscape = (ke: KeyboardEvent) => {
        if (ke.key === 'Escape') {
          const wasStarted = dragStarted
          cleanupTouchListeners()
          if (wasStarted) {
            finishMove(true)
          }
        }
      }

      window.addEventListener('pointermove', onTouchPointerMove)
      window.addEventListener('pointerup', onTouchPointerUp)
      window.addEventListener('pointercancel', onTouchPointerCancel)
      window.addEventListener('moguchart-pinch-start', onPinchStart)
      window.addEventListener('keydown', onTouchEscape)

      if (longPressDelay === 0) {
        activateTouchDrag()
      } else {
        this._longPressTimer = window.setTimeout(activateTouchDrag, longPressDelay)
      }
      return
    }

    // --- マウス / ペン入力 ---
    this.safeSetPointerCapture(target, e.pointerId)

    this.setupDragEvents(
      target,
      e.pointerId,
      (moveEvent) => {
        const scrollDeltaX = (scrollContainer?.scrollLeft ?? 0) - initialScrollLeft
        const scrollDeltaY = (scrollContainer?.scrollTop ?? 0) - initialScrollTop
        const rawDeltaX = moveEvent.clientX - startX + scrollDeltaX
        const rawDeltaY = moveEvent.clientY - startY + scrollDeltaY

        // ドラッグ閾値を超えていない場合は何もしない
        if (!dragStarted) {
          if (Math.abs(rawDeltaX) < GanttBarElement.DRAG_THRESHOLD && Math.abs(rawDeltaY) < GanttBarElement.DRAG_THRESHOLD) {
            return
          }
          // 閾値を超えたのでドラッグを開始
          dragStarted = true
          if (typeof window !== 'undefined') {
            window.getSelection?.()?.removeAllRanges()
          }
          const initialCursor = moveEvent.ctrlKey || moveEvent.altKey ? 'copy' : 'grabbing'
          this._currentDragCursor = initialCursor
          target.style.cursor = initialCursor
          taskGroup.classList.add('dragging')
          this.startEdgeAutoScroll(
            moveEvent.clientX,
            moveEvent.clientY,
            {
              allowX: movable !== 'y',
              allowY: movable !== 'x' && this.option.enableCrossRowMove !== false,
            },
            (cx, cy) => updateMoveAt(cx, cy, lastModifierCopy),
          )
        }

        this.updateAutoScrollPointer(moveEvent.clientX, moveEvent.clientY)
        updateMoveAt(moveEvent.clientX, moveEvent.clientY, moveEvent.ctrlKey || moveEvent.altKey)
      },
      (isCancel, upEvent) => {
        finishMove(isCancel, upEvent)
      },
    )
  }

  protected updated(changedProperties: PropertyValues): void {
    super.updated(changedProperties)

    const barEl = this.shadowRoot?.querySelector('.bar') as HTMLElement
    if (barEl) {
      if (changedProperties.has('task') || changedProperties.has('option')) {
        this.dispatchEvent(
          new CustomEvent('render-bar-content', {
            detail: {
              container: barEl,
              task: this.task,
            },
            bubbles: true,
            composed: true,
          }),
        )
      }

      if (this._currentDragCursor) {
        barEl.style.cursor = this._currentDragCursor
      } else if (!this.option.readOnly) {
        barEl.style.cursor = ''
      }
    }

    // 複数ドラッグ中の選択バーに移動を適用
    if (changedProperties.has('multiDragDx') || changedProperties.has('multiDragDy')) {
      const taskGroup = this.shadowRoot?.querySelector('.task-group') as HTMLElement
      if (taskGroup) {
        if (this.multiDragDx !== 0 || this.multiDragDy !== 0) {
          taskGroup.style.transform = `translate(${this.multiDragDx}px, ${this.multiDragDy}px)`
          taskGroup.style.opacity = '0.6'
          taskGroup.style.pointerEvents = 'none'
        } else {
          taskGroup.style.transform = ''
          taskGroup.style.opacity = ''
          taskGroup.style.pointerEvents = ''
        }
      }
    }
  }

  disconnectedCallback() {
    super.disconnectedCallback()
    this.stopEdgeAutoScroll()
    this.clearLongPressTimer()
    window.removeEventListener('keydown', this.handleKeyDown)
    window.removeEventListener('keyup', this.handleKeyUp)
  }

  private handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Control' || e.key === 'Alt') {
      this.updateCursor(true)
    }
  }

  private handleKeyUp = (e: KeyboardEvent) => {
    if (e.key === 'Control' || e.key === 'Alt') {
      this.updateCursor(false)
    }
  }

  private updateCursor(isCopy: boolean) {
    const barEl = this.shadowRoot?.querySelector('.bar') as HTMLElement
    // ドラッグ中は処理しない
    if (barEl && !this._currentDragCursor) {
      barEl.style.cursor = isCopy ? 'copy' : ''
    }
  }

  private onMouseMoveOnBar = (e: MouseEvent) => {
    const taskGroup = this.shadowRoot?.querySelector('.task-group') as HTMLElement
    if (!taskGroup || this.option.readOnly || this.task?.type === 'summary') return
    if (this.option.dependency?.showConnectors === false || this.option.dependency?.creatable === false) return

    const rect = taskGroup.getBoundingClientRect()
    const localX = e.clientX - rect.left
    const isMilestone = isMilestoneTask(this.task)
    const nearLeft = isMilestone || localX <= this._connectorEdgeThreshold
    const nearRight = isMilestone || localX >= rect.width - this._connectorEdgeThreshold

    const connLeft = this.shadowRoot?.querySelector('.connector-left')
    const connRight = this.shadowRoot?.querySelector('.connector-right')
    if (connLeft) connLeft.classList.toggle('show-connector', nearLeft)
    if (connRight) connRight.classList.toggle('show-connector', nearRight)
  }

  private onMouseEnter(e: MouseEvent) {
    const target = e.currentTarget as HTMLElement
    if (target.classList.contains('dragging')) {
      return
    }
    this.updateProgressHandlePlacement()
    if (!this.option.readOnly) {
      window.addEventListener('keydown', this.handleKeyDown)
      window.addEventListener('keyup', this.handleKeyUp)
      if (e.ctrlKey || e.altKey) {
        this.updateCursor(true)
      }
      target.addEventListener('mousemove', this.onMouseMoveOnBar)
    }
    const rect = target.getBoundingClientRect()
    this.dispatchEvent(
      new CustomEvent('bar-mouseenter', {
        detail: {
          task: this.task,
          x: rect.left + rect.width / 2,
          y: rect.top,
          barBottom: rect.bottom,
        },
        bubbles: true,
        composed: true,
      }),
    )
  }

  private onMouseLeave() {
    const taskGroup = this.shadowRoot?.querySelector('.task-group') as HTMLElement
    if (!this.option.readOnly) {
      window.removeEventListener('keydown', this.handleKeyDown)
      window.removeEventListener('keyup', this.handleKeyUp)
      this.updateCursor(false)
      if (taskGroup) {
        taskGroup.removeEventListener('mousemove', this.onMouseMoveOnBar)
      }
      // 丸印を非表示に戻す
      const connLeft = this.shadowRoot?.querySelector('.connector-left')
      const connRight = this.shadowRoot?.querySelector('.connector-right')
      if (connLeft) connLeft.classList.remove('show-connector')
      if (connRight) connRight.classList.remove('show-connector')
    }
    this.dispatchEvent(
      new CustomEvent('bar-mouseleave', {
        bubbles: true,
        composed: true,
      }),
    )
  }

  private onBaselineMouseEnter(e: MouseEvent) {
    const target = e.currentTarget as HTMLElement
    const rect = target.getBoundingClientRect()
    this.dispatchEvent(
      new CustomEvent('bar-mouseenter', {
        detail: {
          task: this.task,
          x: rect.left + rect.width / 2,
          y: rect.top,
          barBottom: rect.bottom,
          isBaseline: true,
        },
        bubbles: true,
        composed: true,
      }),
    )
  }

  private onBaselineMouseLeave() {
    this.dispatchEvent(
      new CustomEvent('bar-mouseleave', {
        bubbles: true,
        composed: true,
      }),
    )
  }

  private onDeadlineMouseEnter(e: MouseEvent) {
    const connLeft = this.shadowRoot?.querySelector('.connector-left')
    const connRight = this.shadowRoot?.querySelector('.connector-right')
    if (connLeft) connLeft.classList.remove('show-connector')
    if (connRight) connRight.classList.remove('show-connector')

    const target = e.currentTarget as HTMLElement
    const rect = target.getBoundingClientRect()
    this.dispatchEvent(
      new CustomEvent('bar-mouseenter', {
        detail: {
          task: this.task,
          x: rect.left + rect.width / 2,
          y: rect.top,
          barBottom: rect.bottom,
        },
        bubbles: true,
        composed: true,
      }),
    )
  }

  private onDeadlineMouseLeave() {
    this.dispatchEvent(
      new CustomEvent('bar-mouseleave', {
        bubbles: true,
        composed: true,
      }),
    )
  }

  private onNativeDragStart = (e: Event) => {
    e.preventDefault()
    e.stopPropagation()
  }

  private onDblClick(e: MouseEvent) {
    if (typeof window !== 'undefined') {
      window.getSelection?.()?.removeAllRanges()
    }
    this.dispatchEvent(
      new CustomEvent('task-dblclick', {
        detail: {
          task: this.task,
          event: e,
        },
        bubbles: true,
        composed: true,
      }),
    )
  }

  private onClick(e: MouseEvent) {
    e.stopPropagation()
    // ドラッグ後のクリックは無視
    if (this._wasDragging) {
      this._wasDragging = false
      return
    }
    this.dispatchEvent(
      new CustomEvent('bar-click', {
        detail: {
          task: this.task,
          event: e,
          isMultiSelect: e.metaKey || e.ctrlKey,
        },
        bubbles: true,
        composed: true,
      }),
    )
  }

  private onConnectorDragStart(e: PointerEvent, endpoint: DependencyEndpoint) {
    if (this.task?.type === 'summary' || this.option.readOnly || this.option.dependency?.creatable === false) return
    e.stopPropagation()
    if (e.cancelable) e.preventDefault()
    this.syncTouchActive(e)
    const target = e.target as HTMLElement
    this.safeSetPointerCapture(target, e.pointerId)

    const taskGroup = this.shadowRoot?.querySelector('.task-group') as HTMLElement
    if (!taskGroup) return

    const barHeight = this.option.bar?.height ?? DEFAULT_BAR_HEIGHT
    const barMargin = this.option.bar?.margin ?? DEFAULT_BAR_MARGIN
    const isMilestone = isMilestoneTask(this.task)
    const diamondSize = Math.max(12, Math.round(barHeight * 0.72))
    const rawX = this.getX(this.task.start)
    const x = isMilestone ? rawX - diamondSize / 2 : rawX
    const width = isMilestone ? diamondSize : this.getX(this.task.end) - rawX
    const y = this.lane * (barHeight + barMargin) + barMargin

    // 起点座標を計算（バーの左端 or 右端の中央）
    const startX = endpoint === 'start' ? x : x + width
    const startY = y + barHeight / 2

    const emitMove = (clientX: number, clientY: number) => {
      this.dispatchEvent(
        new CustomEvent('connector-drag-move', {
          detail: {
            taskId: this.task.id,
            endpoint,
            startX,
            startY,
            clientX,
            clientY,
            pointerType: e.pointerType,
          },
          bubbles: true,
          composed: true,
        }),
      )
    }

    // ドラッグ開始を通知
    this.dispatchEvent(
      new CustomEvent('connector-drag-start', {
        detail: {
          taskId: this.task.id,
          endpoint,
          startX,
          startY,
          clientX: e.clientX,
          clientY: e.clientY,
          pointerType: e.pointerType,
        },
        bubbles: true,
        composed: true,
      }),
    )

    this.startEdgeAutoScroll(
      e.clientX,
      e.clientY,
      { allowX: true, allowY: true },
      (cx, cy) => emitMove(cx, cy),
    )

    this.setupDragEvents(
      target,
      e.pointerId,
      (moveEvent) => {
        this.updateAutoScrollPointer(moveEvent.clientX, moveEvent.clientY)
        emitMove(moveEvent.clientX, moveEvent.clientY)
      },
      (isCancel) => {
        this.dispatchEvent(
          new CustomEvent('connector-drag-end', {
            detail: {
              taskId: this.task.id,
              endpoint,
              cancelled: isCancel,
            },
            bubbles: true,
            composed: true,
          }),
        )
      },
    )
  }

  private onProgressDragStart(e: PointerEvent) {
    e.stopPropagation()
    if (e.cancelable) e.preventDefault()
    this.syncTouchActive(e)
    const target = e.currentTarget as HTMLElement
    if (!target) return
    this.safeSetPointerCapture(target, e.pointerId)

    const isReadOnly = this.option?.readOnly
    const isProgressFeatureEnabled = this.option?.progress?.enabled !== false
    const editable =
      isProgressFeatureEnabled &&
      (this.task.progressResizable !== undefined
        ? this.task.progressResizable
        : !isReadOnly && (this.option?.progress?.editable ?? false))
    if (!editable) return

    const currentProgress = clampProgress(this.task.progress ?? 0)
    const originalProgress = this.task.progress

    this._isDraggingProgress = true
    this._dragProgress = currentProgress

    const barEl = this.shadowRoot?.querySelector('.bar') as HTMLElement
    const barRect = barEl ? barEl.getBoundingClientRect() : null
    const barWidth = barRect && barRect.width > 0 ? barRect.width : 1
    const startClientX = e.clientX

    const snapStep = Math.max(1, this.option?.progress?.snapStep ?? 1)

    this.setupDragEvents(
      target,
      e.pointerId,
      (moveEvent) => {
        const deltaX = moveEvent.clientX - startClientX
        const initialPx = (currentProgress / 100) * barWidth
        const newPx = Math.max(0, Math.min(barWidth, initialPx + deltaX))
        let newPercent = (newPx / barWidth) * 100

        if (snapStep > 1) {
          newPercent = Math.round(newPercent / snapStep) * snapStep
        }
        newPercent = clampProgress(newPercent)

        if (this._dragProgress === newPercent) return
        this._dragProgress = newPercent
        this.requestUpdate()
      },
      (isCancel) => {
        const finalProgress = isCancel
          ? (originalProgress ?? currentProgress)
          : (this._dragProgress ?? currentProgress)
        this._isDraggingProgress = false
        this._dragProgress = null

        this.dispatchEvent(
          new CustomEvent<TaskProgressChangeEventDetail>('task-progress-change', {
            detail: {
              task: this.task,
              progress: finalProgress,
              originalProgress,
              cancelled: isCancel,
            },
            bubbles: true,
            composed: true,
          }),
        )
        this.requestUpdate()
      },
    )
  }

  private onDeadlineDragStart(e: PointerEvent) {
    if (e.button === 2) return
    e.stopPropagation()
    this.syncTouchActive(e)
    if (e.pointerType === 'touch' && e.cancelable) {
      e.preventDefault()
    }
    const target = e.currentTarget as HTMLElement
    if (!target) return

    const isReadOnly = this.option?.readOnly
    const isSummary = this.task?.type === 'summary'
    const movable = this.task?.movable ?? 'both'
    const editable =
      !isReadOnly &&
      !isSummary &&
      this.option?.deadline?.editable !== false &&
      movable !== 'none'
    if (!editable || !this.task?.deadline) return

    const originalDeadline = new Date(this.task.deadline)
    if (Number.isNaN(originalDeadline.getTime())) return

    this.safeSetPointerCapture(target, e.pointerId)
    const chartEl = this.getGanttChartElement()
    const scrollContainer = chartEl?.shadowRoot?.querySelector('.scroll-container') as HTMLElement | null
    const initialScrollLeft = scrollContainer?.scrollLeft ?? 0

    const startX = e.clientX
    let currentDeadline = new Date(originalDeadline)
    let hasMoved = false
    let hasAppliedDeadline = false

    const applyDeadlineAt = (clientX: number) => {
      const scrollDeltaX = (scrollContainer?.scrollLeft ?? 0) - initialScrollLeft
      const deltaX = clientX - startX + scrollDeltaX

      if (!hasMoved && Math.abs(deltaX) < GanttBarElement.DRAG_THRESHOLD) {
        return
      }
      if (!hasMoved) {
        hasMoved = true
        this._wasDragging = true
        this._isDraggingDeadline = true
        this.dispatchEvent(
          new CustomEvent('bar-mouseleave', {
            bubbles: true,
            composed: true,
          }),
        )
      }

      const pxPerDay = this.option.calendar.pxPerDay ?? 50
      const pxPerMonth = this.option.calendar.pxPerMonth
      const snapDuration = Math.max(this.option.snapDuration ?? 1440, 1)

      let newDeadline: Date
      if (!pxPerMonth) {
        const pxPerMinute = pxPerDay / (24 * 60)
        const snapPx = pxPerMinute * snapDuration
        const snappedDeltaX = Math.round(deltaX / snapPx) * snapPx
        const minutesDiff = Math.round(snappedDeltaX / pxPerMinute)
        newDeadline = new Date(originalDeadline.getTime() + minutesDiff * 60 * 1000)
      } else {
        const originalDeadlineXBase = this.getX(originalDeadline)
        const rawNewDeadline = xToDate(
          originalDeadlineXBase + deltaX,
          this.option.calendar.start,
          pxPerDay,
          pxPerMonth,
        )
        if (rawNewDeadline.getDate() > 15) rawNewDeadline.setMonth(rawNewDeadline.getMonth() + 1)
        rawNewDeadline.setDate(1)
        rawNewDeadline.setHours(0, 0, 0, 0)
        newDeadline = rawNewDeadline
      }

      if (hasAppliedDeadline && newDeadline.getTime() === currentDeadline.getTime()) {
        return
      }
      hasAppliedDeadline = true
      currentDeadline = newDeadline
      this._dragDeadline = newDeadline
      this.requestUpdate()
    }

    this.startEdgeAutoScroll(
      e.clientX,
      e.clientY,
      { allowX: true, allowY: false },
      (cx) => applyDeadlineAt(cx),
    )

    this.setupDragEvents(
      target,
      e.pointerId,
      (moveEvent) => {
        this.updateAutoScrollPointer(moveEvent.clientX, moveEvent.clientY)
        applyDeadlineAt(moveEvent.clientX)
      },
      (isCancel) => {
        if (!hasMoved) {
          this._isDraggingDeadline = false
          this._dragDeadline = null
          return
        }
        const finalDeadline = isCancel
          ? originalDeadline
          : (this._dragDeadline ?? currentDeadline)
        this._isDraggingDeadline = false
        this._dragDeadline = null

        this.dispatchEvent(
          new CustomEvent<TaskDeadlineChangeEventDetail>('task-deadline-change', {
            detail: {
              task: this.task,
              deadline: finalDeadline,
              originalDeadline,
              cancelled: isCancel,
            },
            bubbles: true,
            composed: true,
          }),
        )
        this.requestUpdate()
      },
    )
  }

  private onContextMenu(e: MouseEvent) {
    // MacなどでCtrl+ドラッグ（コピー操作）を行おうとした際にコンテキストメニューが出ないようにする
    if (e.ctrlKey) {
      e.preventDefault()
      e.stopPropagation()
      return
    }

    e.preventDefault()
    e.stopPropagation()
    this.dispatchEvent(
      new CustomEvent('task-contextmenu', {
        detail: {
          task: this.task,
          event: e,
        },
        bubbles: true,
        composed: true,
      }),
    )
  }

  render() {
    if (!this.task || !this.option) return html``

    const isMilestone = isMilestoneTask(this.task)
    const rawX = this.getX(this.task.start)
    const rawWidth = this.getX(this.task.end) - rawX
    const barHeight = this.option.bar?.height ?? DEFAULT_BAR_HEIGHT
    const barMargin = this.option.bar?.margin ?? DEFAULT_BAR_MARGIN
    const barCornerRadius = this.option.bar?.cornerRadius ?? DEFAULT_BAR_CORNER_RADIUS

    const y = this.lane * (barHeight + barMargin) + barMargin
    const isReadOnly = this.option.readOnly
    const isSummary = this.task.type === 'summary'
    const movable = this.task.movable ?? 'both'
    const resizable = this.task.resizable
    const canMove = !isReadOnly && movable !== 'none' && !isSummary

    let canResize = !isReadOnly && !isSummary && !isMilestone
    if (canResize) {
      if (resizable !== undefined) {
        canResize = resizable
      } else {
        canResize = !(movable === 'y' || movable === 'none')
      }
    }

    const isBaselineFeatureEnabled = this.option.baseline?.enabled === true
    const baselineData = this.task.baseline
    const hasValidBaseline =
      isBaselineFeatureEnabled &&
      !!baselineData &&
      !!baselineData.start &&
      !!baselineData.end &&
      !isNaN(new Date(baselineData.start).getTime()) &&
      !isNaN(new Date(baselineData.end).getTime())

    const baselinePos = this.option.baseline?.position ?? 'bottom'
    const defaultBaselineHeight = Math.max(4, Math.min(10, Math.round(barHeight * 0.25)))
    const baselineHeight = this.option.baseline?.height ?? defaultBaselineHeight
    const baselineGap = 2

    let actualBarHeight = barHeight
    let actualBarY = y
    let baselineY = y

    if (hasValidBaseline) {
      if (baselinePos === 'bottom') {
        actualBarHeight = Math.max(8, barHeight - baselineHeight - baselineGap)
        actualBarY = y
        baselineY = y + actualBarHeight + baselineGap
      } else if (baselinePos === 'top') {
        actualBarHeight = Math.max(8, barHeight - baselineHeight - baselineGap)
        baselineY = y
        actualBarY = y + baselineHeight + baselineGap
      } else if (baselinePos === 'overlay') {
        actualBarHeight = barHeight
        actualBarY = y
        baselineY = y
      }
    }

    const diamondSize = Math.max(12, Math.round(actualBarHeight * 0.72))
    const x = isMilestone ? rawX - diamondSize / 2 : rawX
    const width = isMilestone ? diamondSize : rawWidth
    const groupTop = isMilestone ? actualBarY + (actualBarHeight - diamondSize) / 2 : actualBarY
    const groupHeight = isMilestone ? diamondSize : actualBarHeight
    const milestoneColor = sanitizeCssValue(this.option.bar?.milestoneColor, '#8b5cf6')

    const rawBarLabelPos: GanttBarLabelPosition =
      this.task.labelPosition ??
      (isMilestone ? 'right' : (this.option.bar?.labelPosition ?? 'inside'))
    const effectiveBarLabelPos: 'inside' | 'right' | 'left' =
      rawBarLabelPos === 'auto'
        ? isMilestone ||
          width < estimateTaskLabelWidth(this.task.name ?? '', this.option.fontScale ?? 1)
          ? 'right'
          : 'inside'
        : rawBarLabelPos

    const bx = hasValidBaseline ? this.getX(baselineData!.start) : 0
    const bwidth = hasValidBaseline ? Math.max(1, this.getX(baselineData!.end) - bx) : 0
    const defaultBaselineColor = isSummary ? '#64748b' : '#94a3b8'
    const baselineColor = sanitizeCssValue(
      baselineData?.color ?? this.option.baseline?.color,
      defaultBaselineColor,
    )
    const baselineCornerRadius = this.option.baseline?.cornerRadius ?? 2
    const hasBaselineProgress =
      hasValidBaseline &&
      typeof baselineData?.progress === 'number' &&
      !Number.isNaN(baselineData.progress)
    const baselineProgressVal = hasBaselineProgress ? clampProgress(baselineData!.progress!) : null

    const delayInfo = hasValidBaseline ? calculateTaskDelay(this.task) : null
    const isDelayed = delayInfo?.isDelayed && (this.option.baseline?.highlightDelay !== false)
    const delayColor = sanitizeCssValue(this.option.baseline?.delayColor, '#ef4444')

    const isDeadlineFeatureEnabled = this.option.deadline?.enabled !== false
    const deadlineDate =
      this._isDraggingDeadline && this._dragDeadline ? this._dragDeadline : this.task.deadline
    const hasValidDeadline =
      !isSummary &&
      isDeadlineFeatureEnabled &&
      !!deadlineDate &&
      !isNaN(new Date(deadlineDate).getTime())
    const isDeadlineEditable =
      hasValidDeadline &&
      !isReadOnly &&
      this.option.deadline?.editable !== false &&
      movable !== 'none'
    const effectiveTaskForDeadline =
      this._isDraggingDeadline && this._dragDeadline
        ? { ...this.task, deadline: this._dragDeadline }
        : this.task
    const deadlineInfo = hasValidDeadline ? calculateTaskDeadline(effectiveTaskForDeadline) : null
    const isOverdue = Boolean(
      deadlineInfo?.isOverdue && (this.option.deadline?.highlightOverdue !== false),
    )
    const overdueColor = sanitizeCssValue(this.option.deadline?.overdueColor, '#ef4444')
    const deadlineColor = isOverdue
      ? overdueColor
      : sanitizeCssValue(this.option.deadline?.color, '#f59e0b')
    const deadlineX = hasValidDeadline ? this.getX(new Date(deadlineDate!)) : 0
    const barEndEdgeX = isMilestone ? rawX : rawX + rawWidth
    const connectorLeft = Math.min(barEndEdgeX, deadlineX)
    const connectorWidth = Math.abs(deadlineX - barEndEdgeX)
    const showDeadlineConnector =
      hasValidDeadline &&
      this.option.deadline?.showConnector !== false &&
      connectorWidth > 4
    const showOverdueBadge =
      !this._isDraggingDeadline &&
      hasValidDeadline &&
      isOverdue &&
      this.option.deadline?.showOverdueBadge !== false &&
      (deadlineInfo?.overdueDays ?? 0) > 0

    let dragDeadlineLabel = ''
    if (this._isDraggingDeadline && hasValidDeadline && deadlineDate) {
      const locale = this.option.locale ?? jaLocale
      const dForDisplay = new Date(deadlineDate)
      if (this.option.calendar?.pxPerMonth) {
        if (!isMilestone) {
          dForDisplay.setMonth(dForDisplay.getMonth() - 1)
        }
        dragDeadlineLabel = locale.yearMonthFormat
          ? locale.yearMonthFormat(dForDisplay)
          : `${dForDisplay.getFullYear()}/${dForDisplay.getMonth() + 1}`
      } else {
        const isHourlyMode = !!this.option.calendar?.showTime
        if (
          !isHourlyMode &&
          !isMilestone &&
          dForDisplay.getHours() === 0 &&
          dForDisplay.getMinutes() === 0
        ) {
          dForDisplay.setDate(dForDisplay.getDate() - 1)
        }
        dragDeadlineLabel = isHourlyMode
          ? locale.dateTimeFormat(dForDisplay)
          : locale.dateFormat(dForDisplay)
      }
      if (isOverdue && deadlineInfo && deadlineInfo.overdueDays > 0) {
        dragDeadlineLabel += ` (+${deadlineInfo.overdueDays}d)`
      }
    }

    const isProgressFeatureEnabled = this.option.progress?.enabled !== false && !isMilestone
    const isProgressEditable =
      isProgressFeatureEnabled &&
      !isSummary &&
      !isMilestone &&
      (this.task.progressResizable !== undefined
        ? this.task.progressResizable
        : !isReadOnly && (this.option.progress?.editable ?? false))
    const rawProgress = this._isDraggingProgress ? this._dragProgress : this.task.progress
    const hasProgressValue = typeof rawProgress === 'number' && !Number.isNaN(rawProgress)
    const hasProgress = isProgressFeatureEnabled && (hasProgressValue || isProgressEditable)
    const progressVal = hasProgress ? clampProgress(rawProgress ?? 0) : null
    const preferTopForBottomBaseline = hasValidBaseline && baselinePos === 'bottom'
    const flipProgressTop =
      this._progressHandlePlacement === 'top' ||
      (this._progressHandlePlacement === 'auto' && preferTopForBottomBaseline)
    const isProgressAtStart = progressVal !== null && progressVal <= 1
    const isProgressAtEnd = progressVal !== null && progressVal >= 99
    const indicatorPosition = this.option.progress?.indicatorPosition ?? 'full'
    const showProgressLabel =
      (!isSummary || (this.option.progress?.showSummaryLabel ?? true)) &&
      hasProgress &&
      hasProgressValue &&
      this.option.progress?.showLabel === true
    const labelPosition = this.option.progress?.labelPosition ?? 'inside'
    const progressLabelText =
      showProgressLabel && progressVal !== null
        ? this.option.progress?.labelFormatter
          ? this.option.progress.labelFormatter(progressVal, this.task)
          : `${Math.round(progressVal)}%`
        : ''
    const safeSummaryProgressColor = sanitizeCssValue(this.option.progress?.summaryColor, '')
    const safeTaskProgressColor = sanitizeCssValue(
      this.task.progressColor ?? this.option.progress?.color,
      '',
    )
    const progressColorStyle = isSummary
      ? (safeSummaryProgressColor ? `background-color: ${safeSummaryProgressColor};` : '')
      : (safeTaskProgressColor ? `background-color: ${safeTaskProgressColor};` : '')
    const safeBaselineStyle = sanitizeInlineStyle(baselineData?.style)
    const safeTaskStyle = sanitizeInlineStyle(this.task.style)
    const safeProgressStyle = sanitizeInlineStyle(this.task.progressStyle)
    const safeLabelStyle = sanitizeInlineStyle(this.task.labelStyle)

    const isFiltered =
      (this.task as any)._isFilteredOut === true ||
      (typeof this.task.style === 'string' && /opacity:\s*0(\.\d+)?/i.test(this.task.style))

    const isFloatEnabled =
      this.option.float?.enabled === true &&
      !isSummary &&
      this.floatInfo !== null &&
      this.floatInfo !== undefined
    const floatMode = this.option.float?.mode ?? 'total'
    const floatHeight = Math.max(6, Math.round(actualBarHeight * 0.45))
    const floatTop = actualBarY + Math.round((actualBarHeight - floatHeight) / 2)
    const totalFloatEndX =
      isFloatEnabled && this.floatInfo && this.floatInfo.totalFloatMs > 0
        ? this.getX(this.floatInfo.totalFloatEndDate)
        : barEndEdgeX
    const freeFloatEndX =
      isFloatEnabled && this.floatInfo && this.floatInfo.freeFloatMs > 0
        ? this.getX(this.floatInfo.freeFloatEndDate)
        : barEndEdgeX
    const totalFloatWidth = Math.max(0, totalFloatEndX - barEndEdgeX)
    const freeFloatWidth = Math.max(0, freeFloatEndX - barEndEdgeX)
    const showTotalFloatBar =
      isFloatEnabled &&
      (floatMode === 'total' || floatMode === 'both') &&
      totalFloatWidth > 1
    const showFreeFloatBar =
      isFloatEnabled &&
      (floatMode === 'free' || floatMode === 'both') &&
      freeFloatWidth > 1
    const isNegativeFloat = Boolean(isFloatEnabled && this.floatInfo?.isNegative)
    const safeTotalFloatColor = sanitizeCssValue(this.option.float?.totalFloatColor, '')
    const safeFreeFloatColor = sanitizeCssValue(this.option.float?.freeFloatColor, '')
    const safeNegativeFloatColor = sanitizeCssValue(this.option.float?.negativeFloatColor, '')
    const floatLabelDays =
      isFloatEnabled && this.floatInfo
        ? floatMode === 'free'
          ? (this.floatInfo.freeFloatWorkingDays ?? this.floatInfo.freeFloatDays)
          : (this.floatInfo.totalFloatWorkingDays ?? this.floatInfo.totalFloatDays)
        : 0
    const showFloatLabel =
      isFloatEnabled &&
      this.option.float?.showLabel === true &&
      (isNegativeFloat || floatLabelDays > 0)
    const floatLabelLeft = isNegativeFloat
      ? barEndEdgeX + 4
      : Math.max(
          showTotalFloatBar ? barEndEdgeX + totalFloatWidth : barEndEdgeX,
          showFreeFloatBar ? barEndEdgeX + freeFloatWidth : barEndEdgeX,
        ) + 4
    const floatLabelText =
      floatLabelDays > 0 ? `+${floatLabelDays}d` : `${floatLabelDays}d`

    const ariaLocale = this.option.locale ?? jaLocale
    const ariaTaskName = this.task.name || ariaLocale.dragOverlay.noTitle
    const ariaStartStr = this.option.calendar?.pxPerMonth
      ? ariaLocale.yearMonthFormat(this.task.start)
      : this.option.calendar?.showTime
        ? ariaLocale.dateTimeFormat(this.task.start)
        : ariaLocale.dateFormat(this.task.start)
    const ariaEndStr = this.option.calendar?.pxPerMonth
      ? ariaLocale.yearMonthFormat(this.task.end)
      : this.option.calendar?.showTime
        ? ariaLocale.dateTimeFormat(this.task.end)
        : ariaLocale.dateFormat(this.task.end)
    const ariaBarLabel = ariaLocale.aria?.taskBarLabel
      ? ariaLocale.aria.taskBarLabel(
          ariaTaskName,
          ariaStartStr,
          ariaEndStr,
          hasProgressValue && progressVal !== null ? Math.round(progressVal) : undefined,
        )
      : `${ariaTaskName} (${ariaStartStr} - ${ariaEndStr})`

    return html`
      ${hasValidBaseline
        ? html`
            <div
              class="baseline-group ${isSummary ? 'summary-baseline-group' : ''} ${baselinePos === 'overlay'
                ? 'baseline-overlay'
                : ''} ${isFiltered ? 'filtered-out' : ''}"
              style="
                left: ${bx}px;
                top: ${baselineY}px;
                width: ${bwidth}px;
                height: ${baselinePos === 'overlay' ? barHeight : baselineHeight}px;
              "
              @dragstart="${this.onNativeDragStart}"
              @mouseenter="${this.onBaselineMouseEnter}"
              @mouseleave="${this.onBaselineMouseLeave}"
            >
              <div
                class="baseline-bar ${isSummary ? 'summary-baseline-bar' : ''}"
                style="
                  border-radius: ${isSummary ? 0 : baselineCornerRadius}px;
                  background-color: ${baselineColor};
                  ${safeBaselineStyle ? `${safeBaselineStyle};` : ''}
                "
              >
                ${hasBaselineProgress && baselineProgressVal !== null
                  ? html`<div
                      class="baseline-progress-bar"
                      style="width: ${baselineProgressVal}%;"
                    ></div>`
                  : ''}
              </div>
            </div>
          `
        : ''}
      <div
        class="task-group ${isSummary ? 'summary-task-group' : ''} ${isMilestone ? 'milestone-task-group' : ''} ${isDelayed ? 'task-delayed' : ''} ${isOverdue ? 'task-overdue' : ''} ${isNegativeFloat ? 'task-negative-float' : ''} ${isFiltered ? 'filtered-out' : ''}"
        role="button"
        aria-label="${ariaBarLabel}"
        aria-selected="${this.selected ? 'true' : 'false'}"
        aria-disabled="${isReadOnly ? 'true' : nothing}"
        style="
          left: ${x}px;
          top: ${groupTop}px;
          width: ${width}px;
          height: ${groupHeight}px;
          ${isDelayed ? `--moguchart-delay-color: ${delayColor};` : ''}
          ${isOverdue ? `--moguchart-overdue-color: ${overdueColor};` : ''}
          ${isNegativeFloat && safeNegativeFloatColor ? `--moguchart-negative-float-bar-color: ${safeNegativeFloatColor};` : ''}
        "
        @pointerdown="${this.onTaskGroupPointerDown}"
        @dragstart="${this.onNativeDragStart}"
        @mouseenter="${this.onMouseEnter}"
        @mouseleave="${this.onMouseLeave}"
        @click="${this.onClick}"
        @dblclick="${this.onDblClick}"
        @contextmenu="${this.onContextMenu}"
      >
        <div
          class="bar ${isSummary ? 'summary-bar' : ''} ${isMilestone ? 'milestone-bar' : ''}"
          style="border-radius: ${isSummary ? 0 : isMilestone ? 2 : barCornerRadius}px; ${isMilestone
            ? `background-color: ${milestoneColor};`
            : ''} ${safeTaskStyle ? `${safeTaskStyle};` : ''} ${getPatternStyle(
            this.task.pattern,
          )}; ${!canMove ? 'cursor: pointer;' : ''}"
          @pointerdown="${canMove ? this.onMoveStart : undefined}"
        >
          ${hasProgress && progressVal !== null && (hasProgressValue || this._isDraggingProgress)
            ? html`<div
                class="progress-bar ${indicatorPosition !== 'full'
                  ? `indicator-${indicatorPosition}`
                  : ''} ${this._isDraggingProgress ? 'dragging' : ''}"
                role="progressbar"
                aria-valuemin="0"
                aria-valuemax="100"
                aria-valuenow="${Math.round(progressVal)}"
                style="width: ${progressVal}%; ${progressColorStyle} ${safeProgressStyle ? `${safeProgressStyle};` : ''}"
              ></div>`
            : ''}
          ${this.option.customRendering?.barContent ? this.option.customRendering.barContent(this.task) : ''}
        </div>
        ${!this.option.customRendering?.barContent && this.task.name
          ? html`<div
              class="bar-label pos-${effectiveBarLabelPos}"
              style="${safeLabelStyle ? `${safeLabelStyle}; ` : ''}${isFiltered ? 'opacity: 0.2;' : ''}"
            >${this.task.name}</div>`
          : ''}
        ${showProgressLabel && progressLabelText
          ? html`<div class="progress-label pos-${labelPosition}" style="${isFiltered ? 'opacity: 0.2;' : ''}">${progressLabelText}</div>`
          : ''}
        ${canResize
          ? html`
              <div class="handle-left" @pointerdown="${(e: PointerEvent) => this.onResizeStart(e, 'left')}"></div>
              <div class="handle-right" @pointerdown="${(e: PointerEvent) => this.onResizeStart(e, 'right')}"></div>
            `
          : ''}
        ${isProgressEditable && progressVal !== null
          ? html`<div
              class="handle-progress ${this._isDraggingProgress ? 'dragging' : ''} ${flipProgressTop ? 'flip-top' : ''} ${isProgressAtStart ? 'at-start' : ''} ${isProgressAtEnd ? 'at-end' : ''}"
              style="left: ${progressVal}%;"
              @pointerdown="${this.onProgressDragStart}"
            >
              <div class="handle-progress-line"></div>
              <div class="handle-progress-knob"></div>
            </div>`
          : ''}
        ${!isReadOnly && !isSummary && this.option.dependency?.showConnectors !== false && this.option.dependency?.creatable !== false
          ? html`
              <div
                class="connector-left"
                @pointerdown="${(e: PointerEvent) => this.onConnectorDragStart(e, 'start')}"
              ></div>
              <div
                class="connector-right"
                @pointerdown="${(e: PointerEvent) => this.onConnectorDragStart(e, 'end')}"
              ></div>
            `
          : ''}
      </div>
      ${showTotalFloatBar
        ? html`
            <div
              class="float-bar-total ${isFiltered ? 'filtered-out' : ''}"
              style="
                left: ${barEndEdgeX}px;
                top: ${floatTop}px;
                width: ${totalFloatWidth}px;
                height: ${floatHeight}px;
                ${safeTotalFloatColor ? `--moguchart-total-float-bar-color: ${safeTotalFloatColor};` : ''}
              "
            ></div>
          `
        : ''}
      ${showFreeFloatBar
        ? html`
            <div
              class="float-bar-free ${isFiltered ? 'filtered-out' : ''}"
              style="
                left: ${barEndEdgeX}px;
                top: ${floatTop}px;
                width: ${freeFloatWidth}px;
                height: ${floatHeight}px;
                ${safeFreeFloatColor ? `--moguchart-free-float-bar-color: ${safeFreeFloatColor};` : ''}
              "
            ></div>
          `
        : ''}
      ${showFloatLabel
        ? html`
            <div
              class="float-bar-label ${isNegativeFloat ? 'negative' : ''} ${isFiltered ? 'filtered-out' : ''}"
              style="
                left: ${floatLabelLeft}px;
                top: ${actualBarY + actualBarHeight / 2}px;
                ${isNegativeFloat && safeNegativeFloatColor ? `--moguchart-negative-float-bar-color: ${safeNegativeFloatColor};` : ''}
              "
            >
              ${floatLabelText}
            </div>
          `
        : ''}
      ${showDeadlineConnector
        ? html`
            <div
              class="deadline-connector ${isOverdue ? 'overdue' : ''} ${isFiltered ? 'filtered-out' : ''}"
              style="
                left: ${connectorLeft}px;
                top: ${actualBarY + actualBarHeight / 2}px;
                width: ${connectorWidth}px;
                --moguchart-deadline-color: ${deadlineColor};
                --moguchart-overdue-color: ${overdueColor};
              "
            ></div>
          `
        : ''}
      ${hasValidDeadline
        ? html`
            <div
              class="deadline-marker ${isDeadlineEditable ? 'editable' : ''} ${this._isDraggingDeadline ? 'dragging' : ''} ${isOverdue ? 'overdue' : ''} ${isFiltered ? 'filtered-out' : ''}"
              style="
                left: ${deadlineX}px;
                top: ${actualBarY - 2}px;
                height: ${actualBarHeight + 4}px;
                --moguchart-deadline-color: ${deadlineColor};
                --moguchart-overdue-color: ${overdueColor};
              "
              @pointerdown="${isDeadlineEditable ? this.onDeadlineDragStart : undefined}"
              @dragstart="${this.onNativeDragStart}"
              @mouseenter="${this.onDeadlineMouseEnter}"
              @mouseleave="${this.onDeadlineMouseLeave}"
              @click="${this.onClick}"
              @dblclick="${this.onDblClick}"
            >
              ${this._isDraggingDeadline && dragDeadlineLabel
                ? html`<span class="deadline-drag-badge">${dragDeadlineLabel}</span>`
                : ''}
              ${showOverdueBadge && deadlineInfo
                ? html`<span class="deadline-overdue-badge">+${deadlineInfo.overdueDays}d</span>`
                : ''}
            </div>
          `
        : ''}
    `
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'gantt-bar': GanttBarElement
  }
}
