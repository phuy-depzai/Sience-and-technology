const fs = require('fs');
const Database = require('/root/.node-red/node_modules/better-sqlite3');

const dbPath = '/root/Documents/data.db';
const db = new Database(dbPath);

try {
    db.exec('BEGIN');

    // 1. Migrate sensor_hourly -> add node_id + UNIQUE(node_id, hour_ts)
    const hourlyCols = db.prepare('PRAGMA table_info(sensor_hourly)').all().map(c => c.name);
    if (!hourlyCols.includes('node_id')) {
        db.exec(`
            CREATE TABLE sensor_hourly_new (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                node_id TEXT NOT NULL DEFAULT '001',
                hour_ts DATETIME NOT NULL,
                t_avg REAL, h_avg REAL, v_avg REAL, i_avg REAL,
                pm1_avg REAL, pm25_avg REAL, pm10_avg REAL,
                co_avg REAL, voc_avg REAL, nox_avg REAL,
                sample_count INTEGER,
                created_at DATETIME DEFAULT (datetime('now','localtime')),
                UNIQUE(node_id, hour_ts)
            );
            INSERT INTO sensor_hourly_new
                (node_id, hour_ts, t_avg, h_avg, v_avg, i_avg, pm1_avg, pm25_avg, pm10_avg, co_avg, voc_avg, nox_avg, sample_count, created_at)
            SELECT
                '001', hour_ts, t_avg, h_avg, v_avg, i_avg, pm1_avg, pm25_avg, pm10_avg, co_avg, voc_avg, nox_avg, sample_count, created_at
            FROM sensor_hourly;
            DROP TABLE sensor_hourly;
            ALTER TABLE sensor_hourly_new RENAME TO sensor_hourly;
        `);
        console.log('Migrated sensor_hourly (added node_id + UNIQUE(node_id, hour_ts))');
    } else {
        console.log('sensor_hourly already has node_id');
    }

    // 2. Migrate aqi_snapshot -> add node_id + index
    const aqiCols = db.prepare('PRAGMA table_info(aqi_snapshot)').all().map(c => c.name);
    if (!aqiCols.includes('node_id')) {
        db.exec(`
            ALTER TABLE aqi_snapshot ADD COLUMN node_id TEXT DEFAULT '001';
            UPDATE aqi_snapshot SET node_id = '001' WHERE node_id IS NULL OR node_id = '';
            CREATE INDEX IF NOT EXISTS idx_aqi_snapshot_node_id ON aqi_snapshot(node_id, id DESC);
        `);
        console.log('Migrated aqi_snapshot (added node_id + index)');
    } else {
        db.exec('CREATE INDEX IF NOT EXISTS idx_aqi_snapshot_node_id ON aqi_snapshot(node_id, id DESC);');
        console.log('aqi_snapshot already has node_id');
    }

    // 3. Index sensor(node_id, ts) and sensor(node_id, id) for fast per-node queries
    db.exec(`
        CREATE INDEX IF NOT EXISTS idx_sensor_node_id_ts ON sensor(node_id, ts);
        CREATE INDEX IF NOT EXISTS idx_sensor_node_id_id ON sensor(node_id, id DESC);
    `);

    db.exec('COMMIT');
    console.log('Migration complete.');
} catch (err) {
    try { db.exec('ROLLBACK'); } catch (_) {}
    console.error('Migration failed:', err.message);
    process.exit(1);
} finally {
    db.close();
}
