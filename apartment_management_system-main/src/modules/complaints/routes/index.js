const schemas  = require('../schemas');
const handlers = require('../handlers');

module.exports = async fastify => {
  const DEFAULT_SLA_PRIORITIES = [
    { priority: 'CRITICAL', hours: 4 },
    { priority: 'HIGH',     hours: 20 },
    { priority: 'MEDIUM',   hours: 48 },
    { priority: 'LOW',      hours: 60 },
  ];

  async function ensureSlaPrioritiesTable(knex) {
    const exists = await knex.schema.hasTable('complaint_sla_priorities');
    if (exists) return true;

    await knex.schema.createTable('complaint_sla_priorities', table => {
      table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
      table.integer('society_id').notNullable();
      table.string('priority', 50).notNullable();
      table.integer('hours').notNullable().defaultTo(48);
      table.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
      table.timestamp('updated_at').notNullable().defaultTo(knex.fn.now());
      table.unique(['society_id', 'priority']);
      table.index('society_id');
    });

    fastify.log.info('Created complaint_sla_priorities table at runtime');
    return true;
  }

  // ── COMPLAINT CATEGORIES ─────────────────────────────────────────────────
  fastify.route({ method: 'POST', url: '/complaint-categories',     schema: schemas.postCreateCategory,       handler: handlers.createCategory(fastify) });
  fastify.route({ method: 'GET',  url: '/complaint-categories',     schema: schemas.getAllCategories,          handler: handlers.listCategories(fastify) });
  fastify.route({ method: 'PUT',    url: '/complaint-categories/:id', schema: schemas.putUpdateCategory,  handler: handlers.updateCategory(fastify) });
  fastify.route({
    method: 'DELETE',
    url: '/complaint-categories/:id',
    schema: { params: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] } },
    handler: async (request, reply) => {
      const knex = await fastify.knex;
      // Check for active complaints using this category
      const activeCount = await knex('complaints')
        .where({ cat_id: request.params.id, is_active: true })
        .countDistinct('id as cnt')
        .first();
      
      if (activeCount?.cnt && Number(activeCount.cnt) > 0) {
        return reply.status(400).send({
          error: `Cannot delete category — ${Number(activeCount.cnt)} active complaint(s) use this category`
        });
      }
      
      await knex('complaint_categories').where({ id: request.params.id }).delete();
      return reply.send({ success: true });
    }
  });

  // ── COMPLAINTS ───────────────────────────────────────────────────────────

  // Ensure image_url column exists (idempotent, runs once on server start)
  fastify.addHook('onReady', async () => {
    try {
      const knex = await fastify.knex;
      const hasCol = await knex.schema.hasColumn('complaints', 'image_url');
      if (!hasCol) {
        await knex.schema.table('complaints', t => t.text('image_url').nullable());
        fastify.log.info('complaints.image_url column added');
      }
    } catch (err) {
      fastify.log.warn('image_url migration check failed: ' + err.message);
    }
  });

  // Upload image to GCS — returns { url } — call BEFORE creating complaint
  fastify.route({
    method: 'POST',
    url: '/complaints/upload-image',
    schema: {
      response: {
        200: { type: 'object', properties: { url: { type: 'string' } } },
      },
    },
    handler: async (request, reply) => {
      if (!fastify.cloudBucket) {
        return reply.code(503).send({ error: 'Image upload not configured on this server' });
      }

      const data = await request.file();
      if (!data) return reply.code(400).send({ error: 'No file received' });

      const { filename, mimetype, file } = data;
      const allowed = ['image/jpeg', 'image/png', 'image/webp'];
      if (!allowed.includes(mimetype)) {
        // drain the stream to avoid memory leaks
        for await (const _ of file) { /* drain */ }
        return reply.code(400).send({ error: 'Only JPEG, PNG, or WEBP images allowed' });
      }

      const chunks = [];
      for await (const chunk of file) chunks.push(chunk);
      const buffer = Buffer.concat(chunks);

      const ext = (filename.split('.').pop() ?? 'jpg').toLowerCase();
      const destFileName = `complaints/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

      let url;
      try {
        url = await fastify.cloudBucket.uploadFile(buffer, destFileName, mimetype);
      } catch (gcsErr) {
        fastify.log.error({ err: gcsErr }, 'GCS upload failed');
        return reply.code(503).send({ error: 'Image upload failed — storage service unavailable' });
      }

      return reply.send({ url });
    },
  });

  fastify.route({ method: 'GET',  url: '/complaints/dashboard',     schema: schemas.getComplaintsDashboard,   handler: handlers.getDashboard(fastify) });
  fastify.route({ method: 'POST', url: '/complaints',               schema: schemas.postCreateComplaint,      handler: handlers.createComplaint(fastify) });
  fastify.route({ method: 'GET',  url: '/complaints',               schema: schemas.getAllComplaints,          handler: handlers.listComplaints(fastify) });
  fastify.route({ method: 'GET',  url: '/complaints/:id',           schema: schemas.getComplaintById,         handler: handlers.getComplaintById(fastify) });
  fastify.route({ method: 'PUT',  url: '/complaints/:id/assign',    schema: schemas.putAssignComplaint,       handler: handlers.assignComplaint(fastify) });
  fastify.route({ method: 'PUT',  url: '/complaints/:id/status',    schema: schemas.putUpdateComplaintStatus, handler: handlers.updateComplaintStatus(fastify) });
  fastify.route({ method: 'POST', url: '/complaints/:id/rating',    schema: schemas.postSubmitRating,         handler: handlers.submitRating(fastify) });
  fastify.route({ method: 'POST', url: '/complaints/:id/media',     schema: schemas.postAddMedia,             handler: handlers.addMedia(fastify) });
  fastify.route({
    method: 'GET',
    url: '/complaints/heatmap',
    schema: {
      querystring: {
        type: 'object',
        additionalProperties: true,
        properties: { society_id: { type: 'integer' } }
      }
    },
    handler: async (request, reply) => {
      const knex = await fastify.knex;
      const sid = request.query.society_id || request.user?.society_id;

      const rows = await knex('complaints as c')
        .leftJoin('units as u', 'c.unit_id', 'u.unit_id')
        .leftJoin('blocks as b', 'u.block_id', 'b.block_id')
        .leftJoin('complaint_categories as cc', 'c.cat_id', 'cc.id')
        .leftJoin('residents as r', 'c.raised_by', 'r.resident_id')
        .where(function () {
          if (sid) this.where('c.society_id', sid);
          this.where(function () {
            this.where('c.is_active', true).orWhereNull('c.is_active');
          });
          // HEATMAP: exclude RESOLVED and CLOSED — only show active complaints
          this.whereRaw(`UPPER(c.status) NOT IN ('RESOLVED','CLOSED')`);
        })
        .select(
          'c.id',
          'c.ticket_number',
          'c.title',
          'c.description',
          'c.created_at',
          'c.unit_id',
          'c.assigned_to',
          knex.raw(`UPPER(c.status) as status`),
          knex.raw(`UPPER(c.priority) as priority`),
          'u.unit_number',
          'b.block_name',
          knex.raw(`COALESCE(CAST(u.floor_number AS text), '1') as floor`),
          'cc.category_name',
          knex.raw(`COALESCE(NULLIF(r.full_name, ''), 'Unknown') AS raised_by_name`),
          knex.raw(`r.mobile_primary AS raised_by_mobile`),
          knex.raw(`
            (SELECT json_agg(json_build_object(
              'url', cm.file_url,
              'type', cm.file_type,
              'name', cm.file_name
            ))
            FROM complaint_media cm
            WHERE cm.complaint_id = c.id
            LIMIT 5) as media
          `)
        )
        .orderBy('c.created_at', 'desc')
        .catch(async (err) => {
          fastify.log.warn('Heatmap query failed, retrying without media: ' + err.message);
          return knex('complaints as c')
            .leftJoin('units as u', 'c.unit_id', 'u.unit_id')
            .leftJoin('blocks as b', 'u.block_id', 'b.block_id')
            .leftJoin('complaint_categories as cc', 'c.cat_id', 'cc.id')
            .leftJoin('residents as r', 'c.raised_by', 'r.resident_id')
            .where(function () {
              if (sid) this.where('c.society_id', sid);
              this.where(function () {
                this.where('c.is_active', true).orWhereNull('c.is_active');
              });
              this.whereRaw(`UPPER(c.status) NOT IN ('RESOLVED','CLOSED')`);
            })
            .select(
              'c.id', 'c.ticket_number', 'c.title', 'c.description',
              'c.created_at', 'c.unit_id', 'c.assigned_to',
              knex.raw(`UPPER(c.status) as status`),
              knex.raw(`UPPER(c.priority) as priority`),
              'u.unit_number', 'b.block_name',
              knex.raw(`COALESCE(CAST(u.floor_number AS text), '1') as floor`),
              'cc.category_name',
              knex.raw(`COALESCE(NULLIF(r.full_name, ''), 'Unknown') AS raised_by_name`),
              knex.raw(`r.mobile_primary AS raised_by_mobile`),
              knex.raw(`NULL as media`)
            )
            .orderBy('c.created_at', 'desc');
        });

      return reply.send({ data: rows });
    }
  });

  fastify.route({
    method: 'GET',
    url: '/complaints/escalation-queue',
    schema: {
      querystring: {
        type: 'object',
        additionalProperties: true,
        properties: {
          society_id: { type: 'integer' },
          level:      { type: 'string'  },
          page:       { type: 'integer', default: 1 },
          page_size:  { type: 'integer', default: 50 },
        }
      }
    },
    handler: async (request, reply) => {
      const knex = await fastify.knex;
      const sid  = request.user?.society_id ?? request.query.society_id;
      const { level, page = 1, page_size = 50 } = request.query;
      const offset = (page - 1) * page_size;

      const base = knex('complaints as c')
        .leftJoin('units as u',                'c.unit_id',    'u.unit_id')
        .leftJoin('blocks as b',               'u.block_id',   'b.block_id')
        .leftJoin('complaint_categories as cc', 'c.cat_id',     'cc.id')
        .leftJoin('residents as r',            'c.raised_by',  'r.resident_id')
        .leftJoin('staff as s',                'c.assigned_to','s.id')
        .where(function () {
          if (sid) this.where('c.society_id', sid);
          this.where(function () {
            this.where('c.is_active', true).orWhereNull('c.is_active');
          });
          this.whereRaw(`UPPER(c.status) NOT IN ('RESOLVED','CLOSED')`);
          this.whereRaw(`
            cc.escalation_hours IS NOT NULL
            AND c.created_at + (cc.escalation_hours || ' hours')::interval < NOW()
          `);
        });

      if (level === '1') {
        base.whereRaw(`
          EXTRACT(EPOCH FROM (NOW() - c.created_at))/3600
            >= cc.escalation_hours
          AND EXTRACT(EPOCH FROM (NOW() - c.created_at))/3600
            < cc.escalation_hours + 24
        `);
      } else if (level === '2') {
        base.whereRaw(`
          EXTRACT(EPOCH FROM (NOW() - c.created_at))/3600
            >= cc.escalation_hours + 24
          AND EXTRACT(EPOCH FROM (NOW() - c.created_at))/3600
            < cc.escalation_hours + 48
        `);
      } else if (level === '3') {
        base.whereRaw(`
          EXTRACT(EPOCH FROM (NOW() - c.created_at))/3600
            >= cc.escalation_hours + 48
        `);
      }

      const [{ total }] = await base.clone().count('c.id as total');

      const rows = await base
        .select(
          'c.id',
          'c.ticket_number',
          'c.title',
          'c.description',
          'c.complaint_type',
          'c.created_at',
          'c.assigned_at',
          knex.raw(`UPPER(c.status)   AS status`),
          knex.raw(`UPPER(c.priority) AS priority`),
          'u.unit_number',
          'b.block_name',
          'cc.category_name',
          'cc.escalation_hours',
          'cc.sla_hours',
          knex.raw(`
            ROUND(
              EXTRACT(EPOCH FROM (NOW() - c.created_at)) / 3600
            )::int AS hours_elapsed
          `),
          knex.raw(`
            ROUND(
              EXTRACT(EPOCH FROM (NOW() - c.created_at)) / 3600
              - cc.escalation_hours
            )::int AS hours_overdue
          `),
          knex.raw(`
            CASE
              WHEN EXTRACT(EPOCH FROM (NOW() - c.created_at))/3600
                   >= cc.escalation_hours + 48 THEN 3
              WHEN EXTRACT(EPOCH FROM (NOW() - c.created_at))/3600
                   >= cc.escalation_hours + 24 THEN 2
              ELSE 1
            END AS escalation_level
          `),
          knex.raw(`
            COALESCE(r.full_name, 'Unknown') AS raised_by_name
          `),
          knex.raw(`
            COALESCE(r.mobile_primary, r.mobile_secondary, 'Unknown') AS raised_by_mobile
          `),
          knex.raw(`
            COALESCE(s.name, 'Unassigned') AS assigned_to_name
          `),
          knex.raw(`s.mobile AS staff_mobile`),
          knex.raw(`s.role   AS staff_role`)
        )
        .orderBy('hours_overdue', 'desc')
        .limit(page_size)
        .offset(offset);

      return reply.send({
        data:       rows,
        total:      Number(total),
        page:       Number(page),
        page_size:  Number(page_size),
        total_pages: Math.ceil(Number(total) / page_size),
      });
    }
  });

  fastify.route({
    method: 'GET',
    url: '/complaints/residents-by-unit',
    schema: {
      querystring: {
        type: 'object',
        additionalProperties: true,
        properties: {
          society_id: { type: 'integer' },
          unit_id:    { type: 'string'  },
        }
      }
    },
    handler: async (request, reply) => {
      const knex = await fastify.knex;
      const sid = request.user?.society_id ?? request.query.society_id;
      const unitId = request.query.unit_id;

      if (!sid) {
        return reply.code(400).send({ error: 'society_id is required' });
      }

      const rows = await knex('residents as r')
        .join('units as u', function () {
          this.on('r.unit_id', '=', 'u.unit_id')
              .on('u.society_id', '=', sid);
        })
        .where('r.society_id', sid)
        .where(function () {
          this.where('r.is_active', true).orWhereNull('r.is_active');
        })
        .where(function () {
          if (unitId) this.where('r.unit_id', unitId);
        })
        .select(
          knex.raw('r.resident_id::text AS id'),
          'r.full_name',
          'r.mobile_primary AS mobile',
          'r.mobile_primary',
          'r.resident_type',
          'r.is_active',
          'r.deleted_at',
          'r.move_out_date',
          'r.unit_id',
          'u.unit_number',
          'u.society_id as unit_society_id',
          'r.society_id as resident_society_id'
        )
        .orderBy('r.full_name', 'asc');

      const safe = rows.filter(
        (r) =>
          String(r.resident_society_id) === String(sid) &&
          String(r.unit_society_id) === String(sid)
      );

      fastify.log.info(
        `residents-by-unit: society=${sid} unit=${unitId} found=${safe.length}`
      );

      return reply.send({ data: safe });
    }
  });

  fastify.route({
    method: 'GET',
    url: '/complaints/sla-monitoring',
    schema: {
      querystring: {
        type: 'object',
        additionalProperties: true,
        properties: {
          society_id: { type: 'integer' },
          page:       { type: 'integer', default: 1 },
          page_size:  { type: 'integer', default: 50 }
        }
      }
    },
    handler: async (request, reply) => {
      const knex = await fastify.knex;
      const sid = request.query.society_id || request.user?.society_id;
      const page = Number(request.query.page || 1);
      const pageSize = Number(request.query.page_size || 99999);
      const offset = (page - 1) * pageSize;

      const slaBreachJob = require('../jobs/slaBreachJob');
      await slaBreachJob(fastify);

      const rows = await knex('complaints as c')
        .leftJoin('units as u', 'c.unit_id', 'u.unit_id')
        .leftJoin('blocks as b', 'u.block_id', 'b.block_id')
        .leftJoin('complaint_categories as cc', 'c.cat_id', 'cc.id')
        .leftJoin('staff as s', 'c.assigned_to', 's.id')
        .where(function () {
          if (sid) this.where('c.society_id', sid);
          this.where(function () {
            this.where('c.is_active', true).orWhereNull('c.is_active');
          });
          if (request.query.status) {
            this.whereRaw(`LOWER(c.status) = ?`, [request.query.status.toLowerCase()]);
          }
          if (request.query.priority) {
            this.whereRaw(`LOWER(c.priority) = ?`, [request.query.priority.toLowerCase()]);
          }
          if (request.query.cat_id) {
            this.where('c.cat_id', request.query.cat_id);
          }
          if (request.query.unit_number) {
            this.whereRaw(`LOWER(u.unit_number) LIKE ?`, [`%${String(request.query.unit_number).toLowerCase()}%`]);
          }
          if (request.query.search) {
            const s = String(request.query.search).toLowerCase();
            this.where(function () {
              this.whereRaw(`LOWER(c.title) LIKE ?`, [`%${s}%`])
                .orWhereRaw(`LOWER(c.ticket_number) LIKE ?`, [`%${s}%`])
                .orWhereRaw(`LOWER(cc.category_name) LIKE ?`, [`%${s}%`])
                .orWhereRaw(`LOWER(u.unit_number) LIKE ?`, [`%${s}%`])
                .orWhereRaw(`LOWER(b.block_name) LIKE ?`, [`%${s}%`]);
            });
          }
        })
        .select(
          'c.id',
          'c.ticket_number',
          'c.title',
          knex.raw(`UPPER(c.status) as status`),
          knex.raw(`UPPER(c.priority) as priority`),
          'c.created_at',
          'c.resolved_at',
          'c.sla_hours',
          'c.sla_breach',
          knex.raw(`
            c.created_at + (COALESCE(c.sla_hours, cc.sla_hours, 48)
            || ' hours')::interval AS sla_due
          `),
          knex.raw(`
            CASE
              WHEN LOWER(c.status) IN ('resolved','closed')
                THEN NULL
              ELSE EXTRACT(EPOCH FROM (
                NOW() - (c.created_at + (
                  COALESCE(c.sla_hours, cc.sla_hours, 48) || ' hours'
                )::interval)
              )) / 3600
            END AS hours_overdue
          `),
          knex.raw(`
            EXTRACT(EPOCH FROM (
              COALESCE(c.resolved_at, NOW()) - c.created_at
            )) / 3600 AS hours_elapsed
          `),
          'cc.category_name',
          'cc.sla_hours as category_sla_hours',
          'u.unit_number',
          'b.block_name',
          knex.raw(`COALESCE(s.name, 'Unassigned') AS assigned_to_name`)
        )
        .orderByRaw(`
          CASE WHEN c.sla_breach = true THEN 0 ELSE 1 END,
          sla_due ASC
        `)
        .limit(pageSize)
        .offset(offset);

      const totalResult = await knex('complaints as c')
        .where(function () {
          if (sid) this.where('c.society_id', sid);
          this.where(function () {
            this.where('c.is_active', true).orWhereNull('c.is_active');
          });
        })
        .count('c.id as total')
        .first();

      const breachedResult = await knex('complaints')
        .where(function () {
          if (sid) this.where('society_id', sid);
          this.where(function () {
            this.where('is_active', true).orWhereNull('is_active');
          });
        })
        .where('sla_breach', true)
        .count('id as total')
        .first();

      return reply.send({
        data: rows,
        meta: {
          total: Number(totalResult?.total ?? 0),
          breached_count: Number(breachedResult?.total ?? 0),
          page,
          page_size: pageSize,
        },
      });
    }
  });

  fastify.route({
    method: 'GET',
    url: '/complaints/by-floor',
    schema: {
      querystring: {
        type: 'object',
        additionalProperties: true,
        properties: {
          society_id: { type: 'integer' },
          block_name:  { type: 'string' },
          floor:       { type: 'string' }
        }
      }
    },
    handler: async (request, reply) => {
      const knex = await fastify.knex;
      const sid = request.query.society_id || request.user?.society_id;
      const { block_name, floor } = request.query;

      const rows = await knex('complaints as c')
        .leftJoin('units as u', 'c.unit_id', 'u.unit_id')
        .leftJoin('blocks as b', 'u.block_id', 'b.block_id')
        .leftJoin('complaint_categories as cc', 'c.cat_id', 'cc.id')
        .leftJoin('residents as r', 'c.raised_by', 'r.resident_id')
        .leftJoin('staff as s', 'c.assigned_to', 's.id')
        .where(function () {
          if (sid) this.where('c.society_id', sid);
          this.where(function () {
            this.where('c.is_active', true).orWhereNull('c.is_active');
          });
          if (block_name) this.where('b.block_name', block_name);
          if (floor) this.whereRaw(
            `CAST(u.floor_number AS text) = ?`,
            [floor]
          );
        })
        .select(
          'c.id', 'c.ticket_number', 'c.title', 'c.description', 'c.created_at',
          knex.raw(`UPPER(c.status) as status`),
          knex.raw(`UPPER(c.priority) as priority`),
          'u.unit_number', 'b.block_name',
          knex.raw(`COALESCE(CAST(u.floor_number AS text), '1') as floor`),
          'cc.category_name',
          knex.raw(`COALESCE(NULLIF(r.full_name, ''), 'Unknown') AS raised_by_name`),
          knex.raw(`r.mobile_primary AS raised_by_mobile`),
          knex.raw(`COALESCE(s.name, 'Unassigned') AS assigned_to_name`)
        )
        .orderBy('c.created_at', 'desc');

      return reply.send({ data: rows });
    }
  });

  // ── STAFF PERFORMANCE ─────────────────────────────────────────────────────
  fastify.route({
    method: 'GET',
    url: '/complaints/staff-performance',
    schema: {
      querystring: {
        type: 'object',
        additionalProperties: true,
        properties: { society_id: { type: 'integer' } }
      }
    },
    handler: async (request, reply) => {
      const knex = await fastify.knex;
      const sid  = request.user?.society_id ?? request.query.society_id;

      const staffStats = await knex('staff as s')
        .where(function () {
          if (sid) this.where('s.society_id', sid);
          this.where(function () { this.where('s.is_active', true).orWhereNull('s.is_active'); });
        })
        .leftJoin('complaints as c', function () {
          this.on('c.assigned_to', '=', 's.id');
          if (sid) this.andOn('c.society_id', '=', knex.raw('?', [sid]));
        })
        .select(
          's.id', 's.name', 's.role', 's.mobile',
          knex.raw(`COUNT(c.id) as total_assigned`),
          knex.raw(`
            COUNT(CASE WHEN LOWER(c.status) IN ('resolved','closed') THEN 1 END) as total_resolved
          `),
          knex.raw(`
            COUNT(CASE WHEN LOWER(c.status) IN ('open','assigned','in_progress') THEN 1 END) as total_pending
          `),
          knex.raw(`
            COUNT(CASE WHEN LOWER(c.status) = 'in_progress' THEN 1 END) as total_in_progress
          `),
          knex.raw(`
            ROUND(
              AVG(
                CASE WHEN c.resolved_at IS NOT NULL AND c.created_at IS NOT NULL
                THEN EXTRACT(EPOCH FROM (c.resolved_at - c.created_at)) / 3600 END
              )::numeric, 1
            ) as avg_resolution_hours
          `),
          knex.raw(`
            COUNT(CASE WHEN LOWER(c.status) IN ('resolved','closed') AND (c.sla_breach = false OR c.sla_breach IS NULL) THEN 1 END) as resolved_within_sla
          `)
        )
        .groupBy('s.id', 's.name', 's.role', 's.mobile')
        .orderBy('total_resolved', 'desc');

      const staffIds = staffStats.map(s => s.id);
      let recentComplaints = [];
      if (staffIds.length > 0) {
        recentComplaints = await knex('complaints as c')
          .leftJoin('complaint_categories as cc', 'c.cat_id', 'cc.id')
          .leftJoin('units as u', 'c.unit_id', 'u.unit_id')
          .whereIn('c.assigned_to', staffIds)
          .where(function () { if (sid) this.where('c.society_id', sid); })
          .select(
            'c.id', 'c.assigned_to', 'c.ticket_number', 'c.title',
            knex.raw(`UPPER(c.status) as status`),
            knex.raw(`UPPER(c.priority) as priority`),
            'c.created_at', 'c.resolved_at', 'c.sla_breach', 'cc.category_name', 'u.unit_number'
          )
          .orderBy('c.created_at', 'desc');
      }

      const result = staffStats.map(staff => ({
        ...staff,
        total_assigned:      Number(staff.total_assigned      ?? 0),
        total_resolved:      Number(staff.total_resolved      ?? 0),
        total_pending:       Number(staff.total_pending       ?? 0),
        total_in_progress:   Number(staff.total_in_progress   ?? 0),
        avg_resolution_hours: staff.avg_resolution_hours ? Number(staff.avg_resolution_hours) : null,
        resolved_within_sla: Number(staff.resolved_within_sla ?? 0),
        sla_compliance_pct:  Number(staff.total_resolved) > 0 ? Math.round((Number(staff.resolved_within_sla) / Number(staff.total_resolved)) * 100) : null,
        complaints: recentComplaints.filter(c => String(c.assigned_to) === String(staff.id))
      }));

      return reply.send({ data: result });
    }
  });

  // ── REPEAT COMPLAINTS ────────────────────────────────────────────────────
  fastify.route({
    method: 'GET',
    url: '/complaints/repeat-complaints',
    schema: {
      querystring: {
        type: 'object',
        additionalProperties: true,
        properties: { society_id: { type: 'integer' } }
      }
    },
    handler: async (request, reply) => {
      const knex = await fastify.knex;
      const sid  = request.user?.society_id ?? request.query.society_id;

      const repeatGroups = await knex('complaints as c')
        .leftJoin('units as u', 'c.unit_id', 'u.unit_id')
        .leftJoin('blocks as b', 'u.block_id', 'b.block_id')
        .leftJoin('complaint_categories as cc','c.cat_id', 'cc.id')
        .where(function () { if (sid) this.where('c.society_id', sid); this.where(function () { this.where('c.is_active', true).orWhereNull('c.is_active'); }); })
        .select(
          'c.unit_id', 'u.unit_number', 'b.block_name', 'c.cat_id', 'cc.category_name',
          knex.raw(`COUNT(c.id) as complaint_count`),
          knex.raw(`MAX(c.created_at) as last_complaint_at`),
          knex.raw(`MIN(c.created_at) as first_complaint_at`)
        )
        .groupBy('c.unit_id', 'u.unit_number', 'b.block_name', 'c.cat_id', 'cc.category_name')
        .havingRaw('COUNT(c.id) > 1')
        .orderBy('complaint_count', 'desc');

      let allComplaints = [];
      if (repeatGroups.length > 0) {
        const unitIds = [...new Set(repeatGroups.map(g => g.unit_id))];
        const catIds  = [...new Set(repeatGroups.map(g => g.cat_id))];

        allComplaints = await knex('complaints as c')
          .whereIn('c.unit_id', unitIds)
          .whereIn('c.cat_id', catIds)
          .where(function () { if (sid) this.where('c.society_id', sid); })
          .select('c.id', 'c.unit_id', 'c.cat_id', 'c.ticket_number', 'c.title',
            knex.raw(`UPPER(c.status) as status`), knex.raw(`UPPER(c.priority) as priority`),
            'c.created_at', 'c.resolved_at', 'c.sla_breach')
          .orderBy('c.created_at', 'desc');
      }

      const result = repeatGroups.map(group => ({
        unit_id: group.unit_id,
        unit_number: group.unit_number ?? '—',
        block_name: group.block_name ?? '—',
        cat_id: group.cat_id,
        category_name: group.category_name ?? 'Unknown',
        complaint_count: Number(group.complaint_count),
        last_complaint_at: group.last_complaint_at,
        first_complaint_at: group.first_complaint_at,
        complaints: allComplaints
          .filter(c => c.unit_id === group.unit_id && String(c.cat_id) === String(group.cat_id))
          .map(({ unit_id, cat_id, ...rest }) => rest)
      }));

      return reply.send({ data: result, total: result.length });
    }
  });

  // ── SLA PRIORITIES ───────────────────────────────────────────────────────
  fastify.route({
    method: 'GET',
    url: '/complaint-sla-priorities',
    schema: { querystring: { type: 'object', properties: { society_id: { type: 'number' } } } },
    handler: async (request, reply) => {
      const knex = await fastify.knex;
      const sid = request.query.society_id || request.user?.society_id;
      let rows = [];

      if (await knex.schema.hasTable('complaint_sla_priorities')) {
        rows = await knex('complaint_sla_priorities')
          .where({ society_id: sid })
          .select('*');
      } else {
        fastify.log.warn('complaint_sla_priorities table missing, returning default priorities');
      }

      if (!rows.length) {
        rows = DEFAULT_SLA_PRIORITIES;
      }
      return reply.send({ data: rows });
    }
  });

  fastify.route({
    method: 'PUT',
    url: '/complaint-sla-priorities',
    schema: {
      body: {
        type: 'object',
        properties: {
          society_id: { type: 'number' },
          priorities: {
            type: 'array',
            items: { type: 'object', properties: { priority: { type: 'string' }, hours: { type: 'number' } }, required: ['priority', 'hours'] }
          }
        },
        required: ['priorities']
      }
    },
    handler: async (request, reply) => {
      const knex = await fastify.knex;
      const { society_id, priorities } = request.body;
      const sid = society_id || request.user?.society_id;

      await ensureSlaPrioritiesTable(knex);

      await knex.transaction(async trx => {
        for (const p of priorities) {
          await trx('complaint_sla_priorities')
            .insert({ society_id: sid, priority: p.priority, hours: p.hours, updated_at: new Date() })
            .onConflict(['society_id', 'priority'])
            .merge(['hours', 'updated_at']);
        }
      });

      return reply.send({ success: true });
    }
  });
};