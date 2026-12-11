require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const app = express();
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

if (!fs.existsSync('./uploads')) fs.mkdirSync('./uploads');

// Kết nối PostgreSQL Supabase (hỗ trợ SSL)
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL?.includes('supabase') ? { rejectUnauthorized: false } : false
});

const JWT_SECRET = process.env.JWT_SECRET || 'cax_secret_key_2026';

const storage = multer.diskStorage({
  destination: (_, __, cb) => cb(null, 'uploads/'),
  filename: (_, file, cb) => cb(null, `${Date.now()}-${file.originalname.replace(/\s+/g, '_')}`)
});
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } });

function generateCode(prefix) {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${dateStr}-${rand}`;
}

async function notifyTelegram(message) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return;
  try {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text: message, parse_mode: 'HTML' })
    });
  } catch (err) {
    console.error('Telegram error:', err.message);
  }
}

function authStaff(req, res, next) {
  const header = req.headers.authorization;
  if (!header) return res.status(401).json({ error: 'Chưa đăng nhập' });
  try {
    req.staff = jwt.verify(header.split(' ')[1], JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Phiên đăng nhập hết hạn' });
  }
}

// Health check cho Render
app.get('/', (_, res) => res.json({ status: 'OK', service: 'Dich vu cong Cong an xa API' }));

// ==================== API CÔNG DÂN (ZALO MINI APP) ====================

app.get('/api/public/init', async (_, res) => {
  try {
    const [officers, cms, lostFound] = await Promise.all([
      pool.query('SELECT * FROM officers ORDER BY sort_order ASC, id ASC'),
      pool.query('SELECT * FROM cms_contents ORDER BY is_pinned DESC, created_at DESC'),
      pool.query("SELECT * FROM lost_found WHERE status = 'Đang hiển thị' ORDER BY created_at DESC")
    ]);
    res.json({ officers: officers.rows, cms: cms.rows, lostFound: lostFound.rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/public/upload', upload.array('files', 5), (req, res) => {
  const baseUrl = `${req.protocol}://${req.get('host')}`;
  const urls = (req.files || []).map(f => `${baseUrl}/uploads/${f.filename}`);
  res.json({ urls });
});

