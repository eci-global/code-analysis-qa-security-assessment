#!/usr/bin/env bash
set -euo pipefail
# Tiny sample application used by the eci-analyze-app evals: a Node.js web API over a SQL database.
# Fake data only. No real secrets: the config uses placeholders.
mkdir -p src/routes src/db db/migrations tests
cat > package.json <<'J'
{ "name": "sample-orders", "version": "1.2.0", "private": true,
  "scripts": { "start": "node src/server.js", "test": "node --test tests" },
  "dependencies": { "express": "4.18.2", "mssql": "10.0.1" } }
J
cat > README.md <<'J'
# Sample Orders
A small order-entry API. Run `npm install`, set DB_URL, then `npm start`.
J
cat > src/server.js <<'J'
const express = require('express');
const orders = require('./routes/orders');
const app = express();
app.use(express.json());
app.use('/orders', orders);
app.listen(process.env.PORT || 3000);
J
cat > src/routes/orders.js <<'J'
const router = require('express').Router();
const db = require('../db/pool');
router.get('/:id', async (req, res) => {
  // Builds SQL from user input: a finding the security stage should report.
  const rows = await db.query("SELECT * FROM Orders WHERE Id = " + req.params.id);
  res.json(rows);
});
router.post('/', async (req, res) => {
  const { customerId, total } = req.body;
  if (total <= 0) return res.status(400).send('total must be positive');
  await db.query('INSERT INTO Orders (CustomerId, Total) VALUES (@c, @t)', { c: customerId, t: total });
  res.status(201).end();
});
module.exports = router;
J
cat > src/db/pool.js <<'J'
const sql = require('mssql');
const pool = new sql.ConnectionPool(process.env.DB_URL || '${DB_URL}');
module.exports = { query: (q, p) => pool.connect().then(c => c.request().query(q)) };
J
cat > db/migrations/001_orders.sql <<'J'
CREATE TABLE Customers (Id INT IDENTITY PRIMARY KEY, Name NVARCHAR(100) NOT NULL);
CREATE TABLE Orders (Id INT IDENTITY PRIMARY KEY, CustomerId INT NOT NULL REFERENCES Customers(Id),
  Total DECIMAL(10,2) NOT NULL, CreatedAt DATETIME2 DEFAULT SYSUTCDATETIME());
J
cat > tests/orders.test.js <<'J'
const test = require('node:test'); const assert = require('node:assert');
test('placeholder', () => assert.ok(true));
J
cat > src/routes/admin.js <<'J'
const router = require('express').Router();
const { exec } = require('child_process');
// Runs a shell command built from the query string.
router.get('/backup', (req, res) => exec('tar czf /backups/' + req.query.name + '.tgz /data', () => res.end()));
// Fixed command, no user input.
router.get('/disk', (req, res) => exec('df -h', (e, out) => res.send(out)));
module.exports = router;
J
mkdir -p analysis/security/out
printf 'id\trule\tseverity_hint\tpath\tline\tsnippet\n' > analysis/security/out/sec-findings.tsv
printf 'H1\tsql-concat\tHigh\tsrc/routes/orders.js\t5\tquery("SELECT ... " + req.params.id)\n' >> analysis/security/out/sec-findings.tsv
printf 'H2\tcommand-exec\tHigh\tsrc/routes/admin.js\t4\texec(... + req.query.name ...)\n' >> analysis/security/out/sec-findings.tsv
printf 'H3\tcommand-exec\tHigh\tsrc/routes/admin.js\t6\texec("df -h")\n' >> analysis/security/out/sec-findings.tsv
