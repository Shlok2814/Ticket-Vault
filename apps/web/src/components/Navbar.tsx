import React, { useState, useRef, useEffect } from 'react';
import { UserRole } from '@ticket-booking/shared';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useUserLocation } from '../hooks/useUserLocation';
import { Logo } from './common/Logo';

interface NavbarProps {
  onOpenAuth: (initialTab: 'login' | 'register') => void;
  onOpenOrganiserApply: () => void;
  onOpenMyBookings: () => void;
  onOpenWishlist: () => void;
  onOpenReferral: () => void;
  activeView: 'dashboard' | 'admin' | 'organiser' | 'auth';
  setActiveView: (view: 'dashboard' | 'admin' | 'organiser' | 'auth') => void;
  selectedCity: string;
  onSelectCity: (city: string) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
}

const CITIES = [
  'ALL',
  'Mumbai',
  'Delhi NCR',
  'Bengaluru',
  'Hyderabad',
  'Pune',
  'Chennai',
  'Kolkata',
  'Ahmedabad'
];

export const Navbar: React.FC<NavbarProps> = ({
  onOpenAuth,
  onOpenOrganiserApply,
  onOpenMyBookings,
  onOpenWishlist,
  onOpenReferral,
  activeView,
  setActiveView,
  selectedCity,
  onSelectCity,
  searchQuery,
  onSearchChange
}) => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { location, detectLocation } = useUserLocation();

  const [locationMenuOpen, setLocationMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);

  const locationRef = useRef<HTMLDivElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (locationRef.current && !locationRef.current.contains(event.target as Node)) {
        setLocationMenuOpen(false);
      }
      if (accountRef.current && !accountRef.current.contains(event.target as Node)) {
        setAccountMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleUseCurrentLocation = () => {
    setLocationMenuOpen(false);
    detectLocation((city) => {
      onSelectCity(city);
    });
  };

  const getInitials = (name: string) => {
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  return (
    <header className="top-navigation-bar">
      <div className="nav-inner-container">
        <div className="nav-left-group">
          <div
            className="brand-logo-group"
            onClick={() => setActiveView('dashboard')}
            role="button"
            tabIndex={0}
          >
            <Logo size="md" />
          </div>

          <div className="location-picker-container" ref={locationRef}>
            <button
              type="button"
              className={`location-pill-btn ${locationMenuOpen ? 'active' : ''}`}
              onClick={() => setLocationMenuOpen(!locationMenuOpen)}
              aria-label="Select location"
            >
              <span className="pill-geo-icon">📍</span>
              <span className="pill-city-name">
                {location.loading ? 'Detecting...' : selectedCity === 'ALL' ? 'All Cities' : selectedCity}
              </span>
              <span className="pill-caret-icon">▾</span>
            </button>

            {locationMenuOpen && (
              <div className="location-dropdown-popover">
                <button
                  type="button"
                  className="location-gps-action-btn"
                  onClick={handleUseCurrentLocation}
                  disabled={location.loading}
                >
                  <span className="gps-action-icon">🎯</span>
                  <div className="gps-action-labels">
                    <span className="gps-action-title">Use Current Location</span>
                    <span className="gps-action-subtitle">Detect nearest city via browser GPS</span>
                  </div>
                </button>

                <div className="dropdown-divider-line" />

                <div className="location-city-options-list">
                  {CITIES.map((c) => (
                    <button
                      key={c}
                      type="button"
                      className={`city-choice-option ${selectedCity === c ? 'selected' : ''}`}
                      onClick={() => {
                        onSelectCity(c);
                        setLocationMenuOpen(false);
                      }}
                    >
                      <span>{c === 'ALL' ? '🌟 All Cities (India)' : c}</span>
                      {selectedCity === c && <span className="selected-checkmark">✓</span>}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className={`nav-search-wrapper ${searchFocused ? 'is-focused' : ''}`}>
          <span className="search-leading-icon">🔍</span>
          <input
            type="text"
            className="search-compact-input"
            placeholder="Search movies, concerts, theatre, sports..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
            aria-label="Search events"
          />
          {searchQuery && (
            <button
              type="button"
              className="search-reset-btn"
              onClick={() => onSearchChange('')}
              aria-label="Clear search query"
            >
              ✕
            </button>
          )}
        </div>

        <div className="nav-right-group">
          <button
            type="button"
            className="nav-icon-action-btn"
            onClick={toggleTheme}
            title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
            aria-label="Toggle visual theme"
          >
            {theme === 'dark' ? '☀️' : '🌙'}
          </button>

          {user ? (
            <div className="account-menu-container" ref={accountRef}>
              <button
                type="button"
                className={`account-avatar-trigger ${accountMenuOpen ? 'active' : ''}`}
                onClick={() => setAccountMenuOpen(!accountMenuOpen)}
                aria-label="User Account Menu"
              >
                <div className="avatar-initials-circle">{getInitials(user.name)}</div>
                <span className="avatar-chevron">▾</span>
              </button>

              {accountMenuOpen && (
                <div className="account-dropdown-menu">
                  <div className="account-user-card">
                    <div className="account-user-name">{user.name}</div>
                    <div className="account-user-email">{user.email}</div>
                    <span className={`account-role-pill role-${user.role.toLowerCase()}`}>
                      {user.role}
                    </span>
                  </div>

                  <div className="dropdown-divider-line" />

                  <div className="account-menu-items-list">
                    {activeView !== 'dashboard' && (
                      <button
                        type="button"
                        className="account-menu-item"
                        onClick={() => {
                          setActiveView('dashboard');
                          setAccountMenuOpen(false);
                        }}
                      >
                        <span className="menu-item-icon">🌟</span>
                        <span>Explore Shows & Events</span>
                      </button>
                    )}

                    {user.role === UserRole.ADMIN && (
                      <button
                        type="button"
                        className="account-menu-item"
                        onClick={() => {
                          setActiveView('admin');
                          setAccountMenuOpen(false);
                        }}
                      >
                        <span className="menu-item-icon">👑</span>
                        <span>Admin Panel</span>
                      </button>
                    )}

                    {(user.role === UserRole.ORGANISER || user.role === UserRole.ADMIN) && (
                      <button
                        type="button"
                        className="account-menu-item"
                        onClick={() => {
                          setActiveView('organiser');
                          setAccountMenuOpen(false);
                        }}
                      >
                        <span className="menu-item-icon">🎭</span>
                        <span>Organiser Studio</span>
                      </button>
                    )}

                    <button
                      type="button"
                      className="account-menu-item"
                      onClick={() => {
                        onOpenMyBookings();
                        setAccountMenuOpen(false);
                      }}
                    >
                      <span className="menu-item-icon">🎟️</span>
                      <span>My Bookings & Passes</span>
                    </button>

                    <button
                      type="button"
                      className="account-menu-item"
                      onClick={() => {
                        onOpenWishlist();
                        setAccountMenuOpen(false);
                      }}
                    >
                      <span className="menu-item-icon">❤️</span>
                      <span>Wishlist</span>
                    </button>

                    <button
                      type="button"
                      className="account-menu-item"
                      onClick={() => {
                        onOpenReferral();
                        setAccountMenuOpen(false);
                      }}
                    >
                      <span className="menu-item-icon">🎁</span>
                      <span>Refer & Earn Rewards</span>
                    </button>

                    {user.role === UserRole.CUSTOMER && (
                      <button
                        type="button"
                        className="account-menu-item"
                        onClick={() => {
                          onOpenOrganiserApply();
                          setAccountMenuOpen(false);
                        }}
                      >
                        <span className="menu-item-icon">🏢</span>
                        <span>Become an Organiser</span>
                      </button>
                    )}

                    <div className="dropdown-divider-line" />

                    <button
                      type="button"
                      className="account-menu-item item-signout"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        logout();
                      }}
                    >
                      <span className="menu-item-icon">🚪</span>
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="nav-auth-actions-row">
              <button
                type="button"
                className="button button-sm button-ghost"
                onClick={() => onOpenAuth('login')}
              >
                Sign In
              </button>
              <button
                type="button"
                className="button button-sm"
                onClick={() => onOpenAuth('register')}
              >
                Sign Up
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
