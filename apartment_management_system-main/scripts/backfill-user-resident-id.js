/**
 * Backfill users.resident_id for existing OWNER/TENANT/RESIDENT accounts.
 *
 * WHY THIS EXISTS
 * Migration 20260630000001_alter_users_add_resident_id.js only added the nullable
 * `resident_id` column + index — it never backfilled existing rows. Every user account
 * created before that migration ran has resident_id = NULL, which makes
 * GET /dashboard/resident-view 404 with "No resident profile linked to this account"
 * for every existing owner/tenant, even though their resident record exists.
 *
 * MATCHING STRATEGY (documented, not silent)
 * For each user with role in RESIDENT_ROLES and resident_id IS NULL:
 *   1. Try an exact, case-insensitive match on email within the same society_id.
 *   2. If no email match, try an exact match on mobile within the same society_id.
 *   3. If more than one residents row matches, SKIP and log it as ambiguous —
 *      never guess when there's more than one candidate.
 *   4. If no match at all, SKIP and log it — this is either a staff/admin account
 *      that happens to have a resident-like role, or genuinely orphaned data that
 *      needs a human to look at.
 *
 * SAFETY
 * Dry-run by default. Prints exactly what it would change and why, but does not
 * write anything unless you pass --commit. Always run without --commit first and
 * review the output before re-running with --commit.
 *
 * USAGE
 *   node scripts/backfill-user-resident-id.js            # dry run, prints report
 *   node scripts/backfill-user-resident-id.js --commit    # actually writes resident_id
 *
 * This was NOT run against production as part of this change — it must be reviewed
 * and run deliberately against a real database by someone who can inspect the
 * "ambiguous"/"no match" output first.
 */
'use strict';

const knex = require('knex')(require('../config/knexConfig'));

// ASSUMPTION: these are the role names that represent a resident-owned account.
// The `roles` table has no role_type/category column (see createRoleUser.js comment),
// so custom roles created via Roles & Permissions can't be reliably detected here —
// this list only covers the built-in `users.role` values used at signup/import time.
const RESIDENT_ROLES = ['RESIDENT', 'OWNER', 'TENANT'];

async function main() {
  const commit = process.argv.includes('--commit');

  const candidates = await knex('users')
    .select('id', 'full_name', 'email', 'mobile', 'society_id', 'role')
    .whereIn('role', RESIDENT_ROLES)
    .whereNull('resident_id')
    .whereNull('deleted_at');

  console.log(`[backfill] ${candidates.length} user(s) with role in [${RESIDENT_ROLES.join(', ')}] and no resident_id linked.`);
  console.log(`[backfill] Mode: ${commit ? 'COMMIT (will write changes)' : 'DRY RUN (no changes will be written)'}`);

  let matched = 0;
  let ambiguous = 0;
  let noMatch = 0;

  for (const user of candidates) {
    let residents = await knex('residents')
      .select(knex.raw('resident_id::text as resident_id'), 'full_name', 'email', 'mobile_primary')
      .where({ society_id: user.society_id })
      .whereRaw('LOWER(email) = LOWER(?)', [user.email])
      .whereNull('deleted_at');

    let matchedBy = 'email';

    if (residents.length === 0 && user.mobile) {
      residents = await knex('residents')
        .select(knex.raw('resident_id::text as resident_id'), 'full_name', 'email', 'mobile_primary')
        .where({ society_id: user.society_id, mobile_primary: user.mobile })
        .whereNull('deleted_at');
      matchedBy = 'mobile';
    }

    if (residents.length === 1) {
      const resident = residents[0];
      console.log(`[MATCH:${matchedBy}] user ${user.id} (${user.email}) -> resident ${resident.resident_id} (${resident.full_name})`);
      matched += 1;
      if (commit) {
        await knex('users').where({ id: user.id }).update({ resident_id: resident.resident_id });
      }
    } else if (residents.length > 1) {
      console.warn(`[AMBIGUOUS] user ${user.id} (${user.email}) matched ${residents.length} residents in society ${user.society_id} — skipped, needs manual review.`);
      ambiguous += 1;
    } else {
      console.warn(`[NO MATCH] user ${user.id} (${user.email}, role=${user.role}, society=${user.society_id}) — no residents row found by email or mobile. Skipped.`);
      noMatch += 1;
    }
  }

  console.log(`[backfill] Done. matched=${matched} ambiguous=${ambiguous} noMatch=${noMatch}${commit ? '' : ' (dry run — nothing written, re-run with --commit to apply)'}`);

  await knex.destroy();
}

main().catch((err) => {
  console.error('[backfill] Failed:', err);
  process.exit(1);
});
