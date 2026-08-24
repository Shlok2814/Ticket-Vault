import React, { useState } from 'react';
import { ReviewDto } from '@ticket-booking/shared';
import { apiClient } from '../../services/api-client';

interface ReviewModalProps {
  eventId: string;
  eventTitle: string;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (newReview: ReviewDto) => void;
}

export const ReviewModal: React.FC<ReviewModalProps> = ({
  eventId,
  eventTitle,
  isOpen,
  onClose,
  onSuccess
}) => {
  const [rating, setRating] = useState<number>(5);
  const [comment, setComment] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) {
      setErrorMessage('Please write a short review or feedback.');
      return;
    }

    setLoading(true);
    setErrorMessage(null);

    const res = await apiClient<ReviewDto>(`/api/events/${eventId}/reviews`, {
      method: 'POST',
      body: JSON.stringify({
        eventId,
        rating,
        comment: comment.trim()
      })
    });

    if (res.success) {
      onSuccess(res.data);
      onClose();
    } else {
      setErrorMessage(res.error.message || 'Failed to submit review. Ensure you are signed in.');
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content review-modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 className="modal-title">⭐ Rate & Review Experience</h2>
            <p className="modal-subtitle">{eventTitle}</p>
          </div>
          <button type="button" className="close-btn" onClick={onClose}>
            ✕
          </button>
        </div>

        {errorMessage && <div className="error-banner">{errorMessage}</div>}

        <form onSubmit={handleSubmit} className="review-form">
          <div className="star-rating-selector">
            <label className="rating-field-label">Your Rating</label>
            <div className="star-buttons-row">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  className={`star-choice-btn ${rating >= star ? 'active' : ''}`}
                  onClick={() => setRating(star)}
                >
                  ⭐
                </button>
              ))}
              <span className="star-count-label">{rating} of 5 Stars</span>
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="review-comment">Your Review / Experience</label>
            <textarea
              id="review-comment"
              rows={4}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="What did you love about the performance, venue acoustics, or crowd energy?"
              required
            />
          </div>

          <div className="review-modal-actions">
            <button
              type="button"
              className="button button-outline"
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="button button-danger"
              disabled={loading || !comment.trim()}
            >
              {loading ? 'Submitting Review...' : 'Publish Verified Review ⭐'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
