module.exports = {
  // Categories
  createCategory:        require('./createCategory'),
  listCategories:        require('./listCategories'),
  updateCategory:        require('./updateCategory'),
  // Complaints
  createComplaint:       require('./createComplaint'),
  listComplaints:        require('./listComplaints'),
  getComplaintById:      require('./getComplaintById'),
  assignComplaint:       require('./assignComplaint'),
  updateComplaintStatus: require('./updateComplaintStatus'),
  submitRating:          require('./submitRating'),
  getDashboard:          require('./getDashboard'),
  addMedia:              require('./addMedia')
};
