import React, { useState, useEffect } from 'react';
import { OrganiserApplicationDto } from '@ticket-booking/shared';
import { apiClient } from '../services/api-client';

interface OrganiserApplyModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const OrganiserApplyModal: React.FC<OrganiserApplyModalProps> = ({ isOpen, onClose }) => {
  const [organizationName, setOrganizationName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [description, setDescription] = useState('');
  const [existingStatus, setExistingStatus] = useState<OrganiserApplicationDto | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      fetchStatus();
    }
  }, [isOpen]);

  const fetchStatus = async () => {
    const res = await apiClient<OrganiserApplicationDto | null>('/api/organisers/status');
    if (res.success && res.data) {
      setExistingStatus(res.data);
    } else {
      setExistingStatus(null);
    }
  };

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    setLoading(true);

    const res = await apiClient<OrganiserApplicationDto>('/api/organisers/apply', {
      method: 'POST',
      body: JSON.stringify({
        organizationName,
        contactEmail,
        description
      })
    });

    if (res.success) {
      setSuccessMessage('Application submitted successfully. An administrator will review your request.');
      setExistingStatus(res.data);
    } else {
      setErrorMessage(res.error.message);
    }

    setLoading(false);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">Organiser Application</h2>
          <button className="close-btn" onClick={onClose}>
            ✕
          </button>
        </div>

        {existingStatus ? (
          <div className="status-notice">
            <div className="status-notice-header">
              <span>Application Status</span>
              <span className={`role-badge role-${existingStatus.status.toLowerCase()}`}>
                {existingStatus.status}
              </span>
            </div>
            <p className="status-desc">
              Organisation: <strong>{existingStatus.organizationName}</strong>
            </p>
            <p className="status-desc">
              Contact: <strong>{existingStatus.contactEmail}</strong>
            </p>
            {existingStatus.status === 'PENDING' && (
              <p className="status-subtext">
                Your application is currently pending admin review. You will receive organiser permissions once approved.
              </p>
            )}
            {existingStatus.status === 'APPROVED' && (
              <p className="status-subtext success-text">
                Congratulations! Your organiser account is active.
              </p>
            )}
          </div>
        ) : (
          <>
            {errorMessage && <div className="error-banner">{errorMessage}</div>}
            {successMessage && <div className="success-banner">{successMessage}</div>}

            <form onSubmit={handleSubmit} className="form-group">
              <div className="form-field">
                <label>Organization / Agency Name</label>
                <input
                  type="text"
                  required
                  placeholder="Apex Events Live LLC"
                  value={organizationName}
                  onChange={(e) => setOrganizationName(e.target.value)}
                />
              </div>

              <div className="form-field">
                <label>Official Contact Email</label>
                <input
                  type="email"
                  required
                  placeholder="contact@agency.com"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                />
              </div>

              <div className="form-field">
                <label>Event Portfolio / Description</label>
                <textarea
                  required
                  rows={3}
                  placeholder="Describe your upcoming events, production experience, and estimated audience size."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <button type="submit" className="button button-full" disabled={loading}>
                {loading ? 'Submitting Application...' : 'Submit for Admin Approval'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
};