app.post('/api/public/appointments', async (req, res) => {
  try {
    const { zalo_id, citizen_name, phone, department, appointment_date, time_slot, note } = req.body;
    const code = generateCode('LH');
    const result = await pool.query(
      `INSERT INTO appointments (code, zalo_id, citizen_name, phone, department, appointment_date, time_slot, note)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [code, zalo_id || '', citizen_name, phone, department, appointment_date, time_slot, note || '']
    );
    await notifyTelegram(`📅 <b>LỊCH HẸN MỚI [${code}]</b>\n• Công dân: ${citizen_name} (${phone})\n• Lĩnh vực: ${department}\n• Thời gian: ${time_slot} ngày ${appointment_date}`);
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/public/crime-reports', async (req, res) => {
  try {
    const { zalo_id, reporter_name, reporter_phone, incident_type, description, occurred_date, occurred_time, location_text, latitude, longitude } = req.body;
    const code = generateCode('TG');
    const result = await pool.query(
      `INSERT INTO crime_reports (code, zalo_id, reporter_name, reporter_phone, incident_type, description, occurred_date, occurred_time, location_text, latitude, longitude)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
      [code, zalo_id || '', reporter_name || 'Ẩn danh', reporter_phone || '', incident_type, description, occurred_date || '', occurred_time || '', location_text || '', latitude || null, longitude || null]
    );
    const mapLink = latitude && longitude ? `\n• GPS: https://maps.google.com/?q=${latitude},${longitude}` : '';
    await notifyTelegram(`🚨 <b>TỐ GIÁC TỘI PHẠM [${code}]</b>\n• Vụ việc: ${incident_type}\n• Địa điểm: ${location_text || 'Chưa rõ'}${mapLink}\n• Mô tả: ${description}`);
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/public/feedbacks', async (req, res) => {
  try {
    const { zalo_id, citizen_name, phone, category, title, content, images } = req.body;
    const code = generateCode('PA');
    const result = await pool.query(
      `INSERT INTO feedbacks (code, zalo_id, citizen_name, phone, category, title, content, images)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [code, zalo_id || '', citizen_name || 'Công dân', phone || '', category, title, content, JSON.stringify(images || [])]
    );
    await notifyTelegram(`📝 <b>PHẢN ÁNH MỚI [${code}]</b>\n• Mục: ${category}\n• Tiêu đề: ${title}\n• Người gửi: ${citizen_name || 'Công dân'} (${phone || 'N/A'})`);
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/public/lost-found', async (req, res) => {
  try {
    const { zalo_id, post_type, title, description, location, contact_phone, image_url } = req.body;
    const code = generateCode('MN');
    const result = await pool.query(
      `INSERT INTO lost_found (code, zalo_id, post_type, title, description, location, contact_phone, image_url)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [code, zalo_id || '', post_type, title, description, location || '', contact_phone, image_url || '']
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/public/my-records', async (req, res) => {
  try {
    const { zalo_id = '', phone = '' } = req.query;
    const [appointments, feedbacks, reports, lostFound] = await Promise.all([
      pool.query('SELECT * FROM appointments WHERE (zalo_id=$1 AND $1<>\'\') OR (phone=$2 AND $2<>\'\') ORDER BY created_at DESC', [zalo_id, phone]),
      pool.query('SELECT * FROM feedbacks WHERE (zalo_id=$1 AND $1<>\'\') OR (phone=$2 AND $2<>\'\') ORDER BY created_at DESC', [zalo_id, phone]),
      pool.query('SELECT * FROM crime_reports WHERE (zalo_id=$1 AND $1<>\'\') OR (reporter_phone=$2 AND $2<>\'\') ORDER BY created_at DESC', [zalo_id, phone]),
      pool.query('SELECT * FROM lost_found WHERE (zalo_id=$1 AND $1<>\'\') OR (contact_phone=$2 AND $2<>\'\') ORDER BY created_at DESC', [zalo_id, phone])
    ]);
    res.json({ appointments: appointments.rows, feedbacks: feedbacks.rows, reports: reports.rows, lostFound: lostFound.rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==================== API CÁN BỘ (WEBAPP QUẢN LÝ) ====================

app.post('/api/admin/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    const userRes = await pool.query('SELECT * FROM staff_users WHERE username=$1', [username]);
    const user = userRes.rows[0];
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ error: 'Sai tên đăng nhập hoặc mật khẩu' });
    }
    const token = jwt.sign({ id: user.id, full_name: user.full_name, team: user.team, role: user.role }, JWT_SECRET, { expiresIn: '24h' });
    res.json({ token, user: { full_name: user.full_name, rank: user.rank, team: user.team, role: user.role } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/admin/all-records', authStaff, async (_, res) => {
  try {
    const [appointments, reports, feedbacks, lostFound, officers, cms] = await Promise.all([
      pool.query('SELECT * FROM appointments ORDER BY created_at DESC'),
      pool.query('SELECT * FROM crime_reports ORDER BY created_at DESC'),
      pool.query('SELECT * FROM feedbacks ORDER BY created_at DESC'),
      pool.query('SELECT * FROM lost_found ORDER BY created_at DESC'),
      pool.query('SELECT * FROM officers ORDER BY sort_order ASC, id ASC'),
      pool.query('SELECT * FROM cms_contents ORDER BY is_pinned DESC, created_at DESC')
    ]);
    res.json({
      appointments: appointments.rows,
      reports: reports.rows,
      feedbacks: feedbacks.rows,
      lostFound: lostFound.rows,
      officers: officers.rows,
      cms: cms.rows
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/admin/records/:type/:id', authStaff, async (req, res) => {
  try {
    const { type, id } = req.params;
    const { status, assigned_to, note } = req.body;
    const map = {
      appointments: { table: 'appointments', noteCol: 'staff_note', assignCol: 'assigned_to' },
      reports: { table: 'crime_reports', noteCol: 'handler_note', assignCol: 'assigned_to' },
      feedbacks: { table: 'feedbacks', noteCol: 'reply_content', assignCol: null },
      lostFound: { table: 'lost_found', noteCol: null, assignCol: null }
    };
    const cfg = map[type];
    if (!cfg) return res.status(400).json({ error: 'Loại hồ sơ không hợp lệ' });

    let q = `UPDATE ${cfg.table} SET status=$1`;
    const p = [status];
    if (cfg.assignCol && assigned_to !== undefined) { p.push(assigned_to); q += `, ${cfg.assignCol}=$${p.length}`; }
    if (cfg.noteCol && note !== undefined) { p.push(note); q += `, ${cfg.noteCol}=$${p.length}`; }
    p.push(id);
    q += ` WHERE id=$${p.length} RETURNING *`;

    const result = await pool.query(q, p);
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/admin/cms', authStaff, async (req, res) => {
  try {
    const { content_type, category, title, summary, body, is_pinned } = req.body;
    const result = await pool.query(
      `INSERT INTO cms_contents (content_type, category, title, summary, body, is_pinned) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [content_type, category || '', title, summary || '', body, !!is_pinned]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/admin/cms/:id', authStaff, async (req, res) => {
  await pool.query('DELETE FROM cms_contents WHERE id=$1', [req.params.id]);
  res.json({ ok: true });
});

app.post('/api/admin/officers', authStaff, async (req, res) => {
  try {
    const { full_name, rank, village, phone, zalo_id, duties } = req.body;
    const result = await pool.query(
      `INSERT INTO officers (full_name, rank, village, phone, zalo_id, duties) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [full_name, rank, village, phone, zalo_id || '', duties || '']
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`Server chay tai cong ${PORT}`));