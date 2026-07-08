const VISITORS = {
  NAME: "visitors",
  COLUMNS: {
    ID: "id",
    SOCIETY_ID: "society_id",
    UNIT_ID: "unit_id",
    RESIDENT_ID: "resident_id",
    VISITOR_NAME: "visitor_name",
    VISITOR_MOBILE: "visitor_mobile",
    VISITOR_TYPE: "visitor_type",
    PURPOSE: "purpose",
    PRE_APPROVED: "pre_approved",
    OTP: "otp",
    OTP_EXPIRES_AT: "otp_expires_at",
    QR_TOKEN: "qr_token",
    QR_EXPIRES_AT: "qr_expires_at",
    CHECK_IN_AT: "check_in_at",
    CHECK_OUT_AT: "check_out_at",
    GUARD_ID: "guard_id",
    VEHICLE_NUMBER: "vehicle_number",
    PHOTO_URL: "photo_url",
    ID_PROOF_TYPE: "id_proof_type",
    ID_PROOF_NUMBER: "id_proof_number",
    IS_BLACKLISTED: "is_blacklisted",
    BLACKLIST_REASON: "blacklist_reason",
    INVITE_ID: "invite_id",
    STATUS: "status",
    IS_ACTIVE: "is_active",
    CREATED_AT: "created_at",
    UPDATED_AT: "updated_at",
    DELETED_AT: "deleted_at",
    CREATED_BY: "created_by",
    UPDATED_BY: "updated_by"
  },
  TYPE: {
    WALK_IN: "WALK_IN",
    PRE_APPROVED: "PRE_APPROVED",
    RECURRING: "RECURRING",
    DELIVERY: "DELIVERY",
    VENDOR: "VENDOR",
    STAFF: "STAFF",
    GUEST: "GUEST",
    RELATIVE: "RELATIVE",
    SERVICE: "SERVICE"
  },
  STATUS: {
    PENDING: "PENDING",
    CHECKED_IN: "CHECKED_IN",
    CHECKED_OUT: "CHECKED_OUT",
    REJECTED: "REJECTED",
    EXPIRED: "EXPIRED",
    OVERSTAYED: "OVERSTAYED"
  }
};

const VISITOR_PASSES = {
  NAME: "visitor_passes",
  COLUMNS: {
    ID: "id",
    SOCIETY_ID: "society_id",
    UNIT_ID: "unit_id",
    RESIDENT_ID: "resident_id",
    VISITOR_NAME: "visitor_name",
    VISITOR_MOBILE: "visitor_mobile",
    VALID_FROM: "valid_from",
    VALID_UNTIL: "valid_until",
    ALLOWED_DAYS: "allowed_days",
    ALLOWED_TIME_FROM: "allowed_time_from",
    ALLOWED_TIME_TO: "allowed_time_to",
    QR_TOKEN: "qr_token",
    PASS_PURPOSE: "pass_purpose",
    IS_ACTIVE: "is_active",
    CREATED_AT: "created_at",
    UPDATED_AT: "updated_at",
    DELETED_AT: "deleted_at",
    CREATED_BY: "created_by",
    UPDATED_BY: "updated_by"
  },
  ALLOWED_DAYS: {
    MON: "MON", TUE: "TUE", WED: "WED", THU: "THU",
    FRI: "FRI", SAT: "SAT", SUN: "SUN"
  }
};

