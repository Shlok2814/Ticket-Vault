import React, { useEffect, useState } from 'react';
import { WishlistItemDto } from '@ticket-booking/shared';
import { apiClient } from '../../services/api-client';
import { getSafePosterUrl } from '../../utils/poster-images';

interface WishlistModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectEvent: (eventId: string) => void;
}

export const WishlistModal: React.FC<WishlistModalProps> = ({
  isOpen,
  onClose,
  onSelectEvent
}) => {
  const [items, setItems] = useState<WishlistItemDto[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const fetchWishlist = async () => {
    setLoading(true);
    const res = await apiClient<WishlistItemDto[]>('/api/wishlist/my-items');
    if (res.success) {
      setItems(res.data);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (isOpen) {
      fetchWishlist();
    }
  }, [isOpen]);

  const handleRemove = async (eventId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const res = await apiClient<{ wishlisted: boolean }>(`/api/wishlist/${eventId}/toggle`, {
      method: 'POST'
    });
    if (res.success) {
      setItems((prev) => prev.filter((i) => i.eventId !== eventId));
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content wishlist-modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 className="modal-title">❤️ My Saved Experiences</h2>
            <p className="modal-subtitle">Track your wishlisted concerts, movies, and events</p>
          </div>
          <button type="button" className="close-btn" onClick={onClose}>
            ✕
          </button>
        </div>

        {loading ? (
          <div style={{ padding: '2rem', textAlign: 'center' }}>Loading your wishlist...</div>
        ) : items.length === 0 ? (
          <div className="empty-wishlist-state">
            <span className="empty-icon">🤍</span>
            <h3>Your wishlist is empty</h3>
            <p>Tap the heart icon on any show card to save it for later and receive sell-out alerts.</p>
          </div>
        ) : (
          <div className="wishlist-items-scroll">
            {items.map((item) => (
              <div
                key={item.id}
                className="wishlist-item-card"
                onClick={() => {
                  onClose();
                  onSelectEvent(item.eventId);
                }}
              >
                <img
                  src={getSafePosterUrl(item.event.posterUrl, item.event.type, item.event.title)}
                  alt={item.event.title}
                  className="wishlist-item-poster"
                />

                <div className="wishlist-item-info">
                  <div className="wishlist-item-top">
                    <span className={`hero-type-pill cat-${item.event.type.toLowerCase()}`}>
                      {item.event.type}
                    </span>
                    {item.isAlmostSoldOut && (
                      <span className="poster-badge badge-filling">⚡ Selling Fast!</span>
                    )}
                  </div>
                  <h4 className="wishlist-item-title">{item.event.title}</h4>
                  <p className="wishlist-item-desc">{item.event.description.slice(0, 75)}...</p>
                  <div className="wishlist-item-actions">
                    {item.minPrice !== undefined && (
                      <span className="wishlist-price-tag">From ₹{item.minPrice.toFixed(2)}</span>
                    )}
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button
                        type="button"
                        className="button button-sm button-ghost text-danger"
                        onClick={(e) => handleRemove(item.eventId, e)}
                      >
                        🗑️ Remove
                      </button>
                      <button
                        type="button"
                        className="button button-sm button-danger"
                        onClick={() => {
                          onClose();
                          onSelectEvent(item.eventId);
                        }}
                      >
                        Book Now →
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
