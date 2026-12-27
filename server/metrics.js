import client from 'prom-client';
import pool from './db.js';
const regg = new client.Registry();
client.collectDefaultMetrics({ register: regg });
//средний чек
new client.Gauge({
  name: 'average_order',
  help: 'Average order',
  registers: [regg],
  async collect() {
    const result = await pool.query(`
      SELECT COALESCE(AVG(total_amount), 0) AS value
      FROM orders
    `);

    this.set(Number(result.rows[0].value));
  }
});
//средняя оценка
new client.Gauge({
  name: 'average_rating',
  help: 'Average rating',
  registers: [regg],
  async collect() {
    const result = await pool.query(`
      SELECT COALESCE(AVG(rating), 0) AS value
      FROM reviews`);

    this.set(Number(result.rows[0].value));
  }
});
//количество отзывов
new client.Gauge({
  name: 'reviews_count',
  help: 'Number of reviews',
  registers: [regg],

  async collect() {
    const result = await pool.query(`
      SELECT COUNT(*) AS value
      FROM reviews`);
    this.set(Number(result.rows[0].value));
  }
});
//товары по категориям
new client.Gauge({
  name: 'products_by_category',
  help: 'Products by category',
  labelNames: ['category'],
  registers: [regg],
  async collect() {
    const result = await pool.query(`
      SELECT c.name AS category, COUNT(p.id) AS value
      FROM categories c
      LEFT JOIN products p ON p.category_id = c.id
      GROUP BY c.id, c.name`);

    this.reset();
    for (const row of result.rows) {
      this.set({ category: row.category }, Number(row.value));
    }
  }
});
//заказы по статусам
new client.Gauge({
  name: 'orders_by_status',
  help: 'Orders by status',
  labelNames: ['status'],
  registers: [regg],
  async collect() {
    const result = await pool.query(`
      SELECT status, COUNT(*) AS value
      FROM orders
      GROUP BY status`);

    this.reset();
    for (const row of result.rows) {
      this.set({ status: row.status }, Number(row.value));
    }
  }
});
//средняя оценка по категориям
new client.Gauge({
  name: 'rating_by_category',
  help: 'Rating by category',
  labelNames: ['category'],
  registers: [regg],
  async collect() {
    const result = await pool.query(`
      SELECT c.name AS category, COALESCE(AVG(r.rating), 0) AS value
      FROM categories c
      LEFT JOIN products p ON p.category_id = c.id
      LEFT JOIN reviews r ON r.product_id = p.id
      GROUP BY c.id, c.name`);
      
    this.reset();
    for (const row of result.rows) {
      this.set({ category: row.category }, Number(row.value));
    }
  }
});
//ошибки авторизации
export const counter401 = new client.Counter({
  name: 'http_401',
  help: 'Number of 401 responses',
  registers: [regg]
});
export default regg;
