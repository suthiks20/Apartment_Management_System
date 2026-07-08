const mockVisitor = {
  id: "00000000-0000-0000-0000-000000000001",
  society_id: 1,
  unit_id: 101,
  resident_id: "00000000-0000-0000-0000-000000000099",
  visitor_name: "John Doe",
  visitor_mobile: "9876543210",
  visitor_type: "WALK_IN",
  purpose: "Visit",
  pre_approved: false,
  otp: null,
  otp_expires_at: null,
  qr_token: "mock.qr.token",
  qr_expires_at: new Date(Date.now() + 86400000).toISOString(),
  check_in_at: null,
  check_out_at: null,
  guard_id: null,
  vehicle_number: null,
  photo_url: null,
  id_proof_type: null,
  id_proof_number: null,
  is_blacklisted: false,
  blacklist_reason: null,
  invite_id: null,
  status: "PENDING",
  is_active: true,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  deleted_at: null,
  created_by: "00000000-0000-0000-0000-000000000010",
  updated_by: "00000000-0000-0000-0000-000000000010"
};

const mockPass = {
  id: "00000000-0000-0000-0000-000000000002",
  society_id: 1,
  unit_id: 101,
  resident_id: "00000000-0000-0000-0000-000000000099",
  visitor_name: "Jane Pass",
  visitor_mobile: "9876543211",
  valid_from: "2026-06-01",
  valid_until: "2026-12-31",
  allowed_days: ["MON", "TUE", "WED", "THU", "FRI"],
  allowed_time_from: null,
  allowed_time_to: null,
  qr_token: "mock.pass.qr.token",
  pass_purpose: "Regular visit",
  is_active: true,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  deleted_at: null,
  created_by: "00000000-0000-0000-0000-000000000010",
  updated_by: "00000000-0000-0000-0000-000000000010"
};

const mockInvite = {
  id: "00000000-0000-0000-0000-000000000003",
  society_id: 1,
  unit_id: 101,
  resident_id: "00000000-0000-0000-0000-000000000099",
  visitor_name: "Alice Invite",
  visitor_mobile: "9876543212",
  expected_date: new Date().toISOString().slice(0, 10),
  expected_time: "14:00:00",
  purpose: "Lunch",
  otp: "123456",
  qr_code_url: null,
  status: "PENDING",
  valid_from: new Date().toISOString(),
  valid_until: new Date().toISOString(),
  revoke_reason: null,
  revoked_by: null,
  is_active: true,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  deleted_at: null,
  created_by: "00000000-0000-0000-0000-000000000010",
  updated_by: "00000000-0000-0000-0000-000000000010"
};

const mockDelivery = {
  id: "00000000-0000-0000-0000-000000000004",
  society_id: 1,
  unit_id: 101,
  resident_id: "00000000-0000-0000-0000-000000000099",
  delivery_type: "COURIER",
  delivery_from: "Amazon",
  tracking_number: "TRK123",
  delivered_by_name: "Courier Guy",
  delivered_by_mobile: "9876543213",
  vehicle_number: null,
  photo_url: null,
  received_at: new Date().toISOString(),
  delivered_to_resident_at: null,
  guard_id: "00000000-0000-0000-0000-000000000010",
  status: "RECEIVED",
  delivery_notes: null,
  is_active: true,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  deleted_at: null,
  created_by: "00000000-0000-0000-0000-000000000010",
  updated_by: "00000000-0000-0000-0000-000000000010"
};

const mockAlert = {
  id: "00000000-0000-0000-0000-000000000005",
  society_id: 1,
  unit_id: 101,
  resident_id: "00000000-0000-0000-0000-000000000099",
  alert_type: "FIRE",
  description: "Fire in kitchen",
  latitude: null,
  longitude: null,
  status: "ACTIVE",
  acknowledged_by: null,
  acknowledged_at: null,
  resolved_by: null,
  resolved_at: null,
  resolution_notes: null,
  is_active: true,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  deleted_at: null,
  created_by: "00000000-0000-0000-0000-000000000010",
  updated_by: "00000000-0000-0000-0000-000000000010"
};