const VISITOR_INVITES = {
  NAME: "visitor_invites",
  COLUMNS: {
    ID: "id",
    SOCIETY_ID: "society_id",
    UNIT_ID: "unit_id",
    RESIDENT_ID: "resident_id",
    VISITOR_NAME: "visitor_name",
    VISITOR_MOBILE: "visitor_mobile",
    EXPECTED_DATE: "expected_date",
    EXPECTED_TIME: "expected_time",
    PURPOSE: "purpose",
    OTP: "otp",
    QR_CODE_URL: "qr_code_url",
    STATUS: "status",
    VALID_FROM: "valid_from",
    VALID_UNTIL: "valid_until",
    REVOKE_REASON: "revoke_reason",
    REVOKED_BY: "revoked_by",
    IS_ACTIVE: "is_active",
    CREATED_AT: "created_at",
    UPDATED_AT: "updated_at",
    DELETED_AT: "deleted_at",
    CREATED_BY: "created_by",
    UPDATED_BY: "updated_by"
  },
  STATUS: {
    PENDING: "PENDING",
    REVOKED: "REVOKED",
    EXPIRED: "EXPIRED",
    USED: "USED"
  }
};

const DELIVERY_ENTRIES = {
  NAME: "delivery_entries",
  COLUMNS: {
    ID: "id",
    SOCIETY_ID: "society_id",
    UNIT_ID: "unit_id",
    RESIDENT_ID: "resident_id",
    DELIVERY_TYPE: "delivery_type",
    DELIVERY_FROM: "delivery_from",
    TRACKING_NUMBER: "tracking_number",
    DELIVERED_BY_NAME: "delivered_by_name",
    DELIVERED_BY_MOBILE: "delivered_by_mobile",
    VEHICLE_NUMBER: "vehicle_number",
    PHOTO_URL: "photo_url",
    RECEIVED_AT: "received_at",
    DELIVERED_TO_RESIDENT_AT: "delivered_to_resident_at",
    GUARD_ID: "guard_id",
    STATUS: "status",
    DELIVERY_NOTES: "delivery_notes",
    IS_ACTIVE: "is_active",
    CREATED_AT: "created_at",
    UPDATED_AT: "updated_at",
    DELETED_AT: "deleted_at",
    CREATED_BY: "created_by",
    UPDATED_BY: "updated_by"
  },
  TYPE: {
    COURIER: "COURIER", FOOD: "FOOD", PARCEL: "PARCEL",
    GROCERY: "GROCERY", LAUNDRY: "LAUNDRY", OTHER: "OTHER"
  },
  STATUS: {
    RECEIVED: "RECEIVED", DELIVERED: "DELIVERED",
    RETURNED: "RETURNED", LOST: "LOST"
  }
};

const SOS_ALERTS = {
  NAME: "sos_alerts",
  COLUMNS: {
    ID: "id",
    SOCIETY_ID: "society_id",
    UNIT_ID: "unit_id",
    RESIDENT_ID: "resident_id",
    REPORTED_BY: "reported_by",
    ALERT_TYPE: "alert_type",
    DESCRIPTION: "description",
    LATITUDE: "latitude",
    LONGITUDE: "longitude",
    STATUS: "status",
    ACKNOWLEDGED_BY: "acknowledged_by",
    ACKNOWLEDGED_AT: "acknowledged_at",
    RESOLVED_BY: "resolved_by",
    RESOLVED_AT: "resolved_at",
    RESOLUTION_NOTES: "resolution_notes",
    IS_ACTIVE: "is_active",
    CREATED_AT: "created_at",
    UPDATED_AT: "updated_at",
    DELETED_AT: "deleted_at",
    CREATED_BY: "created_by",
    UPDATED_BY: "updated_by"
  },
  TYPE: {
    FIRE: "FIRE",
    MEDICAL: "MEDICAL",
    SECURITY_THREAT: "SECURITY_THREAT",
    THEFT: "THEFT",
    VIOLENCE: "VIOLENCE",
    ACCIDENT: "ACCIDENT",
    GENERAL: "GENERAL",
    OTHER: "OTHER",
    INTRUDER: "INTRUDER"
  },
  STATUS: {
    OPEN: "OPEN",
    ACTIVE: "ACTIVE",
    ACKNOWLEDGED: "ACKNOWLEDGED",
    IN_PROGRESS: "IN_PROGRESS",
    RESOLVED: "RESOLVED"
  }
};

