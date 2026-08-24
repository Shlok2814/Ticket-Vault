import React, { useState } from 'react';
import {
  generateAmphitheaterPreset,
  generateCinemaPreset,
  generateAuditoriumPreset
} from './utils';
import { CanvasSeat, LayoutPreset } from './types';

interface PresetModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyPreset: (seats: CanvasSeat[]) => void;
}

export const PresetModal: React.FC<PresetModalProps> = ({ isOpen, onClose, onApplyPreset }) => {
  const [selectedType, setSelectedType] = useState<LayoutPreset>('amphitheater');
  const [rows, setRows] = useState(8);
  const [cols, setCols] = useState(18);

  if (!isOpen) return null;

  const handleApply = () => {
    let generated: CanvasSeat[] = [];

    if (selectedType === 'amphitheater') {
      generated = generateAmphitheaterPreset(rows, cols);
    } else if (selectedType === 'cinema') {
      generated = generateCinemaPreset(rows, cols);
    } else if (selectedType === 'auditorium') {
      generated = generateAuditoriumPreset(rows, 5, 8);
    }

    onApplyPreset(generated);
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content preset-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">Venue Preset Generator</h2>
          <button className="close-btn" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="preset-cards-grid">
          <div
            className={`preset-card ${selectedType === 'amphitheater' ? 'active' : ''}`}
            onClick={() => setSelectedType('amphitheater')}
          >
            <div className="preset-icon">🎪</div>
            <div className="preset-name">Curved Amphitheater</div>
            <div className="preset-desc">Arc-shaped rows tailored for concert halls and arenas</div>
          </div>

          <div
            className={`preset-card ${selectedType === 'cinema' ? 'active' : ''}`}
            onClick={() => setSelectedType('cinema')}
          >
            <div className="preset-icon">🎬</div>
            <div className="preset-name">Cinema Screen</div>
            <div className="preset-desc">Tiered theater grid with central walkway aisle</div>
          </div>

          <div
            className={`preset-card ${selectedType === 'auditorium' ? 'active' : ''}`}
            onClick={() => setSelectedType('auditorium')}
          >
            <div className="preset-icon">🏛️</div>
            <div className="preset-name">Auditorium</div>
            <div className="preset-desc">3-section layout (Left, Center, Right) with dual aisles</div>
          </div>
        </div>

        <div className="form-group" style={{ marginTop: '1.2rem' }}>
          <div style={{ display: 'flex', gap: '1rem' }}>
            <div className="form-field" style={{ flex: 1 }}>
              <label>Number of Rows</label>
              <input
                type="number"
                min={2}
                max={26}
                value={rows}
                onChange={(e) => setRows(Math.max(2, parseInt(e.target.value) || 2))}
              />
            </div>
            <div className="form-field" style={{ flex: 1 }}>
              <label>Seats per Row</label>
              <input
                type="number"
                min={4}
                max={30}
                value={cols}
                onChange={(e) => setCols(Math.max(4, parseInt(e.target.value) || 4))}
              />
            </div>
          </div>

          <button className="button button-full" onClick={handleApply}>
            Generate & Replace Canvas Layout
          </button>
        </div>
      </div>
    </div>
  );
};