const mockPaginated = (items) => ({
  data: items,
  meta: { pagination: { total: items.length, page: 1, page_size: 10, total_pages: 1 } }
});

const visitorsRepoMock = jest.fn().mockReturnValue({
  createVisitor:                    jest.fn().mockResolvedValue(mockVisitor),
  findAllVisitors:                  jest.fn().mockResolvedValue(mockPaginated([mockVisitor])),
  findVisitorById:                  jest.fn().mockResolvedValue(mockVisitor),
  updateVisitorById:                jest.fn().mockResolvedValue(mockVisitor),
  checkIn:                          jest.fn().mockResolvedValue({ ...mockVisitor, status: "CHECKED_IN", check_in_at: new Date().toISOString() }),
  checkOut:                         jest.fn().mockResolvedValue({ ...mockVisitor, status: "CHECKED_OUT", check_out_at: new Date().toISOString() }),
  findVisitorByQrToken:             jest.fn().mockResolvedValue(mockVisitor),
  findVisitorByOtp:                 jest.fn().mockResolvedValue(mockVisitor),
  countVisitorsByStatus:            jest.fn().mockResolvedValue({ checked_in: 2, checked_out: 1, pending: 3 }),
  createPass:                       jest.fn().mockResolvedValue(mockPass),
  findAllPasses:                    jest.fn().mockResolvedValue(mockPaginated([mockPass])),
  findPassById:                     jest.fn().mockResolvedValue(mockPass),
  findPassByQrToken:                jest.fn().mockResolvedValue(mockPass),
  deactivatePass:                   jest.fn().mockResolvedValue({ ...mockPass, is_active: false }),
  updatePassById:                   jest.fn().mockResolvedValue(mockPass),
  findDuplicateActivePass:          jest.fn().mockResolvedValue(null),
  createInvite:                     jest.fn().mockResolvedValue(mockInvite),
  findAllInvites:                   jest.fn().mockResolvedValue(mockPaginated([mockInvite])),
  findInviteById:                   jest.fn().mockResolvedValue(mockInvite),
  updateInviteStatus:               jest.fn().mockResolvedValue({ ...mockInvite, status: "REVOKED" }),
  findActiveInviteByMobileAndDate:  jest.fn().mockResolvedValue(null),
  createDelivery:                   jest.fn().mockResolvedValue(mockDelivery),
  findAllDeliveries:                jest.fn().mockResolvedValue(mockPaginated([mockDelivery])),
  findDeliveryById:                 jest.fn().mockResolvedValue(mockDelivery),
  markDelivered:                    jest.fn().mockResolvedValue({ ...mockDelivery, status: "DELIVERED" }),
  createSosAlert:                   jest.fn().mockResolvedValue(mockAlert),
  findAllSosAlerts:                 jest.fn().mockResolvedValue(mockPaginated([mockAlert])),
  findSosAlertById:                 jest.fn().mockResolvedValue(mockAlert),
  updateSosAlertStatus:             jest.fn().mockResolvedValue({ ...mockAlert, status: "RESOLVED" }),
  getVisitorCounts:                 jest.fn().mockResolvedValue({ today_visitor_count: 5, active_visitors: 2, pending_visitors: 1, checked_out_today: 2, delivery_pending_count: 1, active_sos_count: 0 }),
  findRecentVisitors:               jest.fn().mockResolvedValue([mockVisitor]),
  findRecentDeliveries:             jest.fn().mockResolvedValue([mockDelivery]),
  findActiveAlerts:                 jest.fn().mockResolvedValue([])
});

module.exports = visitorsRepoMock;
module.exports.mockVisitor = mockVisitor;
module.exports.mockPass = mockPass;
module.exports.mockInvite = mockInvite;
module.exports.mockDelivery = mockDelivery;
module.exports.mockAlert = mockAlert;
module.exports.mockPaginated = mockPaginated;
