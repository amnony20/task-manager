const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Try to load pg, but don't fail if it's not available
let Pool = null;
try {
    Pool = require('pg').Pool;
} catch (error) {
    console.log('📝 PostgreSQL not available, using SQLite for development');
}

class Database {
    constructor() {
        this.isProduction = process.env.NODE_ENV === 'production';
        this.db = null;
        this.pool = null;
        this.init();
    }

    init() {
        if (this.isProduction && process.env.DATABASE_URL && Pool) {
            // PostgreSQL for production
            this.pool = new Pool({
                connectionString: process.env.DATABASE_URL,
                ssl: process.env.DATABASE_URL.includes('localhost') ? false : { rejectUnauthorized: false }
            });
            console.log('📊 Connected to PostgreSQL database');
            this.initPostgresSchema();
        } else {
            // SQLite for development
            const dbPath = path.join(__dirname, '..', 'database', 'tasks.db');
            this.db = new sqlite3.Database(dbPath);
            console.log('📊 Connected to SQLite database');
            this.initSQLiteSchema();
        }
    }

    initSQLiteSchema() {
        this.db.serialize(() => {
            this.db.run(`
                CREATE TABLE IF NOT EXISTS tasks (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    title TEXT NOT NULL,
                    completed BOOLEAN DEFAULT 0,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
                )
            `);
        });
    }

    async initPostgresSchema() {
        try {
            await this.pool.query(`
                CREATE TABLE IF NOT EXISTS tasks (
                    id SERIAL PRIMARY KEY,
                    title VARCHAR(255) NOT NULL,
                    completed BOOLEAN DEFAULT FALSE,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            `);
        } catch (error) {
            console.error('Error creating PostgreSQL schema:', error);
        }
    }

    // Get all tasks
    async getAllTasks(status = null) {
        return new Promise((resolve, reject) => {
            let query = 'SELECT * FROM tasks ORDER BY created_at DESC';
            let params = [];

            if (status === 'completed') {
                query = 'SELECT * FROM tasks WHERE completed = $1 ORDER BY created_at DESC';
                params = [true];
            } else if (status === 'pending') {
                query = 'SELECT * FROM tasks WHERE completed = $1 ORDER BY created_at DESC';
                params = [false];
            }

            if (this.isProduction && this.pool) {
                // PostgreSQL
                this.pool.query(query.replace(/\?/g, (match, offset) => `$${params.length > 0 ? params.findIndex((p, i) => i === offset) + 1 : 1}`), params)
                    .then(result => resolve(result.rows))
                    .catch(reject);
            } else {
                // SQLite
                query = query.replace(/\$(\d+)/g, '?');
                if (status === 'completed') {
                    params = [1];
                } else if (status === 'pending') {
                    params = [0];
                }
                this.db.all(query, params, (err, rows) => {
                    if (err) reject(err);
                    else resolve(rows);
                });
            }
        });
    }

    // Create task
    async createTask(title) {
        return new Promise((resolve, reject) => {
            if (this.isProduction && this.pool) {
                // PostgreSQL
                this.pool.query(
                    'INSERT INTO tasks (title) VALUES ($1) RETURNING *',
                    [title]
                ).then(result => resolve(result.rows[0]))
                .catch(reject);
            } else {
                // SQLite
                const self = this;
                this.db.run('INSERT INTO tasks (title) VALUES (?)', [title], function(err) {
                    if (err) {
                        reject(err);
                        return;
                    }
                    // Get the created task
                    self.db.get('SELECT * FROM tasks WHERE id = ?', [this.lastID], (err, row) => {
                        if (err) reject(err);
                        else resolve(row);
                    });
                });
            }
        });
    }

    // Update task
    async updateTask(id, updates) {
        return new Promise((resolve, reject) => {
            let setParts = [];
            let params = [];
            let paramIndex = 1;

            if (updates.title !== undefined) {
                setParts.push(`title = $${paramIndex++}`);
                params.push(updates.title);
            }

            if (updates.completed !== undefined) {
                setParts.push(`completed = $${paramIndex++}`);
                params.push(updates.completed);
            }

            setParts.push(`updated_at = CURRENT_TIMESTAMP`);
            params.push(id);

            const query = `UPDATE tasks SET ${setParts.join(', ')} WHERE id = $${paramIndex} RETURNING *`;

            if (this.isProduction && this.pool) {
                // PostgreSQL
                this.pool.query(query, params)
                    .then(result => {
                        if (result.rows.length === 0) {
                            reject(new Error('Task not found'));
                        } else {
                            resolve(result.rows[0]);
                        }
                    })
                    .catch(reject);
            } else {
                // SQLite - rebuild query properly
                let sqliteParts = [];
                let sqliteParams = [];
                let paramIndex = 1;

                if (updates.title !== undefined) {
                    sqliteParts.push('title = ?');
                    sqliteParams.push(updates.title);
                }

                if (updates.completed !== undefined) {
                    sqliteParts.push('completed = ?');
                    sqliteParams.push(updates.completed ? 1 : 0);
                }

                sqliteParts.push('updated_at = CURRENT_TIMESTAMP');
                sqliteParams.push(id);

                const sqliteQuery = `UPDATE tasks SET ${sqliteParts.join(', ')} WHERE id = ?`;
                
                const self = this;
                this.db.run(sqliteQuery, sqliteParams, function(err) {
                    if (err) {
                        reject(err);
                        return;
                    }
                    if (this.changes === 0) {
                        reject(new Error('Task not found'));
                        return;
                    }
                    // Get updated task
                    self.db.get('SELECT * FROM tasks WHERE id = ?', [id], (err, row) => {
                        if (err) reject(err);
                        else resolve(row);
                    });
                });
            }
        });
    }

    // Delete task
    async deleteTask(id) {
        return new Promise((resolve, reject) => {
            if (this.isProduction && this.pool) {
                // PostgreSQL
                this.pool.query('DELETE FROM tasks WHERE id = $1', [id])
                    .then(result => {
                        if (result.rowCount === 0) {
                            reject(new Error('Task not found'));
                        } else {
                            resolve({ success: true });
                        }
                    })
                    .catch(reject);
            } else {
                // SQLite
                this.db.run('DELETE FROM tasks WHERE id = ?', [id], function(err) {
                    if (err) {
                        reject(err);
                        return;
                    }
                    if (this.changes === 0) {
                        reject(new Error('Task not found'));
                        return;
                    }
                    resolve({ success: true });
                });
            }
        });
    }

    // Close connection
    close() {
        if (this.pool) {
            this.pool.end();
        }
        if (this.db) {
            this.db.close();
        }
    }
}

module.exports = Database;