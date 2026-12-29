import { css } from 'lit'

export const ganttCalendarStyles = css`
    :host {
      display: flex;
      width: fit-content;
      min-width: 100%;
      box-sizing: border-box;
      position: sticky;
      top: 0;
      z-index: 500;
      background: var(--moguchart-cal-bg, #f8fafc);
      border-bottom: 2px solid var(--moguchart-cal-border, #e2e8f0);
      color: var(--moguchart-cal-text, #1e293b);
    }
    .label-placeholder {
      flex-shrink: 0;
      box-sizing: border-box;
      position: sticky;
      left: 0;
      z-index: 100;
      background: inherit;
      display: flex;
      align-items: center;
      justify-content: flex-end;
      padding-right: 4px;
      overflow: hidden;
      border-right: 1px solid var(--moguchart-cal-border, #e2e8f0);
    }
    .column-resizer {
      position: absolute;
      top: 0;
      right: 0;
      width: 6px;
      height: 100%;
      cursor: col-resize;
      z-index: 10;
      touch-action: none;
    }
    .column-resizer::before {
      content: '';
      position: absolute;
      top: 0;
      bottom: 0;
      left: -6px;
      right: -4px;
    }
    .column-resizer:hover,
    .column-resizer:active {
      background-color: #3b82f6;
    }
    .grid-header-cell.is-sortable {
      cursor: pointer;
    }
    .grid-header-cell.is-reorderable.is-sortable {
      cursor: pointer;
    }
    .grid-header-cell.is-reorderable:active {
      cursor: grabbing;
    }
    .grid-header-cell.is-sorted {
      background-color: rgba(59, 130, 246, 0.08);
    }
    .grid-sort-icon {
      flex-shrink: 0;
      color: #3b82f6;
      pointer-events: none;
    }
    .grid-header-cell.is-dragging {
      opacity: 0.45;
      background-color: rgba(59, 130, 246, 0.12);
      cursor: grabbing;
    }
    .grid-header-cell.drop-target-left::after,
    .grid-header-cell.drop-target-right::after {
      content: '';
      position: absolute;
      top: 0;
      bottom: 0;
      width: 3px;
      background-color: #3b82f6;
      z-index: 20;
      pointer-events: none;
    }
    .grid-header-cell.drop-target-left::after {
      left: 0;
    }
    .grid-header-cell.drop-target-right::after {
      right: 0;
    }
    .grid-pinned-left {
      position: relative;
      z-index: 3;
      transition: box-shadow 0.15s ease;
    }
    .grid-pinned-left.has-scroll-shadow {
      box-shadow: 4px 0 8px -2px rgba(15, 23, 42, 0.18);
    }
    .calendar-group {
      display: flex;
      flex-direction: column;
      position: relative;
      z-index: 70;
    }
    .quarters-container {
      display: flex;
    }
    .quarter-cell {
      box-sizing: border-box;
      padding: 3px 6px;
      font-size: calc(11px * var(--moguchart-font-scale, 1));
      font-weight: 700;
      flex-shrink: 0;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .months-container {
      display: flex;
      background: var(--moguchart-cal-surface, #ffffff);
      border-bottom: 1px solid var(--moguchart-cal-border, #e2e8f0);
    }
    .month-cell {
      box-sizing: border-box;
      padding: 4px 8px;
      font-size: calc(12px * var(--moguchart-font-scale, 1));
      font-weight: bold;
      flex-shrink: 0;
      white-space: nowrap;
      overflow: hidden;
    }
    .weeks-container {
      display: flex;
    }
    .week-cell {
      box-sizing: border-box;
      padding: 4px 0;
      font-size: calc(10px * var(--moguchart-font-scale, 1));
      font-weight: bold;
      text-align: center;
      flex-shrink: 0;
      white-space: nowrap;
      overflow: hidden;
    }
    .days-container {
      display: flex;
    }
    .day-cell {
      text-align: center;
      font-size: calc(10px * var(--moguchart-font-scale, 1));
      padding: 6px 0;
      flex-shrink: 0;
      box-sizing: border-box;
      word-break: break-all;
      line-height: 1.1;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .hours-container {
      display: flex;
      border-top: 1px solid var(--moguchart-cal-border, #e2e8f0);
    }
    .hour-cell {
      text-align: center;
      font-size: calc(10px * var(--moguchart-font-scale, 1));
      padding: 2px 0;
      flex-shrink: 0;
      box-sizing: border-box;
      overflow: hidden;
    }
    .current-time-badge {
      position: absolute;
      bottom: 0;
      transform: translateX(-50%);
      padding: 2px 4px;
      border-radius: 4px;
      font-size: calc(10px * var(--moguchart-font-scale, 1));
      font-weight: bold;
      white-space: nowrap;
      z-index: 10;
      pointer-events: none;
    }
    .milestone-badge {
      position: absolute;
      top: 0;
      transform: translateX(-50%);
      padding: 2px 4px;
      border-radius: 4px;
      font-size: calc(10px * var(--moguchart-font-scale, 1));
      font-weight: bold;
      white-space: nowrap;
      z-index: 9;
      pointer-events: auto;
      color: #ffffff;
      transition: opacity 0.2s ease;
      cursor: default;
    }
    .milestone-badge.milestone-hovered {
      z-index: 200;
    }
    .milestone-connector {
      position: absolute;
      top: 19px;
      bottom: 0px;
      transform: translateX(-50%);
      z-index: 8;
      pointer-events: auto;
      transition: opacity 0.2s ease;
      cursor: default;
    }
    .milestone-connector.milestone-hovered {
      z-index: 199;
    }
    .time-range-header-bar {
      position: absolute;
      top: 0;
      height: calc(16px * var(--moguchart-font-scale, 1));
      box-sizing: border-box;
      z-index: 7;
      pointer-events: none;
      display: flex;
      align-items: center;
      overflow: hidden;
      border-radius: 0 0 3px 3px;
      box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
      transition: opacity 0.15s ease, filter 0.15s ease;
    }
    .time-range-header-bar.interactive {
      pointer-events: auto;
      cursor: pointer;
    }
    .time-range-header-bar.time-range-hovered {
      z-index: 198;
      filter: brightness(0.92) saturate(1.2);
    }
    .time-range-header-label {
      position: sticky;
      left: 4px;
      padding: 0 5px;
      font-size: calc(10px * var(--moguchart-font-scale, 1));
      font-weight: 600;
      line-height: 1.2;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 100%;
      box-sizing: border-box;
      user-select: none;
      -webkit-user-select: none;
    }
`
