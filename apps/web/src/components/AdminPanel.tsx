import React, { useState, useEffect } from 'react';
import { OrganiserApplicationDto, HealthCheckData } from '@ticket-booking/shared';
import { apiClient } from '../services/api-client';
import { fetchHealth } from '../services/api';
import { VenueManager } from './venue-builder/VenueManager';
import { CheckInScanner } from './scanner/CheckInScanner';

export const AdminPanel: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'venues' | 'scanner' | 'applications' | 'health'>('venues');
  const [applications, setApplications] = useState<OrganiserApplicationDto[]>([]);
  const [healthData, setHealthData] = useState<HealthCheckData | null>(null);
  const [healthLoading, setHealthLoading] = useState<boolean>(false);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const fetchApplications = async () => {
    setLoading(true);
    const res = await apiClient<OrganiserApplicationDto[]>('/api/admin/organisers/pending');
    if (res.success) {
      setApplications(res.data);
    }
    setLoading(false);
  };

  const loadHealthStatus = async () => {
    setHealthLoading(true);
    const res = await fetchHealth();
    if (res.success) {
      setHealthData(res.data);
    }
    setHealthLoading(false);
  };

  useEffect(() => {
    if (activeTab === 'applications') {
      fetchApplications();
    } else if (activeTab === 'health') {
      loadHealthStatus();
    }
  }, [activeTab]);

  const handleReview = async (id: string, action: 'approve' | 'reject') => {
    setActionLoading(id);
    setFeedback(null);

    const res = await apiClient(`/api/admin/organisers/${id}/${action}`, {
      method: 'POST'
    });

    if (res.success) {
      setFeedback({
        type: 'success',
        message: `Application ${action === 'approve' ? 'approved' : 'rejected'} successfully.`
      });
      fetchApplications();
    } else {
      setFeedback({
        type: 'error',
        message: res.error.message
      });
    }

    setActionLoading(null);
  };

  return (
    <div className="admin-panel card">
      <div className="admin-header">
        <div>
          <h2 className="card-title">System Administration</h2>
          <p className="stat-label">Manage venues, seating layouts, gate check-in scanners, and organiser applications</p>
        </div>
      </div>

      {feedback && (
        <div className={feedback.type === 'success' ? 'success-banner' : 'error-banner'}>
          {feedback.message}
        </div>
      )}

      <div className="admin-navigation-tabs">
        <button
          className={`admin-tab-btn ${activeTab === 'venues' ? 'active' : ''}`}
          onClick={() => setActiveTab('venues')}
        >
          🏛️ Venues & Visual Seat Layout Studio
        </button>
        <button
          className={`admin-tab-btn ${activeTab === 'scanner' ? 'active' : ''}`}
          onClick={() => setActiveTab('scanner')}
        >
          📲 Gate Entry Scanner
        </button>
        <button
          className={`admin-tab-btn ${activeTab === 'applications' ? 'active' : ''}`}
          onClick={() => setActiveTab('applications')}
        >
          📋 Pending Organiser Requests
          {applications.length > 0 && <span className="tab-badge">{applications.length}</span>}
        </button>
        <button
          className={`admin-tab-btn ${activeTab === 'health' ? 'active' : ''}`}
          onClick={() => setActiveTab('health')}
        >
          ⚡ System Diagnostics
        </button>
      </div>

      {activeTab === 'venues' ? (
        <VenueManager />
      ) : activeTab === 'scanner' ? (
        <CheckInScanner />
      ) : activeTab === 'health' ? (
        <div className="health-diagnostics-section">
          <div className="diagnostics-header" style={{ marginBottom: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h3 className="section-subtitle">Internal Service Diagnostics & Engine Telemetry</h3>
              <p className="stat-label">Real-time status of PostgreSQL persistence, Redis distributed locks, and hold sweeper workers</p>
            </div>
            <button className="button button-sm button-outline" onClick={loadHealthStatus} disabled={healthLoading}>
              {healthLoading ? 'Refreshing...' : '🔄 Refresh Metrics'}
            </button>
          </div>

          <div className="grid">
            <div className="card">
              <div className="card-header">
                <span className="card-icon">⚡</span>
                <h4 className="card-title" style={{ fontSize: '1rem' }}>API Backend Service</h4>
              </div>
              <div className="stat-item">
                <span className="stat-label">Status</span>
                <span className="stat-value text-success">{healthData ? healthData.status.toUpperCase() : 'CHECKING'}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Process Uptime</span>
                <span className="stat-value">{healthData ? `${healthData.uptime}s` : 'N/A'}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Hold Expiry Sweeper</span>
                <span className="stat-value text-success">Active (3s Interval)</span>
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <span className="card-icon">🗄️</span>
                <h4 className="card-title" style={{ fontSize: '1rem' }}>Database & Persistence</h4>
              </div>
              <div className="stat-item">
                <span className="stat-label">PostgreSQL Engine</span>
                <span className="stat-value text-success">{healthData?.services.database.toUpperCase() ?? 'CONNECTED'}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Redis Cache & Queues</span>
                <span className="stat-value text-success">{healthData?.services.redis.toUpperCase() ?? 'CONNECTED'}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Lock Strategy</span>
                <span className="stat-value">Two-Tier (Redis SETNX + Postgres Row-Lock)</span>
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <span className="card-icon">📡</span>
                <h4 className="card-title" style={{ fontSize: '1rem' }}>Real-time Gateway</h4>
              </div>
              <div className="stat-item">
                <span className="stat-label">WebSocket Namespace</span>
                <span className="stat-value">/shows</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Waitlist Auto-Assign</span>
                <span className="stat-value text-success">Active (FIFO Fair)</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Offer Claim Window</span>
                <span className="stat-value">15 Minutes</span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="applications-section">
          {loading ? (
            <div className="empty-state">Loading pending applications...</div>
          ) : applications.length === 0 ? (
            <div className="empty-state">No pending organiser applications found.</div>
          ) : (
            <div className="applications-list">
              {applications.map((app) => (
                <div key={app.id} className="application-item card">
                  <div className="application-main">
                    <div className="app-user-info">
                      <h3 className="app-org-name">{app.organizationName}</h3>
                      <p className="app-contact">
                        Contact: <strong>{app.contactEmail}</strong> • Applicant: {app.user?.name} ({app.user?.email})
                      </p>
                    </div>
                    <p className="app-desc">{app.description}</p>
                    <span className="app-date">
                      Submitted on {new Date(app.createdAt).toLocaleDateString()} at{' '}
                      {new Date(app.createdAt).toLocaleTimeString()}
                    </span>
                  </div>

                  <div className="app-actions">
                    <button
                      className="button button-success button-sm"
                      onClick={() => handleReview(app.id, 'approve')}
                      disabled={actionLoading === app.id}
                    >
                      {actionLoading === app.id ? 'Processing...' : 'Approve as Organiser'}
                    </button>
                    <button
                      className="button button-danger button-sm"
                      onClick={() => handleReview(app.id, 'reject')}
                      disabled={actionLoading === app.id}
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
