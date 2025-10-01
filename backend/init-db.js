const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Create database directory if it doesn't exist
const fs = require('fs');
const dbDir = path.join(__dirname, '..', 'database');
if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
}

// Initialize database
const dbPath = path.join(dbDir, 'tasks.db');
const db = new sqlite3.Database(dbPath);

db.serialize(() => {
    // Create tasks table
    db.run(`
        CREATE TABLE IF NOT EXISTS tasks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            completed BOOLEAN DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);

    // Insert sample data
    const sampleTasks = [
        'Learn Node.js and Express',
        'Build a REST API',
        'Connect to SQLite database',
        'Create a frontend interface',
        'Deploy the application'
    ];

    const stmt = db.prepare('INSERT INTO tasks (title) VALUES (?)');
    sampleTasks.forEach(task => {
        stmt.run(task);
    });
    stmt.finalize();

    console.log('✅ Database initialized with sample tasks');
});

db.close();