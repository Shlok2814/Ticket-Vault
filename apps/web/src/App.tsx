import React, { useState, useEffect } from 'react';
import { UserRole, ShowDto } from '@ticket-booking/shared';
import { apiClient } from './services/api-client';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { Navbar } from './components/Navbar';
import { AuthPage } from './components/auth/AuthPage';
import { OrganiserApplyModal } from './components/OrganiserApplyModal';
import { MyBookingsModal } from './components/bookings/MyBookingsModal';
import { WishlistModal } from './components/features/WishlistModal';
import { ReferralModal } from './components/features/ReferralModal';
import { AdminPanel } from './components/AdminPanel';
import { OrganiserDashboard } from './components/organiser/OrganiserDashboard';
import { ShowCatalog } from './components/shows/ShowCatalog';
import { EventDetailPage } from './components/shows/EventDetailPage';
import { CustomerSeatMap } from './components/seatmap/CustomerSeatMap';
import { ProtectedRoute } from './components/ProtectedRoute';
import { getResilientSeedShows } from './services/catalog-fallback';
import { ensureEvergreenShows } from './utils/evergreen-schedule';

const defaultResilientShows = getResilientSeedShows();

const DashboardContent: React.FC = () => {
  const [authInitialTab, setAuthInitialTab] = useState<'login' | 'register'>('login');
  const [organiserModalOpen, setOrganiserModalOpen] = useState<boolean>(false);
  const [myBookingsOpen, setMyBookingsOpen] = useState<boolean>(false);
  const [wishlistModalOpen, setWishlistModalOpen] = useState<boolean>(false);
  const [referralModalOpen, setReferralModalOpen] = useState<boolean>(false);
  const [activeView, setActiveView] = useState<'dashboard' | 'admin' | 'organiser' | 'auth'>('dashboard');
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [selectedShowId, setSelectedShowId] = useState<string | null>(null);
  const [selectedCity, setSelectedCity] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [allShows, setAllShows] = useState<ShowDto[]>(defaultResilientShows);

  const fetchShows = async () => {
    const res = await apiClient<ShowDto[]>('/api/shows');
    if (res.success && res.data && res.data.length > 0) {
      const valid = res.data.filter((s) => !s.isCancelled);
      if (valid.length > 0) {
        setAllShows(ensureEvergreenShows(valid));
      }
    }
  };


  useEffect(() => {
    fetchShows();
  }, []);


  const handleOpenAuth = (tab: 'login' | 'register') => {
    setAuthInitialTab(tab);
    setSelectedEventId(null);
    setSelectedShowId(null);
    setActiveView('auth');
  };

  const handleResetNavigation = () => {
    setSelectedEventId(null);
    setSelectedShowId(null);
    setActiveView('dashboard');
  };

  if (activeView === 'auth') {
    return (
      <AuthPage
        initialTab={authInitialTab}
        onSuccess={() => setActiveView('dashboard')}
        onBackToExplore={handleResetNavigation}
      />
    );
  }

  return (
    <div className="app-layout">
      <Navbar
        onOpenAuth={handleOpenAuth}
        onOpenOrganiserApply={() => {
          handleResetNavigation();
          setOrganiserModalOpen(true);
        }}
        onOpenMyBookings={() => setMyBookingsOpen(true)}
        onOpenWishlist={() => setWishlistModalOpen(true)}
        onOpenReferral={() => setReferralModalOpen(true)}
        activeView={activeView}
        setActiveView={(view) => {
          setSelectedEventId(null);
          setSelectedShowId(null);
          setActiveView(view);
        }}
        selectedCity={selectedCity}
        onSelectCity={(city) => setSelectedCity(city)}
        searchQuery={searchQuery}
        onSearchChange={(q) => setSearchQuery(q)}
      />

      <div className="container">
        <main>
          {activeView === 'admin' ? (
            <ProtectedRoute allowedRoles={[UserRole.ADMIN]}>
              <AdminPanel />
            </ProtectedRoute>
          ) : activeView === 'organiser' ? (
            <ProtectedRoute allowedRoles={[UserRole.ORGANISER, UserRole.ADMIN]}>
              <OrganiserDashboard />
            </ProtectedRoute>
          ) : selectedShowId ? (
            <CustomerSeatMap
              showId={selectedShowId}
              onBack={() => setSelectedShowId(null)}
            />
          ) : selectedEventId ? (
            <EventDetailPage
              eventId={selectedEventId}
              allShows={allShows}
              onSelectShow={(showId) => setSelectedShowId(showId)}
              onBack={() => setSelectedEventId(null)}
            />
          ) : (
            <ShowCatalog
              onSelectEvent={(eventId) => setSelectedEventId(eventId)}
              selectedCity={selectedCity}
              searchQuery={searchQuery}
            />
          )}
        </main>
      </div>

      <OrganiserApplyModal
        isOpen={organiserModalOpen}
        onClose={() => setOrganiserModalOpen(false)}
      />

      <MyBookingsModal
        isOpen={myBookingsOpen}
        onClose={() => setMyBookingsOpen(false)}
      />

      <WishlistModal
        isOpen={wishlistModalOpen}
        onClose={() => setWishlistModalOpen(false)}
        onSelectEvent={(eventId) => {
          setSelectedShowId(null);
          setSelectedEventId(eventId);
        }}
      />

      <ReferralModal
        isOpen={referralModalOpen}
        onClose={() => setReferralModalOpen(false)}
      />
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <ThemeProvider>
      <AuthProvider>
        <DashboardContent />
      </AuthProvider>
    </ThemeProvider>
  );
};
