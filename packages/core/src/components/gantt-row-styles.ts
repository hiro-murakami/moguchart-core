import { css } from 'lit'

export const ganttRowStyles = css`
    :host {
      display: block;
      width: fit-content;
      min-width: 100%;
      box-sizing: border-box;
      background-color: transparent;
    }
    :host([isexporting]) * {
      box-shadow: none !important;
    }
    .row-container {
      display: flex;
      height: 100%;
      box-sizing: border-box;
      background: inherit;
      position: relative;
    }
    .row-container.drop-top::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 2px;
      background-color: #3b82f6;
      z-index: 110;
      pointer-events: none;
    }
    .row-container.drop-bottom::after {
      content: '';
      position: absolute;
      bottom: 0;
      left: 0;
      right: 0;
      height: 2px;
      background-color: #3b82f6;
      z-index: 110;
      pointer-events: none;
    }
    .row-header {
      font-size: calc(13px * var(--moguchart-font-scale, 1));
      display: flex;
      align-items: center;
      gap: 0;
      flex-shrink: 0;
      box-sizing: border-box;
      position: sticky;
      left: 0;
      z-index: 100;
      overflow: hidden;
      user-select: none;
      -webkit-user-select: none;
    }
    .tree-indent-spacer {
      display: inline-block;
      flex-shrink: 0;
    }
    .tree-toggle-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: calc(16px * var(--moguchart-font-scale, 1));
      height: calc(16px * var(--moguchart-font-scale, 1));
      margin-left: calc(6px * var(--moguchart-font-scale, 1));
      margin-right: calc(2px * var(--moguchart-font-scale, 1));
      cursor: pointer;
      user-select: none;
      font-size: calc(11px * var(--moguchart-font-scale, 1));
      line-height: 1;
      color: inherit;
      opacity: 0.7;
      transition:
        transform 0.15s ease,
        opacity 0.15s ease;
      flex-shrink: 0;
      border-radius: calc(3px * var(--moguchart-font-scale, 1));
    }
    .tree-toggle-btn:hover {
      opacity: 1;
      background-color: rgba(128, 128, 128, 0.18);
    }
    .tree-toggle-spacer {
      display: inline-block;
      width: calc(16px * var(--moguchart-font-scale, 1));
      height: calc(16px * var(--moguchart-font-scale, 1));
      margin-left: calc(6px * var(--moguchart-font-scale, 1));
      margin-right: calc(2px * var(--moguchart-font-scale, 1));
      flex-shrink: 0;
    }
    .wbs-code-badge {
      font-family: monospace;
      font-size: calc(11px * var(--moguchart-font-scale, 1));
      opacity: 0.65;
      margin-right: 6px;
      margin-left: 4px;
      flex-shrink: 0;
      user-select: none;
    }
    .row-header-content {
      flex-grow: 1;
      padding: 6px 12px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    :host([isexporting]) .row-header-content,
    :host([isexporting]) .row-header-content * {
      text-overflow: clip !important;
    }
    .bars-container {
      flex: none;
      position: relative;
      user-select: none;
      -webkit-user-select: none;
    }
    .marker-wrapper {
      transition:
        transform 0.15s ease,
        filter 0.15s ease;
      user-select: none;
      -webkit-user-select: none;
    }
    .marker-wrapper.marker-anchor-end {
      transform: translateX(-100%);
    }
    .marker-wrapper:hover {
      transform: scale(1.3);
      filter: brightness(1.15) drop-shadow(0 2px 6px rgba(0, 0, 0, 0.4)) drop-shadow(0 0 8px rgba(255, 255, 255, 0.5));
      z-index: 10 !important;
    }
    .marker-wrapper.marker-anchor-end:hover {
      transform: translateX(-100%) scale(1.3);
    }
    .marker-wrapper.marker-selected {
      filter: brightness(1.2) drop-shadow(0 0 6px rgba(59, 130, 246, 0.7)) drop-shadow(0 0 10px rgba(59, 130, 246, 0.4));
      z-index: 10 !important;
    }
    .marker-wrapper.marker-selected .marker-icon {
      animation: marker-pulse 1.2s ease-in-out infinite;
    }
    @keyframes marker-pulse {
      0%,
      100% {
        opacity: 1;
      }
      50% {
        opacity: 0.65;
      }
    }
    .grid-background {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
    }
    .grid-cell-editable {
      cursor: text;
      position: relative;
      background-color: rgba(255, 255, 255, 0.45);
    }
    :host([theme='dark']) .grid-cell-editable {
      background-color: rgba(255, 255, 255, 0.04);
    }
    .grid-cell-editable:hover {
      background-color: rgba(59, 130, 246, 0.08);
    }
    :host([theme='dark']) .grid-cell-editable:hover {
      background-color: rgba(96, 165, 250, 0.14);
    }
    .grid-cell-readonly {
      background-color: rgba(15, 23, 42, 0.07);
      cursor: default;
    }
    :host([theme='dark']) .grid-cell-readonly {
      background-color: rgba(0, 0, 0, 0.35);
    }
    .grid-cell-readonly .grid-cell-content {
      opacity: 0.55;
    }
    :host([isexporting]) .grid-cell-editable,
    :host([isexporting]) .grid-cell-readonly {
      background-color: transparent !important;
    }
    :host([isexporting]) .grid-cell-readonly .grid-cell-content {
      opacity: 1 !important;
    }
    .grid-cell-editing {
      padding: 0 2px !important;
      background-color: rgba(59, 130, 246, 0.08);
    }
    :host([theme='dark']) .grid-cell-editing {
      background-color: rgba(96, 165, 250, 0.16);
    }
    .grid-cell-editor {
      width: 100%;
      min-width: 0;
      height: calc(100% - 4px);
      max-height: 26px;
      box-sizing: border-box;
      font-family: inherit;
      font-size: calc(12px * var(--moguchart-font-scale, 1));
      color: var(--moguchart-editor-text, #0f172a);
      background-color: var(--moguchart-editor-bg, #ffffff);
      border: 1.5px solid var(--moguchart-editor-border, #3b82f6);
      border-radius: 4px;
      padding: 0 4px;
      outline: none;
      margin: 0;
      color-scheme: light;
      user-select: text;
      -webkit-user-select: text;
    }
    :host([theme='dark']) .grid-cell-editor {
      background-color: var(--moguchart-editor-bg, #1e293b);
      color: var(--moguchart-editor-text, #f8fafc);
      border-color: var(--moguchart-editor-border, #60a5fa);
      color-scheme: dark;
    }
    :host([theme='dark']) .grid-cell-editor option {
      background-color: var(--moguchart-editor-bg, #1e293b);
      color: var(--moguchart-editor-text, #f8fafc);
    }
    .grid-custom-editor-host {
      width: 100%;
      height: 100%;
      display: flex;
      align-items: center;
      min-width: 0;
      user-select: text;
      -webkit-user-select: text;
    }
    .grid-cell-selected {
      background-color: rgba(59, 130, 246, 0.14) !important;
    }
    :host([theme='dark']) .grid-cell-selected {
      background-color: rgba(96, 165, 250, 0.22) !important;
    }
    .grid-cell-anchor {
      box-shadow: inset 0 0 0 2px #2563eb;
      z-index: 4;
    }
    :host([theme='dark']) .grid-cell-anchor {
      box-shadow: inset 0 0 0 2px #60a5fa;
    }
    .grid-pinned-left {
      position: relative;
      z-index: 3;
      transition: box-shadow 0.15s ease;
    }
    .grid-pinned-left.has-scroll-shadow {
      box-shadow: 4px 0 8px -2px rgba(15, 23, 42, 0.18);
    }
    :host([theme='dark']) .grid-pinned-left.has-scroll-shadow {
      box-shadow: 4px 0 10px -2px rgba(0, 0, 0, 0.45);
    }
    :host([isexporting]) .grid-cell-selected {
      background-color: transparent !important;
    }
    :host([isexporting]) .grid-cell-anchor {
      box-shadow: none !important;
    }
    .row-header.row-filtered-out {
      opacity: 0.38;
      transition: opacity 0.15s ease;
    }
    .row-header {
      border-right: 1px solid var(--moguchart-row-border, #e2e8f0);
      border-bottom: 1px solid var(--moguchart-row-border, #e2e8f0);
    }
    .row-container:not(.is-grid) .row-header {
      cursor: pointer;
    }
    .row-container:not(.is-grid).can-reorder .row-header {
      cursor: grab;
    }
    .row-container:not(.is-grid).can-reorder .row-header:active {
      cursor: grabbing;
    }
    .row-container.is-grid .row-header {
      cursor: default;
    }
    .row-container .grid-cell-name,
    .row-container .grid-tree-cell {
      cursor: pointer;
    }
    .row-container.can-reorder .grid-cell-name,
    .row-container.can-reorder .grid-tree-cell {
      cursor: grab;
    }
    .row-container.can-reorder .grid-cell-name:active,
    .row-container.can-reorder .grid-tree-cell:active {
      cursor: grabbing;
    }
    .bars-container {
      border-bottom: 1px solid var(--moguchart-row-border, #e2e8f0);
      box-sizing: border-box;
    }
    .hidden-row-overlay {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      z-index: 5;
      pointer-events: none;
      opacity: 0.5;
    }
    .selected-row-overlay {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      z-index: 1;
      pointer-events: none;
      background-color: var(--moguchart-row-selected, #eff6ff);
      opacity: 0.5;
    }
    .grid-cell-editor {
      background-color: var(--moguchart-editor-bg, var(--moguchart-row-editor-bg, #ffffff));
      color: var(--moguchart-editor-text, var(--moguchart-row-editor-text, #0f172a));
      border-color: var(--moguchart-editor-border, var(--moguchart-row-editor-border, #3b82f6));
    }
    .grid-cell-editor option {
      background-color: var(--moguchart-editor-bg, var(--moguchart-row-editor-bg, #ffffff));
      color: var(--moguchart-editor-text, var(--moguchart-row-editor-text, #0f172a));
    }
    .grid-cell.drop-target-left::after,
    .grid-cell.drop-target-right::after {
      content: '';
      position: absolute;
      top: -1px;
      bottom: -1px;
      width: 3px;
      background-color: #3b82f6;
      z-index: 20;
      pointer-events: none;
    }
    .grid-cell.drop-target-left::after {
      left: 0;
    }
    .grid-cell.drop-target-right::after {
      right: 0;
    }
`
