import React, { useState } from 'react';
import { VenueDto, SeatLayoutDto } from '@ticket-booking/shared';
import { apiClient } from '../../services/api-client';

interface DuplicateLayoutModalProps {
  isOpen: boolean;
  sourceLayout: SeatLayoutDto | null;
  venues: VenueDto[];
  onClose: () => void;
  onSuccess: (clonedLayout: SeatLayoutDto) => void;
}

export const DuplicateLayoutModal: React.FC<DuplicateLayoutModalProps> = ({
  isOpen,
  sourceLayout,
  venues,
  onClose,
  onSuccess
}) => {
  const [clonedName, setClonedName] = useState(
    sourceLayout ? `${sourceLayout.name} (Copy)` : ''
  );
  const [targetVenueId, setTargetVenueId] = useState<string>(
    sourceLayout ? sourceLayout.venueId : venues[0]?.id || ''
  );
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen || !sourceLayout) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setLoading(true);

    const res = await apiClient<SeatLayoutDto>(`/api/layouts/${sourceLayout.id}/duplicate`, {
      method: 'POST',
      body: JSON.stringify({
        name: clonedName,
        targetVenueId: targetVenueId || undefined
      })
    });

    if (res.success) {
      onSuccess(res.data);
      onClose();
    } else {
      setErrorMessage(res.error.message);
    }

    setLoading(false);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">Clone Seat Layout</h2>
          <button className="close-btn" onClick={onClose}>
            ✕
          </button>
        </div>

        {errorMessage && <div className="error-banner">{errorMessage}</div>}

        <form onSubmit={handleSubmit} className="form-group">
          <div className="form-field">
            <label>Source Layout</label>
            <input type="text" disabled value={`${sourceLayout.name} (${sourceLayout.totalCapacity} seats)`} />
          </div>

          <div className="form-field">
            <label>New Layout Name</label>
            <input
              type="text"
              required
              placeholder="e.g. Stage Tour Setup - Version B"
              value={clonedName}
              onChange={(e) => setClonedName(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label>Target Venue</label>
            <select
              value={targetVenueId}
              onChange={(e) => setTargetVenueId(e.target.value)}
              className="select-field"
            >
              {venues.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} ({v.city})
                </option>
              ))}
            </select>
          </div>

          <button type="submit" className="button button-full" disabled={loading}>
            {loading ? 'Cloning Layout...' : 'Duplicate & Save'}
          </button>
        </form>
      </div>
    </div>
  );
};
