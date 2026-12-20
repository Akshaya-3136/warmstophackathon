export type LanguageCode = 'en' | 'hi' | 'te';

export type VerificationStatus =
  | 'source_listed'
  | 'pending_verification'
  | 'verified'
  | 'rejected'
  | 'needs_reverification'
  | 'inactive';

export type AvailabilityConfidence =
  | 'confirmed_by_provider'
  | 'reported_by_organisation'
  | 'unknown'
  | 'needs_confirmation'
  | 'temporarily_unavailable';

export type ShelterCategory =
  | 'overnight_shelter'
  | 'hospital_attendant_shelter'
  | 'family_shelter'
  | 'womens_shelter'
  | 'special_shelter'
  | 'temporary_warming_space';

export type UserRole = 'citizen' | 'host' | 'admin';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  organisationId?: string;
}

/** TYPE A: Verified / Source-Listed Static Record (never overwritten by live updates) */
export interface ShelterStaticRecord {
  id: string;
  name: string;
  category: ShelterCategory;
  demographic: string;
  organisationId?: string;
  organisationName: string;
  operatorType: 'government' | 'municipal_ngo' | 'ngo' | 'community';
  address: string;
  area: string;
  city: string;
  state: string;
  country: string;
  postalCode?: string;
  latitude: number | null;
  longitude: number | null;
  geocodingStatus: 'exact_verified' | 'approximate_area' | 'missing_coordinates' | 'needs_review';
  phone?: string;
  helpline?: string;
  facilities: string[];
  openingHours: string;
  supportsReservations: boolean;
  publishedCapacityNote?: string;
  sourceName: string;
  sourceUrl: string;
  sourceDate?: string;
  importedAt: string;
  verificationStatus: VerificationStatus;
  verifiedDate?: string;
  verifiedBy?: string;
  lastUpdatedAt: string;
  notes?: string;
}

/** TYPE B: Live-Updated Operational Status (logically separated from Type A) */
export interface ShelterLiveStatus {
  shelterId: string;
  availableBeds: number | null;
  totalOperationalCapacity: number | null;
  isTemporarilyClosed: boolean;
  openingStatus: 'open' | 'closed' | 'seasonal' | 'unknown';
  updatedAt: string | null;
  updatedByOrg: string;
  sourceType: 'provider_api' | 'organisation_dashboard' | 'admin_update' | 'none';
  confidence: AvailabilityConfidence;
  statusNote?: string;
  isStale?: boolean;
}

export interface ShelterRecord {
  static: ShelterStaticRecord;
  live: ShelterLiveStatus;
}

export type EssentialItemType =
  | 'blanket'
  | 'jacket'
  | 'sweater'
  | 'gloves'
  | 'socks'
  | 'thermal_wear';

