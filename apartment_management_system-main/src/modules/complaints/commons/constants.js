const COMPLAINT_CATEGORIES = {
  NAME: 'complaint_categories',
  COLUMNS: {
    ID:               'id',
    SOCIETY_ID:       'society_id',
    CATEGORY_NAME:    'category_name',
    SLA_HOURS:        'sla_hours',
    ESCALATION_HOURS: 'escalation_hours',
    IS_ACTIVE:        'is_active',
    CREATED_AT:       'created_at',
    UPDATED_AT:       'updated_at'
  }
};

const COMPLAINTS = {
  NAME: 'complaints',
  COLUMNS: {
    ID:                'id',
    SOCIETY_ID:        'society_id',
    UNIT_ID:           'unit_id',
    RAISED_BY:         'raised_by',
    CAT_ID:            'cat_id',
    TICKET_NUMBER:     'ticket_number',
    TITLE:             'title',
    DESCRIPTION:       'description',
    PRIORITY:          'priority',
    STATUS:            'status',
    ASSIGNED_TO:       'assigned_to',
    ASSIGNED_AT:       'assigned_at',
    RESOLVED_AT:       'resolved_at',
    RESOLUTION_NOTES:  'resolution_notes',
    RESIDENT_RATING:   'resident_rating',
    RESIDENT_FEEDBACK: 'resident_feedback',
    SLA_BREACH:        'sla_breach',
    SLA_HOURS:         'sla_hours',
    ESCALATION_COUNT:  'escalation_count',
    COMPLAINT_TYPE:    'complaint_type',
    IS_ACTIVE:         'is_active',
    CREATED_AT:        'created_at',
    UPDATED_AT:        'updated_at'
  },
  STATUS: {
    OPEN:        'OPEN',
    ASSIGNED:    'ASSIGNED',
    IN_PROGRESS: 'IN_PROGRESS',
    RESOLVED:    'RESOLVED',
    CLOSED:      'CLOSED'
  },
  PRIORITY: {
    LOW:      'LOW',
    MEDIUM:   'MEDIUM',
    HIGH:     'HIGH',
    CRITICAL: 'CRITICAL'
  }
};

const COMPLAINT_MEDIA = {
  NAME: 'complaint_media',
  COLUMNS: {
    ID:           'id',
    COMPLAINT_ID: 'complaint_id',
    MEDIA_TYPE:   'media_type',
    FILE_URL:     'file_url',
    UPLOADED_AT:  'uploaded_at',
    UPLOADED_BY:  'uploaded_by'
  },
  MEDIA_TYPE: {
    PHOTO: 'PHOTO',
    VIDEO: 'VIDEO'
  }
};

/**
 * STATUS STATE MACHINE — ONLY these transitions are valid.
 * OPEN → ASSIGNED → IN_PROGRESS → RESOLVED → CLOSED
 */
const VALID_STATUS_TRANSITIONS = {
  [COMPLAINTS.STATUS.OPEN]:        [COMPLAINTS.STATUS.ASSIGNED],
  [COMPLAINTS.STATUS.ASSIGNED]:    [COMPLAINTS.STATUS.IN_PROGRESS],
  [COMPLAINTS.STATUS.IN_PROGRESS]: [COMPLAINTS.STATUS.RESOLVED],
  [COMPLAINTS.STATUS.RESOLVED]:    [COMPLAINTS.STATUS.CLOSED]
};

const MAX_MEDIA_PER_COMPLAINT             = 5;
const MAX_MEDIA_FILE_SIZE_MB              = 10;
const AUTO_CLOSE_HOURS_AFTER_RESOLVED     = 72;

module.exports = {
  COMPLAINT_CATEGORIES,
  COMPLAINTS,
  COMPLAINT_MEDIA,
  VALID_STATUS_TRANSITIONS,
  MAX_MEDIA_PER_COMPLAINT,
  MAX_MEDIA_FILE_SIZE_MB,
  AUTO_CLOSE_HOURS_AFTER_RESOLVED
};
