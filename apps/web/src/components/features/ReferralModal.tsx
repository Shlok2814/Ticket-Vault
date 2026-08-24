import React, { useEffect, useState } from 'react';
import { ReferralInfoDto } from '@ticket-booking/shared';
import { apiClient } from '../../services/api-client';

interface ReferralModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ReferralModal: React.FC<ReferralModalProps> = ({ isOpen, onClose }) => {
  const [info, setInfo] = useState<ReferralInfoDto | null>(null);
  const [inputCode, setInputCode] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [applying, setApplying] = useState<boolean>(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [copied, setCopied] = useState<boolean>(false);

  const fetchReferralInfo = async () => {
    setLoading(true);
    const res = await apiClient<ReferralInfoDto>('/api/referrals/my-info');
    if (res.success) {
      setInfo(res.data);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (isOpen) {
      fetchReferralInfo();
      setMessage(null);
      setCopied(false);
    }
  }, [isOpen]);

  const handleCopy = () => {
    if (!info) return;
    navigator.clipboard.writeText(info.referralCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleApplyReferral = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputCode.trim()) return;

    setApplying(true);
    setMessage(null);

    const res = await apiClient<{ success: boolean; bonus: number; balance: number }>('/api/referrals/apply-code', {
      method: 'POST',
      body: JSON.stringify({ code: inputCode.trim() })
    });

    if (res.success) {
      setMessage({
        text: `🎉 ₹${res.data.bonus.toFixed(2)} Referral Bonus credited to your wallet!`,
        type: 'success'
      });
      setInputCode('');
      fetchReferralInfo();
    } else {
      setMessage({
        text: res.error.message || 'Failed to apply referral code',
        type: 'error'
      });
    }
    setApplying(false);
  };

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content referral-modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 className="modal-title">🎁 Refer Friends & Earn Credits</h2>
            <p className="modal-subtitle">Give ₹100, Get ₹100 on every friend's first booking</p>
          </div>
          <button type="button" className="close-btn" onClick={onClose}>
            ✕
          </button>
        </div>

        {loading ? (
          <div style={{ padding: '2rem', textAlign: 'center' }}>Loading your rewards wallet...</div>
        ) : (
          <div className="referral-modal-content">
            <div className="wallet-balance-card">
              <div className="wallet-card-left">
                <span className="wallet-balance-label">Your Wallet Balance</span>
                <span className="wallet-balance-value">₹{(info?.walletBalance || 0).toFixed(2)}</span>
              </div>
              <div className="wallet-card-right">
                <span className="wallet-stat-tag">👥 {info?.totalReferred || 0} Friends Invited</span>
              </div>
            </div>

            <div className="referral-code-share-section">
              <label className="referral-share-label">Your Unique Referral Code</label>
              <div className="referral-copy-box">
                <span className="referral-code-text">{info?.referralCode}</span>
                <button
                  type="button"
                  className="button button-sm button-danger"
                  onClick={handleCopy}
                >
                  {copied ? '✓ Copied!' : '📋 Copy Code'}
                </button>
              </div>
              <p className="referral-sub-hint">
                Share this code with your friends. When they use it, both of you instantly receive ₹100 credit.
              </p>
            </div>

            <div className="referral-redeem-section">
              <h4 className="redeem-title">Have a friend's referral code?</h4>
              {message && (
                <div className={message.type === 'success' ? 'success-banner' : 'error-banner'}>
                  {message.text}
                </div>
              )}
              <form onSubmit={handleApplyReferral} className="referral-redeem-form">
                <input
                  type="text"
                  placeholder="Enter 6-digit Referral Code (e.g. JANE100)"
                  value={inputCode}
                  onChange={(e) => setInputCode(e.target.value.toUpperCase())}
                  className="form-input"
                  style={{ textTransform: 'uppercase', letterSpacing: '0.05em' }}
                />
                <button
                  type="submit"
                  className="button button-secondary"
                  disabled={applying || !inputCode.trim()}
                >
                  {applying ? 'Applying...' : 'Claim ₹100 Bonus'}
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
