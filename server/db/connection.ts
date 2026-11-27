import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface QueryResult<T = any> {
  rows: T[];
  rowCount?: number;
}

export interface DbClient {
  query<T = any>(text: string, params?: any[]): Promise<QueryResult<T>>;
  exec(text: string): Promise<void>;
  close(): Promise<void>;
}

let dbInstance: DbClient | null = null;

export async function getDb(): Promise<DbClient> {
  if (dbInstance) return dbInstance;

  const databaseUrl = process.env.DATABASE_URL;

  if (databaseUrl && !databaseUrl.startsWith('pglite:') && !databaseUrl.startsWith('file:')) {
    console.log('[DB] Connecting to external PostgreSQL database...');
    const { Pool } = await import('pg');
    const pool = new Pool({
      connectionString: databaseUrl,
      ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : undefined,
    });

    dbInstance = {
      async query<T = any>(text: string, params?: any[]): Promise<QueryResult<T>> {
        const res = await pool.query(text, params);
        return { rows: res.rows, rowCount: res.rowCount ?? res.rows.length };
      },
      async exec(text: string): Promise<void> {
        await pool.query(text);
      },
      async close() {
        await pool.end();
      }
    };
  } else {
    const dataDir = path.resolve(__dirname, '../../data/postgres');
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    } else {
      const staleFiles = ['postmaster.pid', '.s.PGSQL.5432.lock.out', '.s.PGSQL.5432.lock', 'postmaster.opts'];
      for (const sf of staleFiles) {
        const fp = path.join(dataDir, sf);
        if (fs.existsSync(fp)) {
          try {
            fs.unlinkSync(fp);
            console.log(`[DB] Cleaned up stale lock file: ${sf}`);
          } catch (e) { }
        }
      }
    }

    console.log(`[DB] Starting embedded PostgreSQL (PGlite) at: ${dataDir}`);
    const { PGlite } = await import('@electric-sql/pglite');
    let pglite: any;
    try {
      pglite = new PGlite(dataDir);
      await pglite.waitReady;
    } catch (firstErr) {
      console.warn('[DB] PGlite failed to load cluster. Recovering fresh database...', firstErr);
      try {
        const backupDir = path.resolve(__dirname, `../../data/postgres_corrupted_${Date.now()}`);
        if (fs.existsSync(dataDir)) {
          try {
            fs.renameSync(dataDir, backupDir);
          } catch {
            fs.rmSync(dataDir, { recursive: true, force: true });
          }
        }
      } catch (rmErr) {
        console.warn('[DB] Could not move corrupted directory:', rmErr);
      }
      fs.mkdirSync(dataDir, { recursive: true });
      pglite = new PGlite(dataDir);
      await pglite.waitReady;
      console.log('[DB] Fresh database initialized and recovered successfully.');
    }

    dbInstance = {
      async query<T = any>(text: string, params?: any[]): Promise<QueryResult<T>> {
        const res = await pglite.query<T>(text, params);
        return { rows: res.rows, rowCount: res.affectedRows ?? res.rows.length };
      },
      async exec(text: string): Promise<void> {
        await pglite.exec(text);
      },
      async close() {
        await pglite.close();
      }
    };
  }

  return dbInstance;
}

