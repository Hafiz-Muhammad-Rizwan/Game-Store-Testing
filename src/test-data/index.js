const path = require('node:path');
const fs = require('node:fs/promises');
require('dotenv').config();

async function fromExcel(sheetName = 'Sheet1') {
  const file = process.env.TEST_DATA_EXCEL;
  if (!file) throw new Error('Set TEST_DATA_EXCEL to enable Excel test data.');
  const ExcelJS = require('exceljs');
  const book = new ExcelJS.Workbook();
  await book.xlsx.readFile(path.resolve(file));
  const sheet = book.getWorksheet(sheetName);
  if (!sheet) throw new Error(`Excel sheet "${sheetName}" was not found.`);
  const [headers, ...rows] = sheet.getSheetValues().slice(1);
  return rows.filter(Boolean).map(row => Object.fromEntries(headers.map((key, i) => [key, row[i]]).filter(([key]) => key != null && key !== '')));
}

async function fromMysql(sql, params = []) {
  if (!/^\s*SELECT\b/i.test(sql)) throw new Error('Test data adapter only permits SELECT queries.');
  const mysql = require('mysql2/promise');
  const pool = mysql.createPool({ host: process.env.DB_HOST, port: Number(process.env.DB_PORT || 3306), user: process.env.DB_USER, password: process.env.DB_PASSWORD, database: process.env.DB_NAME || 'Testing', waitForConnections: true, connectionLimit: 2 });
  try { const [rows] = await pool.execute(sql, params); return rows; } finally { await pool.end(); }
}

async function fromRedis(key) {
  if (!process.env.REDIS_URL) throw new Error('Set REDIS_URL to enable Redis test data.');
  const Redis = require('ioredis');
  const redis = new Redis(process.env.REDIS_URL, { lazyConnect: true, maxRetriesPerRequest: 1 });
  try { await redis.connect(); const value = await redis.get(key); if (value == null) return null; try { return JSON.parse(value); } catch { return value; } } finally { redis.disconnect(); }
}

async function fromJson(file = process.env.TEST_DATA_JSON || './test-data/store-search.json', dataset = 'searchCases') {
  const content = await fs.readFile(path.resolve(file), 'utf8');
  const data = JSON.parse(content);
  const rows = Array.isArray(data) ? data : data[dataset];
  if (!Array.isArray(rows)) throw new Error(`JSON data file must contain an array named "${dataset}".`);
  return rows;
}

async function loadTestData({ dataset = 'searchCases' } = {}) {
  const source = (process.env.TEST_DATA_SOURCE || 'json').toLowerCase();
  let rows;
  switch (source) {
    case 'json': rows = await fromJson(undefined, dataset); break;
    case 'excel': rows = await fromExcel(process.env.TEST_DATA_SHEET || 'SearchCases'); break;
    case 'mysql': case 'database': case 'db': {
      const sql = process.env.TEST_DATA_QUERY || 'SELECT search_term AS searchTerm, expected_game AS expectedGame FROM TestSearchCases WHERE enabled = 1';
      rows = await fromMysql(sql);
      break;
    }
    case 'redis': rows = await fromRedis(process.env.TEST_DATA_REDIS_KEY || `gamestore:test:${dataset}`); break;
    default: throw new Error(`Unknown TEST_DATA_SOURCE "${source}". Choose json, excel, mysql, or redis.`);
  }
  if (!Array.isArray(rows) || rows.length === 0) throw new Error(`No test data rows were loaded from ${source}.`);
  return rows;
}

module.exports = { fromExcel, fromMysql, fromRedis, fromJson, loadTestData };
