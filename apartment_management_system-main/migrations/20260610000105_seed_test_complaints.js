<<<<<<< HEAD

=======
>>>>>>> 606d2d9fe74aa2ad55afe1608920a6b0bc419ced
exports.up = async knex => {
  // Check if complaints table already has data
  const complaintCount = await knex('complaints').count('*').first();
  
  if (complaintCount && Object.values(complaintCount)[0] > 0) {
    console.log('Complaints table already has data, skipping seed');
    return;
  }

  // Check if we have societies and units first
  const societies = await knex('societies').limit(1).select('*');
  const units = await knex('units').limit(5).select('*');
  const residents = await knex('residents').limit(5).select('*');
  const categories = await knex('complaint_categories').limit(5).select('*');

  if (!societies.length || !units.length || !residents.length || !categories.length) {
    console.log('Missing base data (societies, units, residents, or categories). Skipping complaint seed.');
    return;
  }

  const societyId = societies[0].society_id;
  const testComplaints = [];
  const now = new Date();

  // Create test complaints for each category
  for (let i = 0; i < Math.min(categories.length, 5); i++) {
    const category = categories[i];
    const unit = units[i % units.length];
    const resident = residents[i % residents.length];
    
    const createdDate = new Date(now);
    createdDate.setDate(createdDate.getDate() - i); // Vary dates
    
    testComplaints.push({
      society_id: societyId,
      unit_id: unit.unit_id,
      raised_by: resident.resident_id,
      cat_id: category.id,
      ticket_number: `CMP/2026/${String(i + 1).padStart(4, '0')}`,
      title: `${category.category_name} - Test Complaint ${i + 1}`,
      description: `This is a test complaint for the ${category.category_name} category. It was created for demonstration purposes.`,
      priority: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'][i % 4],
      status: ['OPEN', 'ASSIGNED', 'IN_PROGRESS'][i % 3],
      sla_hours: category.sla_hours || 48,
      sla_breach: false,
      escalation_count: 0,
      is_active: true,
      created_at: createdDate.toISOString(),
      updated_at: createdDate.toISOString(),
    });
  }

  // Insert test complaints
  if (testComplaints.length > 0) {
    await knex('complaints').insert(testComplaints);
    console.log(`Inserted ${testComplaints.length} test complaints`);
  }
};

exports.down = knex => {
  // For down migration, we don't delete complaints as it's data, not schema
  // You can manually clean up test data if needed
  return Promise.resolve();
};