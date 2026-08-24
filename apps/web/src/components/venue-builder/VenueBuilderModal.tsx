import React, { useState, useEffect, useCallback } from 'react';
import { VenueDto, SeatLayoutDto, SeatCategory } from '@ticket-booking/shared';
import { CanvasSeat, EditorTool, HistoryState } from './types';
import { Toolbar } from './Toolbar';
import { CanvasEditor } from './CanvasEditor';
import { SeatMetrics } from './SeatMetrics';
import { PresetModal } from './PresetModal';
import { autoLabelSeats, generateAmphitheaterPreset } from './utils';
import { apiClient } from '../../services/api-client';

interface VenueBuilderModalProps {
  isOpen: boolean;
  venues: VenueDto[];
  initialVenue?: VenueDto | null;
  initialLayout?: SeatLayoutDto | null;
  onClose: () => void;
  onSaveSuccess: () => void;
}

export const VenueBuilderModal: React.FC<VenueBuilderModalProps> = ({
  isOpen,
  venues,
  initialVenue,
  initialLayout,
  onClose,
  onSaveSuccess
}) => {
  const [selectedVenueId, setSelectedVenueId] = useState<string>(
    initialVenue?.id || (venues.length > 0 ? venues[0].id : '')
  );
  const [isCreatingNewVenue, setIsCreatingNewVenue] = useState<boolean>(venues.length === 0);
  const [newVenueName, setNewVenueName] = useState('');
  const [newVenueAddress, setNewVenueAddress] = useState('');
  const [newVenueCity, setNewVenueCity] = useState('');
  const [layoutName, setLayoutName] = useState('');

  const [seats, setSeats] = useState<CanvasSeat[]>([]);
  const [currentTool, setCurrentTool] = useState<EditorTool>('select');
  const [presetModalOpen, setPresetModalOpen] = useState<boolean>(false);

  const [history, setHistory] = useState<HistoryState[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);

  const [saving, setSaving] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      if (initialLayout && initialLayout.seats) {
        const loadedSeats: CanvasSeat[] = initialLayout.seats.map((s, idx) => ({
          id: s.id || `seat-init-${idx}`,
          rowLabel: s.rowLabel,
          seatNumber: s.seatNumber,
          gridRow: s.gridRow,
          gridCol: s.gridCol,
          coordX: s.coordX,
          coordY: s.coordY,
          category: s.category,
          isAccessible: s.isAccessible
        }));
        setSeats(loadedSeats);
        setLayoutName(`${initialLayout.name} (Customized)`);
        setHistory([{ seats: loadedSeats }]);
        setHistoryIndex(0);
      } else {
        const initial = generateAmphitheaterPreset(8, 16);
        setSeats(initial);
        setLayoutName('Main Auditorium Layout');
        setHistory([{ seats: initial }]);
        setHistoryIndex(0);
      }

      if (initialVenue) {
        setSelectedVenueId(initialVenue.id);
        setIsCreatingNewVenue(false);
      } else if (venues.length > 0) {
        setSelectedVenueId(venues[0].id);
        setIsCreatingNewVenue(false);
      } else {
        setIsCreatingNewVenue(true);
      }
    }
  }, [isOpen, initialVenue, initialLayout, venues]);

  const pushHistory = useCallback(
    (newSeats: CanvasSeat[]) => {
      setHistory((prev) => {
        const next = prev.slice(0, historyIndex + 1);
        return [...next, { seats: newSeats }];
      });
      setHistoryIndex((prev) => prev + 1);
    },
    [historyIndex]
  );

  const handleUndo = useCallback(() => {
    if (historyIndex > 0) {
      const prevIndex = historyIndex - 1;
      setHistoryIndex(prevIndex);
      setSeats(history[prevIndex].seats);
    }
  }, [historyIndex, history]);

  const handleRedo = useCallback(() => {
    if (historyIndex < history.length - 1) {
      const nextIndex = historyIndex + 1;
      setHistoryIndex(nextIndex);
      setSeats(history[nextIndex].seats);
    }
  }, [historyIndex, history]);

  const handleAutoLabel = () => {
    const labeled = autoLabelSeats(seats);
    setSeats(labeled);
    pushHistory(labeled);
  };

  const handleAddRow = () => {
    const startY = seats.length > 0 ? Math.max(...seats.map((s) => s.coordY)) + 40 : 100;
    const newRowSeats: CanvasSeat[] = [];
    const count = 16;
    for (let i = 0; i < count; i++) {
      newRowSeats.push({
        id: `seat-row-${Date.now()}-${i}`,
        rowLabel: '?',
        seatNumber: i + 1,
        gridRow: 1,
        gridCol: i + 1,
        coordX: 180 + i * 36,
        coordY: startY,
        category: SeatCategory.STANDARD,
        isAccessible: false
      });
    }
    const updated = autoLabelSeats([...seats, ...newRowSeats]);
    setSeats(updated);
    pushHistory(updated);
  };

  const handleDeleteSelected = () => {
    const remaining = seats.filter((s) => !s.selected);
    const updated = autoLabelSeats(remaining);
    setSeats(updated);
    pushHistory(updated);
  };

  const handleClear = () => {
    setSeats([]);
    pushHistory([]);
  };

  const handleApplyPreset = (presetSeats: CanvasSeat[]) => {
    const labeled = autoLabelSeats(presetSeats);
    setSeats(labeled);
    pushHistory(labeled);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        handleRedo();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (seats.some((s) => s.selected)) {
          handleDeleteSelected();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, handleUndo, handleRedo, seats]);

  const handleSave = async () => {
    if (seats.length === 0) {
      setErrorMessage('Layout must have at least 1 seat.');
      return;
    }

    setSaving(true);
    setErrorMessage(null);

    try {
      let targetVenueId = selectedVenueId;

      if (isCreatingNewVenue) {
        if (!newVenueName || !newVenueAddress || !newVenueCity) {
          setErrorMessage('Please complete all venue fields.');
          setSaving(false);
          return;
        }

        const venueRes = await apiClient<VenueDto>('/api/venues', {
          method: 'POST',
          body: JSON.stringify({
            name: newVenueName,
            address: newVenueAddress,
            city: newVenueCity,
            totalRows: 20,
            totalCols: 30
          })
        });

        if (!venueRes.success) {
          setErrorMessage(venueRes.error.message);
          setSaving(false);
          return;
        }

        targetVenueId = venueRes.data.id;
      }

      const labeledSeats = autoLabelSeats(seats);

      const layoutRes = await apiClient<SeatLayoutDto>(`/api/venues/${targetVenueId}/layouts`, {
        method: 'POST',
        body: JSON.stringify({
          name: layoutName || 'Default Custom Layout',
          seats: labeledSeats.map((s) => ({
            rowLabel: s.rowLabel,
            seatNumber: s.seatNumber,
            gridRow: s.gridRow,
            gridCol: s.gridCol,
            coordX: s.coordX,
            coordY: s.coordY,
            category: s.category,
            isAccessible: s.isAccessible
          }))
        })
      });

      if (layoutRes.success) {
        onSaveSuccess();
        onClose();
      } else {
        setErrorMessage(layoutRes.error.message);
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to save venue layout');
    }

    setSaving(false);
  };

  if (!isOpen) return null;

  const selectedCount = seats.filter((s) => s.selected).length;

  return (
    <div className="fullscreen-builder-modal">
      <div className="builder-header">
        <div className="builder-title-group">
          <div className="logo-badge">🎨</div>
          <div>
            <h2 className="brand-title">Interactive Venue & Layout Studio</h2>
            <p className="brand-subtitle">Visual coordinate placement, paint tools, and irregular geometry editor</p>
          </div>
        </div>

        <div className="builder-top-actions">
          <button className="button button-outline" onClick={onClose}>
            Cancel
          </button>
          <button className="button button-success" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving Layout...' : 'Save & Publish Layout'}
          </button>
        </div>
      </div>

      {errorMessage && <div className="error-banner" style={{ margin: '0.75rem 1.5rem' }}>{errorMessage}</div>}

      <div className="builder-config-bar">
        <div className="config-group">
          <div className="config-item">
            <label>Venue Destination</label>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              {!isCreatingNewVenue ? (
                <select
                  value={selectedVenueId}
                  onChange={(e) => setSelectedVenueId(e.target.value)}
                  className="select-field"
                >
                  {venues.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name} ({v.city})
                    </option>
                  ))}
                </select>
              ) : (
                <span className="badge-new-venue">+ Creating New Venue</span>
              )}

              <button
                className="button button-ghost"
                style={{ fontSize: '0.78rem', padding: '0.2rem 0.5rem' }}
                onClick={() => setIsCreatingNewVenue(!isCreatingNewVenue)}
              >
                {isCreatingNewVenue ? 'Select Existing Venue' : '+ New Venue'}
              </button>
            </div>
          </div>

          {isCreatingNewVenue && (
            <>
              <div className="config-item">
                <label>Venue Name</label>
                <input
                  type="text"
                  placeholder="Royal Symphony Hall"
                  value={newVenueName}
                  onChange={(e) => setNewVenueName(e.target.value)}
                />
              </div>
              <div className="config-item">
                <label>Address</label>
                <input
                  type="text"
                  placeholder="100 Orchestra Way"
                  value={newVenueAddress}
                  onChange={(e) => setNewVenueAddress(e.target.value)}
                />
              </div>
              <div className="config-item">
                <label>City</label>
                <input
                  type="text"
                  placeholder="San Francisco"
                  value={newVenueCity}
                  onChange={(e) => setNewVenueCity(e.target.value)}
                />
              </div>
            </>
          )}

          <div className="config-item">
            <label>Layout Setup Name</label>
            <input
              type="text"
              placeholder="e.g. Center Stage Acoustic"
              value={layoutName}
              onChange={(e) => setLayoutName(e.target.value)}
            />
          </div>
        </div>

        <SeatMetrics seats={seats} />
      </div>

      <Toolbar
        currentTool={currentTool}
        setCurrentTool={setCurrentTool}
        canUndo={historyIndex > 0}
        canRedo={historyIndex < history.length - 1}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onAutoLabel={handleAutoLabel}
        onOpenPresets={() => setPresetModalOpen(true)}
        onAddRow={handleAddRow}
        onDeleteSelected={handleDeleteSelected}
        onClear={handleClear}
        selectedCount={selectedCount}
      />

      <CanvasEditor
        seats={seats}
        currentTool={currentTool}
        onSeatsChange={setSeats}
        onSaveHistory={pushHistory}
      />

      <PresetModal
        isOpen={presetModalOpen}
        onClose={() => setPresetModalOpen(false)}
        onApplyPreset={handleApplyPreset}
      />
    </div>
  );
};
