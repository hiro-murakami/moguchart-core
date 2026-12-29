import { css, unsafeCSS } from 'lit'
import { DEFAULT_BAR_COLOR } from '../core/constants.js'

export const ganttBarStyles = css`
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
    .bar-label-sticky-track {
      position: absolute;
      inset: 0;
      padding: 2px 6px 0;
      box-sizing: border-box;
      pointer-events: none;
      z-index: 5;
    }
    .bar-label.sticky-label {
      position: sticky;
      display: inline-block;
      top: auto;
      left: calc(var(--moguchart-row-header-width, 0px) + 6px);
      max-width: 100%;
      vertical-align: top;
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