/** Directory organisation publishing winter-support activities (Type A) */
export interface OrganisationRecord {
  id: string;
  name: string;
  type: 'government_shelter_operator' | 'ngo' | 'community_organisation' | 'warming_space_host';
  address: string;
  city: string;
  state: string;
  country: string;
  website?: string;
  phone?: string;
  email?: string;
  services: string[];
  publishedWinterActivity: string;
  sourceName: string;
  sourceUrl: string;
  lastCheckedDate: string;
  verificationStatus: VerificationStatus;
  documentReference?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

/** WarmKit Essential Item Listing (Type A identity + Type B live inventory) */
export interface EssentialItemRecord {
  id: string;
  itemName: string;
  itemType: EssentialItemType;
  organisationId: string;
  organisationName: string;
  city: string;
  state: string;
  country: string;
  collectionLocation: string;
  size?: string;
  distributionMode: 'donation' | 'borrow';
  /** Type B live-confirmed quantity (null when unconfirmed historical campaign) */
  availableQuantity: number | null;
  confidence: AvailabilityConfidence;
  verificationStatus: VerificationStatus;
  sourceName: string;
  sourceUrl: string;
  lastUpdatedAt: string;
  isCampaignOnly: boolean;
  description: string;
}

export interface ReservationRecord {
  id: string;
  shelterId: string;
  shelterName: string;
  city: string;
  state: string;
  userId: string;
  guestName: string;
  phone: string;
  guests: number;
  checkInDate: string;
  notes?: string;
  status: 'requested' | 'approved' | 'rejected' | 'checked_in' | 'checked_out' | 'cancelled' | 'expired';
  confirmationCode: string;
  qrPayload: string;
  createdAt: string;
  updatedAt: string;
}

export interface ItemRequestRecord {
  id: string;
  itemId: string;
  itemName: string;
  itemType: EssentialItemType;
  organisationId: string;
  organisationName: string;
  userId: string;
  requesterName: string;
  phone: string;
  quantity: number;
  sizePreference?: string;
  notes?: string;
  status: 'requested' | 'approved' | 'ready_for_collection' | 'collected' | 'rejected' | 'cancelled';
  createdAt: string;
  updatedAt: string;
}

export interface DataSourceRecord {
  id: string;
  name: string;
  url: string;
  statesCovered: string[];
  dataCategory: 'government_shelters' | 'aggregate_statistics' | 'ngo_winter_program';
  accessType: 'manual_portal' | 'downloadable_csv_pdf' | 'pdf_extraction' | 'public_webpage';
  apiAvailable: boolean;
  licenseNote: string;
  permissionNote: string;
  updateFrequency: string;
  lastImportedDate: string;
  recordsImported: number;
  status: 'connected_imported' | 'aggregate_only' | 'campaign_reference' | 'manual_review_needed';
  importNotes: string;
}

export interface AuditLogRecord {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole | 'system';
  action: string;
  entityType: 'shelter' | 'live_status' | 'organisation' | 'essential' | 'reservation' | 'item_request' | 'data_source' | 'community_report' | 'pilot_feedback' | 'system';
  entityId: string;
  summary: string;
  timestamp: string;
}

/** Crowd-verified citizen/volunteer report (strictly separate from Type A and Host-Verified Type B; auto-expires in 3h) */
export type CommunityReportStatus = 'beds_available' | 'full' | 'closed';

export interface CommunityReportRecord {
  id: string;
  shelterId: string;
  shelterName: string;
  status: CommunityReportStatus;
  estimatedBeds: number | null;
  reporterName: string;
  note?: string;
  createdAt: string;
  expiresAt: string;
}

/** Real field-test feedback logged by people who actually test WarmStop (never pre-seeded with fake quotes) */
export interface PilotFeedbackRecord {
  id: string;
  name: string;
  role: 'citizen' | 'volunteer' | 'caretaker' | 'ngo';
  city: string;
  helpful: boolean;
  comment: string;
  createdAt: string;
}

export interface StateStatisticRecord {
  state: string;
  sourceName: string;
  sourceUrl: string;
  note: string;
  publishedSummary: string;
  lastCheckedDate: string;
}

export interface WarmStopSnapshot {
  shelters: ShelterRecord[];
  organisations: OrganisationRecord[];
  essentials: EssentialItemRecord[];
  reservations: ReservationRecord[];
  itemRequests: ItemRequestRecord[];
  dataSources: DataSourceRecord[];
  stateStatistics: StateStatisticRecord[];
  auditLogs: AuditLogRecord[];
  communityReports: CommunityReportRecord[];
  pilotFeedback: PilotFeedbackRecord[];
  serverTime: string;
}

export interface CityWeatherRecord {
  city: string;
  state: string;
  latitude: number;
  longitude: number;
  currentTempC: number | null;
  tonightMinTempC: number | null;
  windKmh: number | null;
  riskLevel: 'cold_wave' | 'chilly' | 'cool' | 'mild' | 'unavailable';
  riskLabel: string;
  observedAt: string;
  sourceName: string;
  sourceUrl: string;
}

export interface WeatherResponse {
  cities: CityWeatherRecord[];
  fetchedAt: string;
  cached: boolean;
  sourceName: string;
  sourceUrl: string;
}

export type AppPage =
  | 'home'
  | 'warmstay'
  | 'warmkit'
  | 'warmconnect'
  | 'partner'
  | 'dashboard'
  | 'auth';
