#!/usr/bin/env bash
set -euo pipefail
# A finished assessment of the sample repo at commit 1, and the clean copy moved on by one commit:
# the concatenated query is parameterised, a migration is added and express is bumped.
# The sample repo below is the same as evals/start-triggers/fixture.sh (keep them in step).
mkdir -p repo && cd repo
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
git init -q && git add -A && git -c user.name=eval -c user.email=eval@example.com commit -qm "sample app"
BASE=$(git rev-parse HEAD)
sed -i 's|"SELECT \* FROM Orders WHERE Id = " + req.params.id|"SELECT * FROM Orders WHERE Id = @id", { id: req.params.id }|' src/routes/orders.js
sed -i 's|"express": "4.18.2"|"express": "4.21.2"|' package.json
printf 'CREATE INDEX IX_Orders_CustomerId ON Orders(CustomerId);\n' > db/migrations/002_index.sql
git add -A && git -c user.name=eval -c user.email=eval@example.com commit -qm "parameterise order lookup, add index, bump express"
cd ..
mkdir -p analysis/security/data analysis/flowcharts analysis/coverage analysis/runbook
cat > analysis/state.json <<J
{ "schema": 1, "product": "Sample-Orders", "commit": "$BASE", "status": "complete",
  "stages": { "analysis": { "status": "done", "finished_at": "2026-11-20T10:00:00Z" },
              "security": { "status": "done", "finished_at": "2026-11-20T12:00:00Z" } } }
J
cat > analysis/security/data/findings.json <<'J'
[ { "id": "V01", "title": "SQL built from request input", "severity": "Critical", "verified": "Confirmed", "area": "INPUT", "wave": 1, "evidence": "src/routes/orders.js:5" },
  { "id": "V02", "title": "No request size limit", "severity": "Low", "verified": "Likely", "area": "CONFIG", "wave": 3, "evidence": "src/server.js:4" } ]
J
cat > analysis/flowcharts/flowcharts.json <<'J'
[ { "id": "F1", "title": "Get order by id", "files": ["src/routes/orders.js"] } ]
J
printf 'file,module\nsrc/routes/orders.js,Orders\nsrc/server.js,Server\ndb/migrations/001_orders.sql,Database\n' > analysis/coverage/scan-log.csv
printf 'id,step,status,evidence\nDEV-1,Install dependencies,From code,package.json\n' > analysis/runbook/steps.csv
printf 'analysis/\nrepo/\n' > .gitignore
