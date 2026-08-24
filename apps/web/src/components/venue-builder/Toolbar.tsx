import React from 'react';
import { EditorTool } from './types';

interface ToolbarProps {
  currentTool: EditorTool;
  setCurrentTool: (tool: EditorTool) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onAutoLabel: () => void;
  onOpenPresets: () => void;
  onAddRow: () => void;
  onDeleteSelected: () => void;
  onClear: () => void;
  selectedCount: number;
}

export const Toolbar: React.FC<ToolbarProps> = ({
  currentTool,
  setCurrentTool,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onAutoLabel,
  onOpenPresets,
  onAddRow,
  onDeleteSelected,
  onClear,
  selectedCount
}) => {
  return (
    <div className="builder-toolbar">
      <div className="tool-section">
        <span className="tool-section-label">Modes</span>
        <button
          className={`tool-btn ${currentTool === 'select' ? 'active' : ''}`}
          onClick={() => setCurrentTool('select')}
          title="Box Marquee / Select Tool"
        >
          🔍 Select
        </button>
        <button
          className={`tool-btn ${currentTool === 'add' ? 'active' : ''}`}
          onClick={() => setCurrentTool('add')}
          title="Click to place single seat"
        >
          ➕ Add Seat
        </button>
        <button
          className={`tool-btn ${currentTool === 'eraser' ? 'active' : ''}`}
          onClick={() => setCurrentTool('eraser')}
          title="Eraser / Click to remove seat"
        >
          ❌ Eraser
        </button>
      </div>

      <div className="tool-divider" />

      <div className="tool-section">
        <span className="tool-section-label">Paint Category</span>
        <button
          className={`tool-btn paint-btn paint-premium ${currentTool === 'paint_premium' ? 'active' : ''}`}
          onClick={() => setCurrentTool('paint_premium')}
          title="Paint Premium Category"
        >
          <span className="paint-dot premium" /> Premium
        </button>
        <button
          className={`tool-btn paint-btn paint-standard ${currentTool === 'paint_standard' ? 'active' : ''}`}
          onClick={() => setCurrentTool('paint_standard')}
          title="Paint Standard Category"
        >
          <span className="paint-dot standard" /> Standard
        </button>
        <button
          className={`tool-btn paint-btn paint-economy ${currentTool === 'paint_economy' ? 'active' : ''}`}
          onClick={() => setCurrentTool('paint_economy')}
          title="Paint Economy Category"
        >
          <span className="paint-dot economy" /> Economy
        </button>
        <button
          className={`tool-btn paint-btn paint-accessible ${currentTool === 'paint_accessible' ? 'active' : ''}`}
          onClick={() => setCurrentTool('paint_accessible')}
          title="Toggle Wheelchair / Accessible Flag"
        >
          <span className="paint-dot accessible" /> ♿ Accessible
        </button>
      </div>

      <div className="tool-divider" />

      <div className="tool-section">
        <span className="tool-section-label">Actions</span>
        <button className="tool-btn" onClick={onAddRow} title="Add a full row of seats">
          Row +
        </button>
        <button className="tool-btn" onClick={onAutoLabel} title="Sort and automatically assign Row A-Z and 1..N numbers">
          ✨ Auto-Label
        </button>
        <button className="tool-btn" onClick={onOpenPresets} title="Generate Amphitheater, Cinema or Auditorium preset">
          📐 Presets
        </button>
        {selectedCount > 0 && (
          <button className="tool-btn delete-btn" onClick={onDeleteSelected}>
            Delete ({selectedCount})
          </button>
        )}
      </div>

      <div className="tool-divider" />

      <div className="tool-section history-section">
        <button className="tool-btn icon-btn" onClick={onUndo} disabled={!canUndo} title="Undo (Ctrl+Z)">
          ↩
        </button>
        <button className="tool-btn icon-btn" onClick={onRedo} disabled={!canRedo} title="Redo (Ctrl+Y)">
          ↪
        </button>
        <button className="tool-btn icon-btn clear-btn" onClick={onClear} title="Clear all seats">
          🗑️
        </button>
      </div>
    </div>
  );
};
