import React, { useState, useEffect } from 'react';
import { VenueDto, SeatLayoutDto } from '@ticket-booking/shared';
import { apiClient } from '../../services/api-client';
import { VenueBuilderModal } from './VenueBuilderModal';
import { DuplicateLayoutModal } from './DuplicateLayoutModal';

export const VenueManager: React.FC = () => {
  const [venues, setVenues] = useState<VenueDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [builderOpen, setBuilderOpen] = useState(false);
  const [selectedVenue, setSelectedVenue] = useState<VenueDto | null>(null);
  const [selectedLayout, setSelectedLayout] = useState<SeatLayoutDto | null>(null);
  const [duplicateModalOpen, setDuplicateModalOpen] = useState(false);
  const [layoutToDuplicate, setLayoutToDuplicate] = useState<SeatLayoutDto | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const fetchVenues = async () => {
    setLoading(true);
    const res = await apiClient<VenueDto[]>('/api/venues');
    if (res.success) {
      setVenues(res.data);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchVenues();
  }, []);

  const handleOpenNewBuilder = () => {
    setSelectedVenue(null);
    setSelectedLayout(null);
    setBuilderOpen(true);
  };

  const handleEditLayout = async (venue: VenueDto, layout: SeatLayoutDto) => {
    const res = await apiClient<SeatLayoutDto>(`/api/layouts/${layout.id}`);
    if (res.success) {
      setSelectedVenue(venue);
      setSelectedLayout(res.data);
      setBuilderOpen(true);
    } else {
      setFeedback({ type: 'error', message: res.error.message });
    }
  };

  const handleOpenDuplicate = (layout: SeatLayoutDto) => {
    setLayoutToDuplicate(layout);
    setDuplicateModalOpen(true);
  };

  const handleDeleteLayout = async (layoutId: string) => {
    const res = await apiClient(`/api/layouts/${layoutId}`, {
      method: 'DELETE'
    });

    if (res.success) {
      setFeedback({ type: 'success', message: 'Layout deleted successfully' });
      fetchVenues();
    } else {
      setFeedback({ type: 'error', message: res.error.message });
    }
  };

  return (
    <div className="venue-manager">
      <div className="venue-manager-header">
        <div>
          <h2 className="card-title">Venues & Reusable Seat Layouts</h2>
          <p className="stat-label">
            Visually configure seating architectures, curved halls, and clone layouts across multiple venues and shows
          </p>
        </div>
        <button className="button" onClick={handleOpenNewBuilder}>
          🎨 Launch Visual Layout Studio
        </button>
      </div>

      {feedback && (
        <div className={feedback.type === 'success' ? 'success-banner' : 'error-banner'}>
          {feedback.message}
        </div>
      )}

      {loading ? (
        <div className="empty-state">Loading venues and layouts...</div>
      ) : venues.length === 0 ? (
        <div className="empty-state">
          No venues configured yet. Click "Launch Visual Layout Studio" to create your first venue.
        </div>
      ) : (
        <div className="venues-grid">
          {venues.map((venue) => (
            <div key={venue.id} className="venue-card card">
              <div className="venue-card-header">
                <div>
                  <h3 className="venue-name">{venue.name}</h3>
                  <p className="venue-location">
                    📍 {venue.address}, {venue.city}
                  </p>
                </div>
                <div className="venue-badge">
                  {venue.seatLayouts?.length || 0} Layout{venue.seatLayouts?.length === 1 ? '' : 's'}
                </div>
              </div>

              <div className="layouts-section">
                <h4 className="layouts-title">Configured Seating Layouts</h4>
                {venue.seatLayouts && venue.seatLayouts.length > 0 ? (
                  <div className="layouts-list">
                    {venue.seatLayouts.map((layout) => (
                      <div key={layout.id} className="layout-row">
                        <div className="layout-info">
                          <span className="layout-name">{layout.name}</span>
                          <span className="capacity-badge">{layout.totalCapacity} Seats</span>
                        </div>
                        <div className="layout-actions">
                          <button
                            className="button button-outline button-sm"
                            onClick={() => handleEditLayout(venue, layout)}
                            title="Open in visual editor"
                          >
                            ✏️ Customize
                          </button>
                          <button
                            className="button button-outline button-sm"
                            onClick={() => handleOpenDuplicate(layout)}
                            title="Duplicate / Clone layout"
                          >
                            📋 Clone
                          </button>
                          <button
                            className="button button-ghost button-sm"
                            onClick={() => handleDeleteLayout(layout.id)}
                            title="Delete layout"
                          >
                            🗑️
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="empty-layouts">No layouts attached to this venue yet.</div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <VenueBuilderModal
        isOpen={builderOpen}
        venues={venues}
        initialVenue={selectedVenue}
        initialLayout={selectedLayout}
        onClose={() => setBuilderOpen(false)}
        onSaveSuccess={() => {
          setFeedback({ type: 'success', message: 'Venue layout saved successfully!' });
          fetchVenues();
        }}
      />

      <DuplicateLayoutModal
        isOpen={duplicateModalOpen}
        sourceLayout={layoutToDuplicate}
        venues={venues}
        onClose={() => setDuplicateModalOpen(false)}
        onSuccess={() => {
          setFeedback({ type: 'success', message: 'Layout duplicated successfully!' });
          fetchVenues();
        }}
      />
    </div>
  );
};