export async function initDb(): Promise<void> {
  const db = await getDb();
  const schemaPath = path.resolve(__dirname, './schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');

  console.log('[DB] Ensuring database schema...');
  await db.exec(schemaSql);

  // Run dynamic migrations for delivery_challans and challan_items
  const migrations = [
    `ALTER TABLE delivery_challans ADD COLUMN IF NOT EXISTS customer_phone VARCHAR(32) DEFAULT '';`,
    `ALTER TABLE delivery_challans ADD COLUMN IF NOT EXISTS total_amount NUMERIC(12,2) DEFAULT 0.00;`,
    `ALTER TABLE delivery_challans ADD COLUMN IF NOT EXISTS paid_amount NUMERIC(12,2) DEFAULT 0.00;`,
    `ALTER TABLE delivery_challans ADD COLUMN IF NOT EXISTS due_amount NUMERIC(12,2) DEFAULT 0.00;`,
    `ALTER TABLE delivery_challans ADD COLUMN IF NOT EXISTS payment_status VARCHAR(32) DEFAULT 'unpaid';`,
    `ALTER TABLE delivery_challans ADD COLUMN IF NOT EXISTS payment_method VARCHAR(32) DEFAULT '';`,
    `ALTER TABLE delivery_challans ADD COLUMN IF NOT EXISTS payment_date TIMESTAMP;`,
    `ALTER TABLE delivery_challans ADD COLUMN IF NOT EXISTS payment_notes TEXT DEFAULT '';`,
    `ALTER TABLE delivery_challans ADD COLUMN IF NOT EXISTS invoice_id VARCHAR(64) DEFAULT '';`,
    `ALTER TABLE challan_items ADD COLUMN IF NOT EXISTS unit_price NUMERIC(12,2) DEFAULT 0.00;`,
    `ALTER TABLE challan_items ADD COLUMN IF NOT EXISTS total NUMERIC(12,2) DEFAULT 0.00;`,
    `ALTER TABLE quotations ADD COLUMN IF NOT EXISTS customer_gstin VARCHAR(32) DEFAULT '';`,
    `ALTER TABLE quotations ADD COLUMN IF NOT EXISTS customer_address TEXT DEFAULT '';`,
    `ALTER TABLE customers ADD COLUMN IF NOT EXISTS customer_type VARCHAR(32) DEFAULT 'retailer';`,
    `ALTER TABLE customers ADD COLUMN IF NOT EXISTS credit_limit NUMERIC(12,2) DEFAULT 0.00;`,
    `ALTER TABLE customers ADD COLUMN IF NOT EXISTS closing_balance NUMERIC(12,2) DEFAULT 0.00;`,
    `ALTER TABLE customers ADD COLUMN IF NOT EXISTS opening_balance NUMERIC(12,2) DEFAULT 0.00;`,
    `ALTER TABLE products ADD COLUMN IF NOT EXISTS unit VARCHAR(32) DEFAULT 'PCS';`,
    `ALTER TABLE products ADD COLUMN IF NOT EXISTS image_url TEXT DEFAULT '';`,
    `ALTER TABLE delivery_challans ADD COLUMN IF NOT EXISTS approval_status VARCHAR(32) DEFAULT 'approved';`,
    `ALTER TABLE delivery_challans ADD COLUMN IF NOT EXISTS approved_by VARCHAR(64) DEFAULT '';`,
    `ALTER TABLE delivery_challans ADD COLUMN IF NOT EXISTS approved_at TIMESTAMP;`,
    `ALTER TABLE delivery_challans ADD COLUMN IF NOT EXISTS approval_reason TEXT DEFAULT '';`,
    `ALTER TABLE delivery_challans ADD COLUMN IF NOT EXISTS credit_limit_at_creation NUMERIC(12,2) DEFAULT 0.00;`,
    `ALTER TABLE delivery_challans ADD COLUMN IF NOT EXISTS credit_exceeded_amount NUMERIC(12,2) DEFAULT 0.00;`,
    `ALTER TABLE delivery_challans ADD COLUMN IF NOT EXISTS due_date DATE;`,
    `ALTER TABLE delivery_challans ADD COLUMN IF NOT EXISTS reminder_notes TEXT DEFAULT '';`,
    `ALTER TABLE products ADD COLUMN IF NOT EXISTS image_url TEXT DEFAULT '';`,
    `ALTER TABLE businesses ADD COLUMN IF NOT EXISTS is_taxable BOOLEAN DEFAULT false;`,
    `UPDATE businesses SET is_taxable = true WHERE id = 'grow-naturals';`,
    `ALTER TABLE products ADD COLUMN IF NOT EXISTS discount_pieces INTEGER DEFAULT 0;`,
    `ALTER TABLE products ADD COLUMN IF NOT EXISTS discount_percent NUMERIC(5,2) DEFAULT 0.00;`,
    `ALTER TABLE expenses ADD COLUMN IF NOT EXISTS image_url TEXT DEFAULT '';`,

    `CREATE TABLE IF NOT EXISTS inventory_losses (
      id VARCHAR(64) PRIMARY KEY,
      business_id VARCHAR(64) NOT NULL REFERENCES businesses(id),
      product_id VARCHAR(64) NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      quantity INTEGER NOT NULL,
      unit_cost NUMERIC(12,2) NOT NULL DEFAULT 0.00,
      unit_price NUMERIC(12,2) NOT NULL DEFAULT 0.00,
      loss_amount NUMERIC(12,2) NOT NULL DEFAULT 0.00,
      reason VARCHAR(64) NOT NULL,
      notes TEXT DEFAULT '',
      reported_by VARCHAR(64) DEFAULT '',
      damage_date DATE NOT NULL DEFAULT CURRENT_DATE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );`,
    `CREATE TABLE IF NOT EXISTS warehouse_stocks (
      id VARCHAR(64) PRIMARY KEY,
      business_id VARCHAR(64) NOT NULL REFERENCES businesses(id),
      product_id VARCHAR(64) NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      stock_quantity INTEGER NOT NULL DEFAULT 0,
      location_bin VARCHAR(64) DEFAULT '',
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT uq_warehouse_stock UNIQUE (business_id, product_id)
    );`,
    `CREATE TABLE IF NOT EXISTS warehouse_transactions (
      id VARCHAR(64) PRIMARY KEY,
      business_id VARCHAR(64) NOT NULL REFERENCES businesses(id),
      product_id VARCHAR(64) NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      type VARCHAR(32) NOT NULL,
      quantity INTEGER NOT NULL,
      previous_stock INTEGER NOT NULL,
      new_stock INTEGER NOT NULL,
      unit_price NUMERIC(12,2) DEFAULT 0.00,
      total_amount NUMERIC(12,2) DEFAULT 0.00,
      buyer_name VARCHAR(255) DEFAULT '',
      damage_reason VARCHAR(64) DEFAULT '',
      reference_no VARCHAR(64) DEFAULT '',
      notes TEXT DEFAULT '',
      performed_by VARCHAR(128) DEFAULT '',
      transaction_date DATE NOT NULL DEFAULT CURRENT_DATE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );`,
    `CREATE TABLE IF NOT EXISTS inventory_modules (
      id VARCHAR(64) PRIMARY KEY,
      business_id VARCHAR(64) NOT NULL REFERENCES businesses(id),
      name VARCHAR(128) NOT NULL,
      slug VARCHAR(64) NOT NULL,
      caption TEXT DEFAULT '',
      icon TEXT DEFAULT '📦',
      image_url TEXT DEFAULT '',
      sort_order INTEGER DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );`,
    `ALTER TABLE inventory_modules ADD COLUMN IF NOT EXISTS image_url TEXT DEFAULT '';`,
    `ALTER TABLE businesses ADD COLUMN IF NOT EXISTS status VARCHAR(32) DEFAULT 'active';`,
    `ALTER TABLE categories ADD COLUMN IF NOT EXISTS icon TEXT DEFAULT '';`,
    `ALTER TABLE categories ADD COLUMN IF NOT EXISTS image_url TEXT DEFAULT '';`,
    `CREATE INDEX IF NOT EXISTS idx_inv_modules_biz ON inventory_modules(business_id);`,
    `CREATE INDEX IF NOT EXISTS idx_inv_modules_slug ON inventory_modules(slug);`,

    `ALTER TABLE invoices ADD COLUMN IF NOT EXISTS split_cash_amount NUMERIC(12,2) DEFAULT 0.00;`,
    `ALTER TABLE invoices ADD COLUMN IF NOT EXISTS split_upi_amount NUMERIC(12,2) DEFAULT 0.00;`,
    `ALTER TABLE projects ADD COLUMN IF NOT EXISTS client_id VARCHAR(64);`,
    `ALTER TABLE projects ADD COLUMN IF NOT EXISTS address TEXT DEFAULT '';`,
    `ALTER TABLE projects ADD COLUMN IF NOT EXISTS phone VARCHAR(32) DEFAULT '';`,
    `ALTER TABLE projects ADD COLUMN IF NOT EXISTS gst_number VARCHAR(32) DEFAULT '';`,
    `ALTER TABLE projects ADD COLUMN IF NOT EXISTS location VARCHAR(255) DEFAULT '';`,
    `ALTER TABLE projects ADD COLUMN IF NOT EXISTS referred_by VARCHAR(255) DEFAULT '';`,
    `ALTER TABLE projects ADD COLUMN IF NOT EXISTS category_id VARCHAR(64) DEFAULT '';`,
    `ALTER TABLE projects ADD COLUMN IF NOT EXISTS category_name VARCHAR(128) DEFAULT '';`,
    `ALTER TABLE projects ADD COLUMN IF NOT EXISTS work_type VARCHAR(128) DEFAULT '';`,
    `ALTER TABLE projects ADD COLUMN IF NOT EXISTS work_nature VARCHAR(32) DEFAULT 'new';`,
    `ALTER TABLE projects ADD COLUMN IF NOT EXISTS rework_source VARCHAR(64) DEFAULT '';`,
    `ALTER TABLE projects ADD COLUMN IF NOT EXISTS site_visit_amount NUMERIC(12,2) DEFAULT 0.00;`,
    `ALTER TABLE projects ADD COLUMN IF NOT EXISTS allowance_amount NUMERIC(12,2) DEFAULT 0.00;`,
    `ALTER TABLE projects ADD COLUMN IF NOT EXISTS allowance_notes TEXT DEFAULT '';`,
    `ALTER TABLE projects ADD COLUMN IF NOT EXISTS appointment_date TIMESTAMP;`,
    `CREATE TABLE IF NOT EXISTS project_work_types (
      id VARCHAR(64) PRIMARY KEY,
      business_id VARCHAR(64) NOT NULL REFERENCES businesses(id),
      name VARCHAR(128) NOT NULL,
      description TEXT DEFAULT '',
      sort_order INTEGER DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );`,
    `INSERT INTO project_work_types (id, business_id, name, description, sort_order)
     VALUES 
       ('pwt-gn-1', 'grow-naturals', 'Planting', 'Site saplings, shrubs, and ornamental planting', 1),
       ('pwt-gn-2', 'grow-naturals', 'Gardening', 'Garden maintenance, bed preparation & lawn care', 2),
       ('pwt-gn-3', 'grow-naturals', 'Landscaping', 'Full landscape design, grading and green architecture', 3),
       ('pwt-gn-4', 'grow-naturals', 'Tree Transplanting', 'Mature tree shifting and root-ball relocation', 4),
       ('pwt-gn-5', 'grow-naturals', 'Irrigation & Drainage', 'Drip systems, sprinkler manifolds and runoff lines', 5),
       ('pwt-gn-6', 'grow-naturals', 'Lawn Laying & Turf', 'Natural Bermuda/Korean grass rolls or artificial turf', 6),
       ('pwt-gn-7', 'grow-naturals', 'Terrace & Balcony Garden', 'Vertical green walls, lightweight planters and drainage', 7),
       ('pwt-nn-1', 'nikhlesh-nursery', 'Planting', 'Site saplings, shrubs, and nursery planting', 1),
       ('pwt-nn-2', 'nikhlesh-nursery', 'Gardening', 'Garden upkeep and pruning', 2),
       ('pwt-nn-3', 'nikhlesh-nursery', 'Landscaping', 'Commercial landscape & ground development', 3)
     ON CONFLICT (id) DO NOTHING;`,
    `ALTER TABLE projects ADD COLUMN IF NOT EXISTS advance_amount NUMERIC(12,2) DEFAULT 0.00;`,
    `ALTER TABLE projects ADD COLUMN IF NOT EXISTS assigned_work TEXT DEFAULT '';`,
    `ALTER TABLE projects ADD COLUMN IF NOT EXISTS assigned_labour TEXT DEFAULT '';`,
    `ALTER TABLE projects ADD COLUMN IF NOT EXISTS labour_count INTEGER DEFAULT 0;`,
    `ALTER TABLE projects ADD COLUMN IF NOT EXISTS expected_completion_date DATE;`,
    `ALTER TABLE quotations ADD COLUMN IF NOT EXISTS project_id VARCHAR(64) DEFAULT '';`,
    `CREATE TABLE IF NOT EXISTS project_daily_tasks (
      id VARCHAR(64) PRIMARY KEY,
      project_id VARCHAR(64) NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      task_date DATE NOT NULL DEFAULT CURRENT_DATE,
      task_title VARCHAR(255) NOT NULL,
      description TEXT DEFAULT '',
      images JSONB DEFAULT '[]'::jsonb,
      created_by VARCHAR(64) DEFAULT '',
      created_by_name VARCHAR(128) DEFAULT '',
      remarks TEXT DEFAULT '',
      remarks_by VARCHAR(64) DEFAULT '',
      remarks_by_name VARCHAR(128) DEFAULT '',
      remarks_at TIMESTAMP,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );`,
    `CREATE INDEX IF NOT EXISTS idx_pdt_project ON project_daily_tasks(project_id);`,
    `CREATE TABLE IF NOT EXISTS subcategories (
      id VARCHAR(64) PRIMARY KEY,
      business_id VARCHAR(64) NOT NULL REFERENCES businesses(id),
      category_id VARCHAR(64) REFERENCES categories(id) ON DELETE SET NULL,
      name VARCHAR(128) NOT NULL,
      code VARCHAR(64) DEFAULT '',
      description TEXT DEFAULT '',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );`,
    `CREATE INDEX IF NOT EXISTS idx_subcat_biz ON subcategories(business_id);`,
    `CREATE INDEX IF NOT EXISTS idx_subcat_cat ON subcategories(category_id);`,
    `ALTER TABLE products ADD COLUMN IF NOT EXISTS subcategory_id VARCHAR(64) REFERENCES subcategories(id) ON DELETE SET NULL;`,
    `CREATE TABLE IF NOT EXISTS warehouses (
      id VARCHAR(64) PRIMARY KEY,
      business_id VARCHAR(64) NOT NULL REFERENCES businesses(id),
      name VARCHAR(128) NOT NULL,
      contact_person VARCHAR(128) DEFAULT '',
      phone VARCHAR(32) DEFAULT '',
      email VARCHAR(128) DEFAULT '',
      address TEXT DEFAULT '',
      city VARCHAR(64) DEFAULT '',
      state VARCHAR(64) DEFAULT '',
      country VARCHAR(64) DEFAULT 'India',
      postal_code VARCHAR(32) DEFAULT '',
      status VARCHAR(32) DEFAULT 'Active',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );`,
    `CREATE INDEX IF NOT EXISTS idx_warehouses_biz ON warehouses(business_id);`,
    `INSERT INTO warehouses (id, business_id, name, contact_person, phone, email, address, city, state, country, postal_code, status)
     VALUES
       ('wh-gn-central', 'grow-naturals', 'Grow Naturals Central Depot', 'Rajesh Kumar', '+91 98765 43210', 'warehouse@grownaturals.in', 'Plot 42, HSR Layout, Sector 2', 'Bengaluru', 'Karnataka', 'India', '560102', 'Active'),
       ('wh-nn-yard', 'nikhlesh-nursery', 'Nikhlesh Nursery Main Yard', 'Nikhlesh Gowda', '+91 98450 11223', 'stock@nikhleshnursery.com', 'Survey 18, Kanakapura Main Road', 'Bengaluru', 'Karnataka', 'India', '560062', 'Active')
     ON CONFLICT (id) DO NOTHING;`,
    `CREATE TABLE IF NOT EXISTS brands (
      id VARCHAR(64) PRIMARY KEY,
      business_id VARCHAR(64) NOT NULL REFERENCES businesses(id),
      name VARCHAR(128) NOT NULL,
      slug VARCHAR(128) DEFAULT '',
      logo_url TEXT DEFAULT '',
      status VARCHAR(32) DEFAULT 'Active',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );`,
    `CREATE TABLE IF NOT EXISTS units (
      id VARCHAR(64) PRIMARY KEY,
      business_id VARCHAR(64) NOT NULL REFERENCES businesses(id),
      name VARCHAR(64) NOT NULL,
      short_name VARCHAR(32) NOT NULL,
      status VARCHAR(32) DEFAULT 'Active',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );`,
    `CREATE TABLE IF NOT EXISTS warranties (
      id VARCHAR(64) PRIMARY KEY,
      business_id VARCHAR(64) NOT NULL REFERENCES businesses(id),
      name VARCHAR(128) NOT NULL,
      description TEXT DEFAULT '',
      duration VARCHAR(32) NOT NULL,
      period VARCHAR(32) NOT NULL,
      status VARCHAR(32) DEFAULT 'Active',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );`,
    `CREATE TABLE IF NOT EXISTS purchase_returns (
      id VARCHAR(64) PRIMARY KEY,
      business_id VARCHAR(64) NOT NULL REFERENCES businesses(id),
      purchase_id VARCHAR(64) REFERENCES purchase_orders(id) ON DELETE SET NULL,
      supplier_id VARCHAR(64) REFERENCES suppliers(id) ON DELETE SET NULL,
      supplier_name VARCHAR(255) NOT NULL,
      reference_no VARCHAR(64) NOT NULL,
      return_date DATE DEFAULT CURRENT_DATE,
      status VARCHAR(32) DEFAULT 'Received',
      total_amount NUMERIC(12,2) NOT NULL DEFAULT 0.00,
      notes TEXT DEFAULT '',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );`,
    `CREATE TABLE IF NOT EXISTS purchase_return_items (
      id VARCHAR(64) PRIMARY KEY,
      return_id VARCHAR(64) NOT NULL REFERENCES purchase_returns(id) ON DELETE CASCADE,
      product_id VARCHAR(64) REFERENCES products(id) ON DELETE SET NULL,
      product_name VARCHAR(255) NOT NULL,
      quantity INTEGER NOT NULL,
      unit_price NUMERIC(12,2) NOT NULL DEFAULT 0.00,
      total NUMERIC(12,2) NOT NULL DEFAULT 0.00
    );`,
    `INSERT INTO brands (id, business_id, name, slug, status)
     VALUES
       ('br-gn-1', 'grow-naturals', 'GreenLife Organics', 'greenlife-organics', 'Active'),
       ('br-gn-2', 'grow-naturals', 'BioGrow Solutions', 'biogrow-solutions', 'Active'),
       ('br-gn-3', 'grow-naturals', 'EcoFlora Nursery', 'ecoflora-nursery', 'Active'),
       ('br-gn-4', 'grow-naturals', 'TerraPot Artisans', 'terrapot-artisans', 'Active'),
       ('br-nn-1', 'nikhlesh-nursery', 'Nursery Greens', 'nursery-greens', 'Active'),
       ('br-nn-2', 'nikhlesh-nursery', 'AgriSoil Prime', 'agrisoil-prime', 'Active')
     ON CONFLICT (id) DO NOTHING;`,
    `INSERT INTO units (id, business_id, name, short_name, status)
     VALUES
       ('un-gn-1', 'grow-naturals', 'Piece', 'pc', 'Active'),
       ('un-gn-2', 'grow-naturals', 'Kilogram', 'kg', 'Active'),
       ('un-gn-3', 'grow-naturals', 'Box', 'bx', 'Active'),
       ('un-gn-4', 'grow-naturals', 'Liter', 'ltr', 'Active'),
       ('un-gn-5', 'grow-naturals', 'Bundle', 'bdl', 'Active'),
       ('un-nn-1', 'nikhlesh-nursery', 'Piece', 'pc', 'Active'),
       ('un-nn-2', 'nikhlesh-nursery', 'Kilogram', 'kg', 'Active'),
       ('un-nn-3', 'nikhlesh-nursery', 'Packet', 'pkt', 'Active')
     ON CONFLICT (id) DO NOTHING;`,
    `INSERT INTO warranties (id, business_id, name, description, duration, period, status)
     VALUES
       ('war-gn-1', 'grow-naturals', 'Plant Healthy Establishment Warranty', 'Covers replacement if plant wilts within 30 days under proper care', '1', 'Month', 'Active'),
       ('war-gn-2', 'grow-naturals', 'Artisan Ceramic Pot Warranty', 'Protects against cracks or manufacturing defects', '6', 'Month', 'Active'),
       ('war-gn-3', 'grow-naturals', 'Drip Irrigation Equipment Warranty', 'Complete replacement guarantee on pump and drippers', '1', 'Year', 'Active'),
       ('war-nn-1', 'nikhlesh-nursery', 'Fruit Sapling Survival Warranty', 'Guaranteed true-to-type sapling survival', '3', 'Month', 'Active')
     ON CONFLICT (id) DO NOTHING;`,
    `CREATE TABLE IF NOT EXISTS variant_attributes (
      id VARCHAR(64) PRIMARY KEY,
      business_id VARCHAR(64) NOT NULL REFERENCES businesses(id),
      name VARCHAR(128) NOT NULL,
      values TEXT NOT NULL DEFAULT '',
      status VARCHAR(32) DEFAULT 'Active',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );`,
    `CREATE INDEX IF NOT EXISTS idx_variant_attributes_biz ON variant_attributes(business_id);`,
    `ALTER TABLE variant_attributes DROP CONSTRAINT IF EXISTS variant_attributes_business_id_fkey;`,
    `ALTER TABLE variant_attributes ADD COLUMN IF NOT EXISTS business_ids JSONB DEFAULT '[]'::jsonb;`,
    `ALTER TABLE variant_attributes ADD COLUMN IF NOT EXISTS patterns TEXT DEFAULT '';`,
    `ALTER TABLE variant_attributes ADD COLUMN IF NOT EXISTS pattern_images TEXT DEFAULT '{}';`,
    `ALTER TABLE variant_attributes ADD COLUMN IF NOT EXISTS value_images TEXT DEFAULT '{}';`,
    `ALTER TABLE variant_attributes ADD COLUMN IF NOT EXISTS attribute_type VARCHAR(32) DEFAULT 'general';`,
    `ALTER TABLE variant_attributes ADD COLUMN IF NOT EXISTS product_id VARCHAR(64) DEFAULT '';`,
    `ALTER TABLE variant_attributes ADD COLUMN IF NOT EXISTS product_name VARCHAR(255) DEFAULT '';`,
    `ALTER TABLE variant_attributes ADD COLUMN IF NOT EXISTS sizes TEXT DEFAULT '';`,
    `ALTER TABLE variant_attributes ADD COLUMN IF NOT EXISTS varieties TEXT DEFAULT '';`,
    `ALTER TABLE variant_attributes ADD COLUMN IF NOT EXISTS variety_images TEXT DEFAULT '{}';`,
    `ALTER TABLE variant_attributes ADD COLUMN IF NOT EXISTS category VARCHAR(128) DEFAULT '';`,
    `ALTER TABLE projects ADD COLUMN IF NOT EXISTS data JSONB DEFAULT '{}'::jsonb;`,
    `CREATE TABLE IF NOT EXISTS landscaping_resources (
      id VARCHAR(64) PRIMARY KEY,
      business_id VARCHAR(64) NOT NULL REFERENCES businesses(id),
      data JSONB NOT NULL DEFAULT '{}'::jsonb,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );`,
    `CREATE TABLE IF NOT EXISTS landscaping_resource_assignments (
      id VARCHAR(64) PRIMARY KEY,
      business_id VARCHAR(64) NOT NULL REFERENCES businesses(id),
      data JSONB NOT NULL DEFAULT '{}'::jsonb,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );`,
    `CREATE TABLE IF NOT EXISTS landscaping_expenses (
      id VARCHAR(64) PRIMARY KEY,
      business_id VARCHAR(64) NOT NULL REFERENCES businesses(id),
      data JSONB NOT NULL DEFAULT '{}'::jsonb,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );`,
    `CREATE TABLE IF NOT EXISTS call_logs (
      id VARCHAR(64) PRIMARY KEY,
      business_id VARCHAR(64) DEFAULT 'grow-naturals' REFERENCES businesses(id),
      contact_name VARCHAR(255) NOT NULL,
      phone VARCHAR(32) NOT NULL,
      call_type VARCHAR(32) DEFAULT 'incoming',
      duration_seconds INTEGER DEFAULT 0,
      outcome VARCHAR(64) DEFAULT '',
      notes TEXT DEFAULT '',
      project_id VARCHAR(64) DEFAULT '',
      timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      data JSONB DEFAULT '{}'::jsonb,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );`,
    `CREATE TABLE IF NOT EXISTS workspace_states (
      id VARCHAR(64) PRIMARY KEY,
      business_id VARCHAR(64) DEFAULT 'grow-naturals' REFERENCES businesses(id),
      state JSONB NOT NULL DEFAULT '{}'::jsonb,
      saved_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );`
  ];

  for (const m of migrations) {
    try {
      await db.exec(m);
    } catch (e: any) {
      // Ignore if column already exists
    }
  }

  console.log('[DB] Database schema initialized and verified.');
}

export async function resolveBusinessId(db: DbClient, rawBizId?: string | null): Promise<string> {
  const trimmed = (rawBizId || '').trim();
  if (trimmed && trimmed !== 'all' && trimmed !== 'combined') {
    const check = await db.query(`SELECT id FROM businesses WHERE id = $1`, [trimmed]);
    if (check.rows.length > 0) {
      return check.rows[0].id;
    }
  }
  const fallback = await db.query(
    `SELECT id FROM businesses ORDER BY CASE WHEN id = 'grow-naturals' THEN 0 ELSE 1 END, created_at ASC LIMIT 1`
  );
  if (fallback.rows.length > 0) {
    return fallback.rows[0].id;
  }
  return 'grow-naturals';
}
