import React, { useState } from 'react';
import { EventType, EventDto } from '@ticket-booking/shared';
import { apiClient } from '../../services/api-client';

interface CreateEventModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (event: EventDto) => void;
}

export const CreateEventModal: React.FC<CreateEventModalProps> = ({ isOpen, onClose, onSuccess }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<EventType>(EventType.CONCERT);
  const [durationMin, setDurationMin] = useState(120);
  const [posterUrl, setPosterUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setLoading(true);

    const res = await apiClient<EventDto>('/api/events', {
      method: 'POST',
      body: JSON.stringify({
        title,
        description,
        type,
        durationMin,
        posterUrl: posterUrl || undefined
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
          <h2 className="modal-title">Create New Event</h2>
          <button className="close-btn" onClick={onClose}>
            ✕
          </button>
        </div>

        {errorMessage && <div className="error-banner">{errorMessage}</div>}

        <form onSubmit={handleSubmit} className="form-group">
          <div className="form-field">
            <label>Event Type</label>
            <div className="tab-group">
              <button
                type="button"
                className={`tab-btn ${type === EventType.CONCERT ? 'active' : ''}`}
                onClick={() => setType(EventType.CONCERT)}
              >
                🎸 Concert / Live Gig
              </button>
              <button
                type="button"
                className={`tab-btn ${type === EventType.MOVIE ? 'active' : ''}`}
                onClick={() => setType(EventType.MOVIE)}
              >
                🍿 Movie / Screening
              </button>
            </div>
          </div>

          <div className="form-field">
            <label>Event Title</label>
            <input
              type="text"
              required
              placeholder="e.g. Cyberpunk Symphony: Live in Tour"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label>Description</label>
            <textarea
              required
              rows={3}
              placeholder="Brief description, performers or genre synopsis..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', gap: '1rem' }}>
            <div className="form-field" style={{ flex: 1 }}>
              <label>Duration (Minutes)</label>
              <input
                type="number"
                min={15}
                max={480}
                required
                value={durationMin}
                onChange={(e) => setDurationMin(parseInt(e.target.value) || 120)}
              />
            </div>
            <div className="form-field" style={{ flex: 2 }}>
              <label>Poster Image URL</label>
              <input
                type="url"
                placeholder="https://..."
                value={posterUrl}
                onChange={(e) => setPosterUrl(e.target.value)}
              />
            </div>
          </div>

          <button type="submit" className="button button-full" disabled={loading}>
            {loading ? 'Creating Event...' : 'Save & Publish Event'}
          </button>
        </form>
      </div>
    </div>
  );
};
