import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams, useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { Card, Timeline, Badge, Button } from '@/components/ui';
import {
  RotateCcw,
  Clock,
  AlertTriangle,
  ShieldCheck,
  Heart,
  Flag,
  Navigation,
  CheckCircle,
  Eye,
  Info,
  Camera,
} from 'lucide-react';
import {
  getRoadRoute,
  snapToPolyline,
  calculateRemainingDistanceAndETA,
  calculateBearing,
  formatLastUpdated,
  RouteResult,
} from '@/utils/routing';
import { getCurrentUser } from '@/utils/auth';
import { io as socketIO, Socket } from 'socket.io-client';

// Flat SVG icons for Donor and NGO (no emoji, no broken Vite image paths)
const donorSvg = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="32" height="32">
  <circle cx="16" cy="16" r="14" fill="#1b4332" stroke="#faf8f5" stroke-width="2"/>
  <rect x="9" y="10" width="14" height="12" rx="2" fill="#faf8f5"/>
  <path d="M 12 10 L 12 8 L 20 8 L 20 10" fill="none" stroke="#faf8f5" stroke-width="2"/>
</svg>
`;

const ngoSvg = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="32" height="32">
  <circle cx="16" cy="16" r="14" fill="#b7791f" stroke="#faf8f5" stroke-width="2"/>
  <path d="M 8 22 L 16 10 L 24 22 Z" fill="#faf8f5"/>
</svg>
`;

const donorIcon = L.divIcon({
  html: donorSvg,
  className: 'custom-donor-marker',
  iconSize: [32, 32],
  iconAnchor: [16, 16],
});

const ngoIcon = L.divIcon({
  html: ngoSvg,
  className: 'custom-ngo-marker',
  iconSize: [32, 32],
  iconAnchor: [16, 16],
});

const createVehicleIcon = (bearing: number, isStale: boolean) => {
  const filterStyle = isStale ? 'filter: grayscale(1); opacity: 0.6;' : '';
  const transformStyle = `transform: rotate(${Math.round(bearing)}deg); transform-origin: center;`;
  const html = `
    <div style="${filterStyle} ${transformStyle} transition: transform 0.3s ease-out; display: flex; align-items: center; justify-content: center;">
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36" width="36" height="36">
        <rect width="36" height="36" rx="6" fill="#1b4332" stroke="#faf8f5" stroke-width="2"/>
        <rect x="6" y="12" width="24" height="12" rx="2" fill="#f6b96d"/>
        <circle cx="11" cy="25" r="3" fill="#2d2d2d"/>
        <circle cx="25" cy="25" r="3" fill="#2d2d2d"/>
      </svg>
    </div>
  `;
  return L.divIcon({
    html,
    className: 'custom-vehicle-marker',
    iconSize: [36, 36],
    iconAnchor: [18, 18],
  });
};

// Map subcomponents for auto-follow and bounds fitting
function MapEvents({ onUserInteraction }: { onUserInteraction: () => void }) {
  useMapEvents({
    dragstart: () => onUserInteraction(),
    zoomstart: () => onUserInteraction(),
  });
  return null;
}

function MapFitter({
  bounds,
  shouldFit,
  onFitDone,
}: {
  bounds: L.LatLngBoundsExpression | null;
  shouldFit: boolean;
  onFitDone: () => void;
}) {
  const map = useMap();
  useEffect(() => {
    if (shouldFit && bounds) {
      try {
        map.fitBounds(bounds, { padding: [40, 40], maxZoom: 16 });
        map.invalidateSize();
      } catch {
        // bounds fit failure safeguard
      }
      onFitDone();
    }
  }, [bounds, shouldFit, map, onFitDone]);
  return null;
}