const PATROL_QR_POINTS = {
  NAME: "patrol_qr_points",
  COLUMNS: {
    ID: "id", SOCIETY_ID: "society_id", BLOCK_NAME: "block_name",
    FLOOR_NUMBER: "floor_number", LABEL: "label", QR_PAYLOAD: "qr_payload",
    QR_SECRET: "qr_secret", LATITUDE: "latitude", LONGITUDE: "longitude",
    ALLOWED_RADIUS_METERS: "allowed_radius_meters", IS_ACTIVE: "is_active",
    CREATED_AT: "created_at", UPDATED_AT: "updated_at",
    CREATED_BY: "created_by", UPDATED_BY: "updated_by"
  }
};

const SECURITY_PATROLS = {
  NAME: "security_patrols",
  STATUS: {
    IN_PROGRESS: "IN_PROGRESS",
    ACTIVE: "ACTIVE",
    PAUSED: "PAUSED",
    COMPLETED: "COMPLETED",
    INCOMPLETE: "INCOMPLETE",
    ABANDONED: "ABANDONED"
  },
  OPEN_STATUSES: ["ACTIVE"],
  COLUMNS: {
    ID: "id", SOCIETY_ID: "society_id", GUARD_ID: "guard_id",
    PATROL_STATUS: "patrol_status", TOTAL_POINTS: "total_points",
    SCANNED_POINTS: "scanned_points", COMPLETION_PCT: "completion_pct",
    STARTED_AT: "started_at", COMPLETED_AT: "completed_at",
    CREATED_AT: "created_at", UPDATED_AT: "updated_at"
  }
};

const PATROL_SCAN_LOGS = {
  NAME: "patrol_scan_logs",
  STATUS: {
    SUCCESS: "SUCCESS", REJECTED_GEO: "REJECTED_GEO",
    REJECTED_DUPLICATE: "REJECTED_DUPLICATE", REJECTED_FRAUD: "REJECTED_FRAUD",
    REJECTED_COOLDOWN: "REJECTED_COOLDOWN"
  },
  COLUMNS: {
    ID: "id", PATROL_ID: "patrol_id", QR_POINT_ID: "qr_point_id",
    SOCIETY_ID: "society_id", GUARD_ID: "guard_id",
    SCAN_LATITUDE: "scan_latitude", SCAN_LONGITUDE: "scan_longitude",
    DISTANCE_METERS: "distance_meters", GEO_VERIFIED: "geo_verified",
    DEVICE_FINGERPRINT: "device_fingerprint", SCAN_STATUS: "scan_status",
    REJECTION_REASON: "rejection_reason", SCANNED_AT: "scanned_at", CREATED_AT: "created_at"
  }
};

const PATROL_FRAUD_FLAGS = {
  NAME: "patrol_fraud_flags",
  FLAG_TYPE: {
    DUPLICATE_SCAN: "DUPLICATE_SCAN", GEO_SPOOFING: "GEO_SPOOFING",
    RAPID_SCAN: "RAPID_SCAN", OUTSIDE_RADIUS: "OUTSIDE_RADIUS"
  },
  COLUMNS: {
    ID: "id", SOCIETY_ID: "society_id", GUARD_ID: "guard_id",
    QR_POINT_ID: "qr_point_id", FLAG_TYPE: "flag_type", DETAILS: "details",
    FLAGGED_AT: "flagged_at", IS_REVIEWED: "is_reviewed",
    REVIEWED_BY: "reviewed_by", REVIEWED_AT: "reviewed_at"
  }
};

module.exports = {
  VISITORS,
  VISITOR_PASSES,
  VISITOR_INVITES,
  DELIVERY_ENTRIES,
  SOS_ALERTS,
  PATROL_QR_POINTS,
  SECURITY_PATROLS,
  PATROL_SCAN_LOGS,
  PATROL_FRAUD_FLAGS
};
