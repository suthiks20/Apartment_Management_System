function importPreviewService(fastify) {
  return async ({ rows, society_id }) => {
    const knex = await fastify.knex;

    // Load all units for this society (with block name) in one query
    const units = await knex('units as u')
      .join('blocks as b', 'u.block_id', 'b.block_id')
      .where('u.society_id', society_id)
      .select('u.unit_id', 'u.unit_number', 'b.block_name');

    // Build a lookup: "BLOCK_NAME::UNIT_NUMBER" → unit_id
    const unitMap = {};
    for (const u of units) {
      unitMap[`${u.block_name}::${u.unit_number}`] = u.unit_id;
    }

    const valid = [];
    const invalid = [];

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const errors = [];

      if (!row.full_name || !String(row.full_name).trim()) errors.push('full_name is required');
      if (!row.mobile && !row.mobile_primary) errors.push('mobile is required');
      if (!row.resident_type || !['OWNER', 'TENANT'].includes(String(row.resident_type).toUpperCase())) {
        errors.push('resident_type must be OWNER or TENANT');
      }

      const rawBlock   = String(row.block_name  || '').trim();
      // Normalize "A Block" / "Block A" / "a block" → "A"
      const blockName  = rawBlock.replace(/\s+block$/i, '').replace(/^block\s+/i, '').trim() || rawBlock;
      const unitNumber = String(row.unit_number  || '').trim();
      const normalizedUnit = unitNumber.includes('-')
        ? unitNumber
        : `${blockName}-${unitNumber}`;

      const lookupKey = `${blockName}::${normalizedUnit}`;
      const unit_id = unitMap[lookupKey];

      if (!unit_id) errors.push(`unit not found: block="${blockName}", unit="${unitNumber}"`);

      if (errors.length > 0) {
        invalid.push({ ...row, _row: i + 1, _errors: errors });
      } else {
        valid.push({
          full_name:      String(row.full_name).trim(),
          mobile_primary: String(row.mobile || row.mobile_primary).trim(),
          email:          row.email ? String(row.email).trim() || null : null,
          unit_id,
          society_id,
          resident_type:  String(row.resident_type).toUpperCase(),
          move_in_date:   row.move_in_date  || null,
          move_out_date:  row.move_out_date || null,
          is_active:      row.is_active === 'false' || row.is_active === false ? false : true,
          _row: i + 1,
          _block_name:  rawBlock,
          _unit_number: unitNumber,
        });
      }
    }

    return { total: rows.length, valid, invalid };
  };
}

module.exports = importPreviewService;