export const TrackingPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const currentUser = getCurrentUser();

  // Baseline Locations (Madurai coordinates per spec)
  const donorCoords: [number, number] = [9.9195, 78.1193]; // West Tower Street
  const ngoCoords: [number, number] = [9.9320, 78.1450]; // Anna Nagar Center
  const driverInitialCoords: [number, number] = [9.9120, 78.1100]; // Driver base position

  // Active Donation Record State
  const [donation, setDonation] = useState<any>(null);
  const [status, setStatus] = useState<string>('EN_ROUTE_TO_DISTRIBUTION');
  const [events, setEvents] = useState<any[]>([]);

  // Telemetry & Marker State
  const [rawVehiclePos, setRawVehiclePos] = useState<[number, number]>(donorCoords);
  const [snappedVehiclePos, setSnappedVehiclePos] = useState<[number, number]>(donorCoords);
  const [bearing, setBearing] = useState<number>(0);
  const [lastUpdatedSec, setLastUpdatedSec] = useState<number>(0);
  const [isStale, setIsStale] = useState<boolean>(false);
  const [gpsAccuracy, setGpsAccuracy] = useState<number>(18); // raw GPS accuracy in meters

  // Route State
  const [activeRoute, setActiveRoute] = useState<RouteResult | null>(null);
  const [completedRoute, setCompletedRoute] = useState<[number, number][]>([]);
  const [upcomingRoute, setUpcomingRoute] = useState<[number, number][]>([]);
  const [remainingKm, setRemainingKm] = useState<number>(1.6);
  const [etaMinutes, setEtaMinutes] = useState<number>(5);

  // Map Controls State
  const [isAutoFollow, setIsAutoFollow] = useState<boolean>(true);
  const [shouldFitBounds, setShouldFitBounds] = useState<boolean>(true);
  const [mapBounds, setMapBounds] = useState<L.LatLngBoundsExpression | null>(null);
  const mapRef = useRef<L.Map | null>(null);

  // Action & Feedback State
  const [thankYouSent, setThankYouSent] = useState<boolean>(false);
  const [problemReported, setProblemReported] = useState<boolean>(false);

  // Demo simulator enabled flag (strictly VITE_DEMO_SIMULATOR=true and not in production)
  const isDemoSimulator =
    !import.meta.env.PROD && import.meta.env.VITE_DEMO_SIMULATOR === 'true';

  // 1. Initial Load & Local Storage / API Sync
  useEffect(() => {
    const loadDonationData = () => {
      const localListings = JSON.parse(
        localStorage.getItem('foodbridge_demo_listings') || '[]'
      );
      const found = localListings.find((l: any) => l._id === id) || {
        _id: id || 'FB-MAD-2026-0891',
        foodName: 'Vegetable Pulao & Dal',
        status: 'EN_ROUTE_TO_DISTRIBUTION',
        pickupAddress: '15 West Tower Street, Madurai',
        pickupLocation: { coordinates: [78.1193, 9.9195] },
        distributionAddress: 'Community Center, Anna Nagar, Madurai',
        distributionLocation: { coordinates: [78.1450, 9.9320] },
        weightKg: 35,
        servings: 70,
        createdAt: new Date(Date.now() - 75 * 60 * 1000).toISOString(),
        events: [
          {
            status: 'LISTED',
            timestamp: new Date(Date.now() - 65 * 60 * 1000).toISOString(),
            actor: 'Donor',
            note: 'Food declared safe. Advisory assessment: FRESH.',
          },
          {
            status: 'CLAIMED',
            timestamp: new Date(Date.now() - 40 * 60 * 1000).toISOString(),
            actor: 'Madurai Food Aid Foundation',
            note: 'Claimed by organization fleet.',
          },
          {
            status: 'DISPATCHED',
            timestamp: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
            actor: 'Driver: Raju Selvam (Auto TN-59-CD-5678)',
            note: 'Assigned nearest driver.',
          },
          {
            status: 'EN_ROUTE_TO_DONOR',
            timestamp: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
            actor: 'Driver',
            note: 'Driver en route to pickup location.',
          },
          {
            status: 'PICKED_UP',
            timestamp: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
            actor: 'Driver & Donor',
            note: 'Checklist confirmed. Pickup OTP verified.',
          },
          {
            status: 'EN_ROUTE_TO_DISTRIBUTION',
            timestamp: new Date(Date.now() - 2 * 60 * 1000).toISOString(),
            actor: 'Driver',
            note: 'In transit to Anna Nagar distribution center.',
          },
        ],
      };

      setDonation(found);
      setStatus(found.status || 'EN_ROUTE_TO_DISTRIBUTION');
      setEvents(found.events || []);

      const pLat = found.pickupLocation?.coordinates
        ? found.pickupLocation.coordinates[1]
        : donorCoords[0];
      const pLng = found.pickupLocation?.coordinates
        ? found.pickupLocation.coordinates[0]
        : donorCoords[1];

      if (found.status === 'EN_ROUTE_TO_DONOR' || found.status === 'DISPATCHED') {
        setRawVehiclePos(driverInitialCoords);
        setSnappedVehiclePos(driverInitialCoords);
      } else {
        setRawVehiclePos([pLat, pLng]);
        setSnappedVehiclePos([pLat, pLng]);
      }
    };

    loadDonationData();
  }, [id]);

  // 2. Fetch OSRM Road Route based on stage
  const fetchStageRoute = useCallback(async () => {
    const curStatus = status;

    let start: [number, number] = rawVehiclePos;
    let end: [number, number] = donorCoords;

    if (curStatus === 'DISPATCHED') {
      start = driverInitialCoords;
      end = donorCoords;
    } else if (curStatus === 'EN_ROUTE_TO_DONOR') {
      start = rawVehiclePos;
      end = donorCoords;
    } else if (curStatus === 'PICKED_UP' || curStatus === 'EN_ROUTE_TO_DISTRIBUTION') {
      start = rawVehiclePos;
      end = ngoCoords;
    } else if (curStatus === 'ARRIVED' || curStatus === 'DELIVERED_PENDING_PROOF' || curStatus === 'COMPLETED') {
      // Arrived: no active road route needed
      setActiveRoute(null);
      setRemainingKm(0);
      setEtaMinutes(0);
      return;
    }

    const route = await getRoadRoute(start[0], start[1], end[0], end[1], curStatus);
    setActiveRoute(route);
    setRemainingKm(route.distanceKm);
    setEtaMinutes(route.durationMinutes);

    // Compute completed and upcoming legs for display
    if (curStatus === 'EN_ROUTE_TO_DONOR' || curStatus === 'DISPATCHED') {
      // Upcoming leg: donor -> ngo
      const upcoming = await getRoadRoute(donorCoords[0], donorCoords[1], ngoCoords[0], ngoCoords[1], 'upcoming');
      setUpcomingRoute(upcoming.coordinates);
      setCompletedRoute([]);
    } else if (curStatus === 'PICKED_UP' || curStatus === 'EN_ROUTE_TO_DISTRIBUTION') {
      // Completed leg: driver initial / donor leg
      const completed = await getRoadRoute(driverInitialCoords[0], driverInitialCoords[1], donorCoords[0], donorCoords[1], 'completed');
      setCompletedRoute(completed.coordinates);
      setUpcomingRoute([]);
    }

    // Set map bounds to fit vehicle, route and destination
    const allPoints: [number, number][] = [
      start,
      end,
      ...(route.coordinates || []),
    ];
    const b = L.latLngBounds(allPoints.map((p) => [p[0], p[1]]));
    setMapBounds(b);
    setShouldFitBounds(true);
  }, [status, rawVehiclePos]);

  useEffect(() => {
    fetchStageRoute();
  }, [status]);

  // 3. Telemetry Updates, Point Snapping, and ETA Calculation
  const handleLocationUpdate = useCallback(
    (newRawPos: [number, number], accuracy: number = 18) => {
      setLastUpdatedSec(0);
      setIsStale(false);
      setRawVehiclePos(newRawPos);
      setGpsAccuracy(accuracy);

      if (!activeRoute || !activeRoute.coordinates || activeRoute.coordinates.length < 2) {
        setSnappedVehiclePos(newRawPos);
        return;
      }

      // Snap vehicle to closest point on road polyline
      const { snapped, segmentIndex, distanceMeters } = snapToPolyline(
        newRawPos,
        activeRoute.coordinates
      );

      // Rotate icon towards next point
      const nextPoint = activeRoute.coordinates[segmentIndex + 1] || snapped;
      const b = calculateBearing(snapped, nextPoint);
      setBearing(b);

      setSnappedVehiclePos(snapped);

      // Re-fetch road route if vehicle diverted > 200m off road
      if (distanceMeters > 200) {
        fetchStageRoute();
      } else {
        // Calculate remaining distance and ETA along remaining route geometry
        const { remainingDistanceKm, remainingDurationMinutes } =
          calculateRemainingDistanceAndETA(
            snapped,
            segmentIndex,
            activeRoute.coordinates,
            activeRoute.durationMinutes,
            activeRoute.distanceKm
          );
        setRemainingKm(remainingDistanceKm);
        setEtaMinutes(remainingDurationMinutes);
      }
    },
    [activeRoute, fetchStageRoute]
  );

  // 4. Stale location detection (after 30 seconds without update)
  useEffect(() => {
    const timer = setInterval(() => {
      setLastUpdatedSec((prev) => {
        const next = prev + 1;
        if (next >= 30) {
          setIsStale(true);
        }
        return next;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // 5. Socket.IO Live Updates for Donor, NGO, Driver, and Admin
  useEffect(() => {
    const socketUrl = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';
    let socket: Socket | null = null;

    try {
      socket = socketIO(socketUrl, {
        withCredentials: true,
        transports: ['websocket', 'polling'],
      });

      socket.on('connect', () => {
        if (donation?._id) {
          socket?.emit('join_donation', {
            donationId: donation._id,
            userId: currentUser?._id || currentUser?.id || 'demo-user',
            role: currentUser?.role || 'donor',
          });
        }
      });

      socket.on('location_update', (data: { lat: number; lng: number }) => {
        handleLocationUpdate([data.lat, data.lng]);
      });

      socket.on('status_change', (data: { status: string; events?: any[] }) => {
        if (data.status) {
          setStatus(data.status);
          if (data.events) setEvents(data.events);
        }
      });
    } catch {
      // offline / demo fallback
    }

    return () => {
      socket?.disconnect();
    };
  }, [donation?._id, handleLocationUpdate, currentUser]);

  // 6. Demo Simulator (VITE_DEMO_SIMULATOR=true only, off by default, never in prod)
  useEffect(() => {
    if (!isDemoSimulator || !activeRoute || activeRoute.coordinates.length < 2) return;

    let stepIdx = 0;
    const simInterval = setInterval(() => {
      if (!activeRoute.coordinates || stepIdx >= activeRoute.coordinates.length) {
        clearInterval(simInterval);
        return;
      }

      const nextCoord = activeRoute.coordinates[stepIdx];
      handleLocationUpdate(nextCoord, 12);
      stepIdx += 1;
    }, 2500);

    return () => clearInterval(simInterval);
  }, [isDemoSimulator, activeRoute, handleLocationUpdate]);

  // Reset view handler
  const resetMapView = () => {
    setShouldFitBounds(true);
    setIsAutoFollow(true);
  };

  // Determine stage label and remaining destination
  const getStageHeader = () => {
    switch (status) {
      case 'DISPATCHED':
        return { label: t('tracking.stagePlanned'), dest: t('map.donor') };
      case 'EN_ROUTE_TO_DONOR':
        return { label: t('tracking.stageGoingToPickup'), dest: t('map.donor') };
      case 'PICKED_UP':
        return { label: t('tracking.stageAtPickup'), dest: t('map.ngo') };
      case 'EN_ROUTE_TO_DISTRIBUTION':
        return { label: t('tracking.stageGoingToDistribution'), dest: t('map.ngo') };
      case 'ARRIVED':
      case 'DELIVERED_PENDING_PROOF':
        return { label: t('tracking.stageArrived'), dest: t('map.ngo') };
      case 'COMPLETED':
        return { label: t('tracking.stageCompleted'), dest: t('map.ngo') };
      default:
        return { label: status, dest: '' };
    }
  };

  const stageHeader = getStageHeader();

  // Canonical Timeline Steps in order per spec
  const canonicalSteps = [
    { key: 'LISTED', title: t('status.LISTED') },
    { key: 'CLAIMED', title: t('status.CLAIMED') },
    { key: 'DISPATCHED', title: t('status.DISPATCHED') },
    { key: 'EN_ROUTE_TO_DONOR', title: t('status.EN_ROUTE_TO_DONOR') },
    { key: 'PICKED_UP', title: t('status.PICKED_UP') },
    { key: 'EN_ROUTE_TO_DISTRIBUTION', title: t('status.EN_ROUTE_TO_DISTRIBUTION') },
    { key: 'ARRIVED', title: t('tracking.atDistribution') },
    { key: 'DISTRIBUTED', title: t('tracking.distributed') },
    { key: 'PROOF_UPLOADED', title: t('tracking.proofUploaded') },
    { key: 'COMPLETED', title: t('status.COMPLETED') },
  ];

  // Map canonical steps to TimelineEvent items with states
  const timelineItems = canonicalSteps.map((step) => {
    const matchingEvent = events.find((e) => e.status === step.key);
    const isCompleted = !!matchingEvent && status !== step.key;
    const isCurrent = status === step.key;

    let itemState: 'completed' | 'in_progress' | 'upcoming' = 'upcoming';
    if (isCompleted) itemState = 'completed';
    else if (isCurrent) itemState = 'in_progress';

    // Elapsed time calculation for active step
    let elapsedTime: string | undefined;
    if (isCurrent && matchingEvent?.timestamp) {
      const diffMs = Math.max(0, Date.now() - new Date(matchingEvent.timestamp).getTime());
      const mins = Math.floor(diffMs / 60000);
      elapsedTime = mins < 60 ? `${mins}m` : `${Math.floor(mins / 60)}h ${mins % 60}m`;
    }

    return {
      status: step.key,
      timestamp: matchingEvent?.timestamp,
      actor: matchingEvent?.actor,
      note: matchingEvent?.note,
      state: itemState,
      elapsedTime,
    };
  });

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
      {/* Top Header: Title, Stage Badge, Tracking ID, Last Updated */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold text-charcoal">{t('tracking.title')}</h1>
            <Badge variant="warning">{stageHeader.label}</Badge>
            {isDemoSimulator && (
              <Badge variant="default" className="text-[10px] bg-charcoal-100 text-charcoal">
                {t('tracking.demoMode')}
              </Badge>
            )}
          </div>
          <p className="text-xs text-charcoal-400 mt-1">
            Tracking ID: {donation?._id || id || 'FB-MAD-2026-0891'} &bull; {donation?.foodName || 'Surplus Cooked Food'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs text-charcoal-500 font-mono">
            {formatLastUpdated(lastUpdatedSec, t, i18n.language)}
          </span>
          <Button
            variant="outline"
            size="sm"
            leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
            onClick={resetMapView}
          >
            {t('tracking.resetView')}
          </Button>
        </div>
      </div>

      {/* Main Grid: Live Road Map + Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: OpenStreetMap Road Map Panel */}
        <div className="lg:col-span-7 space-y-4">
          <Card className="p-0 overflow-hidden relative">
            {/* Top Control Overlay */}
            <div className="p-3 bg-surface-raised border-b border-charcoal-200 flex flex-wrap items-center justify-between text-xs gap-2">
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1.5 font-medium text-charcoal">
                  <div className="w-3 h-3 rounded bg-primary" />
                  {t('map.donor')}
                </span>
                <span className="flex items-center gap-1.5 font-medium text-charcoal">
                  <div className="w-3 h-3 rounded bg-accent" />
                  {t('map.ngo')}
                </span>
                <span className="flex items-center gap-1.5 font-medium text-charcoal">
                  <div className="w-3 h-3 rounded bg-primary-800" />
                  {t('map.driver')}
                </span>
              </div>

              <div className="flex items-center gap-2 font-mono">
                {activeRoute?.isApproximate && (
                  <span className="text-[10px] text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200 font-medium font-sans">
                    {t('tracking.approximateRoute')}
                  </span>
                )}
                {remainingKm > 0 ? (
                  <>
                    <span className="font-bold text-primary">{remainingKm} km remaining</span>
                    <span className="text-charcoal-400">&bull; ETA: {etaMinutes} mins</span>
                  </>
                ) : (
                  <span className="font-bold text-green-700">{stageHeader.label}</span>
                )}
              </div>
            </div>

            {/* Map Container */}
            <div className="h-96 sm:h-[480px] w-full relative">
              <MapContainer
                center={donorCoords}
                zoom={14}
                ref={mapRef}
                scrollWheelZoom={false}
                className="w-full h-full"
              >
                <MapEvents onUserInteraction={() => setIsAutoFollow(false)} />
                <MapFitter
                  bounds={mapBounds}
                  shouldFit={shouldFitBounds}
                  onFitDone={() => setShouldFitBounds(false)}
                />

                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />

                {/* Donor Marker */}
                <Marker position={donorCoords} icon={donorIcon}>
                  <Popup>
                    <div className="text-xs font-sans space-y-1">
                      <p className="font-bold text-charcoal">{t('map.donor')}</p>
                      <p className="text-charcoal-600">{donation?.pickupAddress || '15 West Tower Street, Madurai'}</p>
                    </div>
                  </Popup>
                </Marker>

                {/* NGO Distribution Marker */}
                <Marker position={ngoCoords} icon={ngoIcon}>
                  <Popup>
                    <div className="text-xs font-sans space-y-1">
                      <p className="font-bold text-charcoal">{t('map.ngo')}</p>
                      <p className="text-charcoal-600">{donation?.distributionAddress || 'Community Center, Anna Nagar, Madurai'}</p>
                    </div>
                  </Popup>
                </Marker>

                {/* Vehicle Marker: Snapped with Bearing rotation and Stale Greyscale */}
                <Marker
                  position={snappedVehiclePos}
                  icon={createVehicleIcon(bearing, isStale)}
                >
                  <Popup>
                    <div className="text-xs font-sans space-y-1">
                      <p className="font-bold text-charcoal">{t('map.driver')}</p>
                      <p className="text-primary font-medium">{stageHeader.label}</p>
                      <p className="text-charcoal-500 font-mono text-[10px]">
                        Raw GPS: {rawVehiclePos[0].toFixed(4)}, {rawVehiclePos[1].toFixed(4)} (&plusmn;{gpsAccuracy}m)
                      </p>
                    </div>
                  </Popup>
                </Marker>

                {/* Completed Leg: Solid Light/Muted Color */}
                {completedRoute.length > 0 && (
                  <Polyline
                    positions={completedRoute}
                    color="#9ca3af"
                    weight={5}
                    opacity={0.7}
                  />
                )}

                {/* Active Real Road Route: Solid Primary Color (or dashed if approximate) */}
                {activeRoute?.coordinates && activeRoute.coordinates.length > 0 && (
                  <Polyline
                    positions={activeRoute.coordinates}
                    color="#1b4332"
                    weight={5}
                    opacity={0.9}
                    dashArray={activeRoute.isApproximate ? '8, 8' : undefined}
                  />
                )}

                {/* Upcoming Leg: Dashed Line */}
                {upcomingRoute.length > 0 && (
                  <Polyline
                    positions={upcomingRoute}
                    color="#b7791f"
                    weight={4}
                    opacity={0.6}
                    dashArray="6, 6"
                  />
                )}
              </MapContainer>

              {/* Resume Follow Vehicle Button if user panned away */}
              {!isAutoFollow && (
                <div className="absolute bottom-4 right-4 z-[400]">
                  <Button
                    size="sm"
                    variant="primary"
                    leftIcon={<Navigation className="w-3.5 h-3.5" />}
                    onClick={() => {
                      setIsAutoFollow(true);
                      setShouldFitBounds(true);
                    }}
                  >
                    {t('tracking.followVehicle')}
                  </Button>
                </div>
              )}
            </div>

            {/* Warning if location update is stale > 30s */}
            {isStale && (
              <div className="p-3 bg-amber-50 border-t border-amber-200 text-xs text-warning-800 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                  <span>{t('tracking.noUpdates')}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsStale(false)}
                  className="font-semibold underline text-primary"
                >
                  {t('map.retryLocation')}
                </button>
              </div>
            )}
          </Card>

          {/* Proof / Action Controls - Item 7: Visible ONLY after proof is uploaded */}
          {donation?.proofPhotos && donation.proofPhotos.length > 0 ? (
            <div className="p-4 bg-surface-raised border border-charcoal-200 rounded space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-charcoal">{t('proof.title')}</p>
                  <p className="text-xs text-charcoal-400 mt-0.5">
                    {t('proof.peopleServed', { count: donation.peopleServed || 45 })}
                  </p>
                </div>
                <Badge variant="success">{t('proof.proofVerified')}</Badge>
              </div>

              {/* Proof Photos Grid */}
              <div className="flex gap-2 overflow-x-auto py-1">
                {donation.proofPhotos.map((url: string, i: number) => (
                  <img
                    key={i}
                    src={url}
                    alt="Proof of distribution"
                    className="w-20 h-20 object-cover rounded border border-charcoal-200 flex-shrink-0"
                  />
                ))}
              </div>

              {/* Thank you and problem report buttons */}
              <div className="flex justify-end gap-2 pt-2 border-t border-charcoal-100">
                <Button
                  variant={thankYouSent ? 'secondary' : 'primary'}
                  size="sm"
                  leftIcon={<Heart className="w-3.5 h-3.5" />}
                  onClick={() => setThankYouSent(true)}
                  disabled={thankYouSent}
                >
                  {thankYouSent ? t('proof.thanksSent') : t('proof.sendThanks')}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  leftIcon={<Flag className="w-3.5 h-3.5" />}
                  onClick={() => setProblemReported(true)}
                  disabled={problemReported}
                >
                  {problemReported ? t('proof.reportSubmitted') : t('proof.reportProblem')}
                </Button>
              </div>
            </div>
          ) : (
            /* Item 7: Placeholder before proof is uploaded */
            <div className="p-4 bg-surface-raised border border-charcoal-200 rounded flex items-start gap-3 text-xs text-charcoal-600">
              <Camera className="w-5 h-5 text-charcoal-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-charcoal">
                  {status === 'ARRIVED' || status === 'DELIVERED_PENDING_PROOF'
                    ? t('tracking.waitingForProof')
                    : t('proof.title')}
                </p>
                <p className="text-charcoal-500 mt-0.5 leading-relaxed">
                  {t('tracking.waitingPlaceholder')}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Right: Vertical Event Timeline */}
        <div className="lg:col-span-5 space-y-4">
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-charcoal">
                {t('tracking.timeline')}
              </h2>
              <span className="text-xs text-charcoal-400 font-mono">
                {events.length} events logged
              </span>
            </div>
            <Timeline events={timelineItems} />
          </Card>

          {/* Safety & Advisory Box */}
          <Card className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-primary">
              <ShieldCheck className="w-4 h-4" />
              <span>{t('safety.title')}: FRESH</span>
            </div>
            <p className="text-xs text-charcoal-600 leading-relaxed">
              {donation?.foodName || 'Surplus Cooked Food'} ({donation?.weightKg || 35} kg, {donation?.servings || 70} servings).
            </p>
            <p className="text-[11px] text-charcoal-400 italic">
              {t('safety.disclaimer')}
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default TrackingPage;
