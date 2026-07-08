module.exports = {
  // Categories
  postCreateCategory:        require('./createCategory'),
  getAllCategories:           require('./listCategories'),
  putUpdateCategory:         require('./updateCategory'),
  // Complaints
  postCreateComplaint:       require('./createComplaint'),
  getAllComplaints:           require('./listComplaints'),
  getComplaintById:          require('./getComplaintById'),
  putAssignComplaint:        require('./assignComplaint'),
  putUpdateComplaintStatus:  require('./updateComplaintStatus'),
  postSubmitRating:          require('./submitRating'),
  getComplaintsDashboard:    require('./getDashboard'),
  postAddMedia:              require('./addMedia')
};
