const express = require("express");
const cors = require("cors");
const sqlite3 = require("sqlite3").verbose();
const path = require("path");

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const db = new sqlite3.Database(path.join(__dirname, "todo.db"));

db.serialize(() => {
    db.run(`
    CREATE TABLE IF NOT EXISTS todos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      completed INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);
});

// GET all todos
app.get("/api/todos", (req, res) => {
    db.all("SELECT * FROM todos ORDER BY id DESC", [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        const mapped = rows.map(r => ({ ...r, completed: !!r.completed }));
        res.json(mapped);
    });
});

// CREATE todo
app.post("/api/todos", (req, res) => {
    const title = (req.body.title || "").trim();
    if (!title) return res.status(400).json({ error: "title is required" });

    db.run("INSERT INTO todos (title) VALUES (?)", [title], function (err) {
        if (err) return res.status(500).json({ error: err.message });
        res.status(201).json({ id: this.lastID, title, completed: false });
    });
});

// UPDATE completion
app.patch("/api/todos/:id", (req, res) => {
    const id = Number(req.params.id);
    const completed = req.body.completed ? 1 : 0;

    db.run("UPDATE todos SET completed = ? WHERE id = ?", [completed, id], function (err) {
        if (err) return res.status(500).json({ error: err.message });
        if (this.changes === 0) return res.status(404).json({ error: "not found" });
        res.json({ id, completed: !!completed });
    });
});

// DELETE todo
app.delete("/api/todos/:id", (req, res) => {
    const id = Number(req.params.id);

    db.run("DELETE FROM todos WHERE id = ?", [id], function (err) {
        if (err) return res.status(500).json({ error: err.message });
        if (this.changes === 0) return res.status(404).json({ error: "not found" });
        res.status(204).send();
    });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`✅ Server running on http://localhost:${PORT}`));