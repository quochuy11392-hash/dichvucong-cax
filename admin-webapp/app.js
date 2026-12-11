const API_URL = 'https://dichvucong-cax.onrender.com';
let token = localStorage.getItem('cax_token');
let currentTab = 'appointments';
let store = { appointments: [], reports: [], feedbacks: [], lostFound: [], officers: [], cms: [] };

if (token) showDashboard();

document.getElementById('login-form').addEventListener('submit', async (e) => {
e.preventDefault();
const btn = document.getElementById('btn-login');
const errEl = document.getElementById('login-error');
btn.textContent = 'Đang kết nối...';
errEl.style.display = 'none';

try {
const res = await fetch(`${API_URL}/api/admin/login`, {
method: 'POST',
headers: { 'Content-Type': 'application/json' },
body: JSON.stringify({
username: document.getElementById('username').value,
password: document.getElementById('password').value
})
});
const data = await res.json();
if (!res.ok) throw new Error(data.error || 'Sai tên đăng nhập hoặc mật khẩu');

token = data.token;
localStorage.setItem('cax_token', token);
localStorage.setItem('cax_user', JSON.stringify(data.user));
showDashboard();
} catch (err) {
errEl.textContent = err.message;
errEl.style.display = 'block';
} finally {
btn.textContent = 'Đăng nhập hệ thống';
}
});

function showDashboard() {
document.getElementById('login-screen').style.display = 'none';
document.getElementById('dashboard-screen').style.display = 'flex';
const user = JSON.parse(localStorage.getItem('cax_user') || '{}');
if (user.full_name) {
document.getElementById('staff-info').textContent = `${user.rank || ''} ${user.full_name}`;
}
loadAllData();
}

function logout() {
localStorage.removeItem('cax_token');
localStorage.removeItem('cax_user');
location.reload();
}

async function loadAllData() {
try {
const res = await fetch(`${API_URL}/api/admin/all-records`, {
headers: { Authorization: `Bearer ${token}` }
});
if (res.status === 401) return logout();
store = await res.json();

document.getElementById('badge-appointments').textContent = store.appointments.length;
document.getElementById('badge-reports').textContent = store.reports.length;
document.getElementById('badge-feedbacks').textContent = store.feedbacks.length;
document.getElementById('badge-lostFound').textContent = store.lostFound.length;
renderTab();
} catch (err) {
document.getElementById('content-area').innerHTML = `<p style="color:#dc2626;padding:16px;">Lỗi kết nối máy chủ: ${err.message}</p>`;
}
}

function switchTab(tab) {
currentTab = tab;
document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
document.getElementById(`tab-${tab}`).classList.add('active');

const titles = {
appointments: 'Danh sách Lịch hẹn làm việc',
reports: 'Tiếp nhận Tố giác tội phạm',
feedbacks: 'Phản ánh kiến nghị của công dân',
lostFound: 'Tin báo Tìm đồ thất lạc / Nhặt được',
cms: 'Quản lý Tin tức & Hướng dẫn thủ tục',
officers: 'Danh bạ Cảnh sát khu vực'
};
document.getElementById('page-title').textContent = titles[tab];
document.getElementById('btn-add-new').style.display = ['cms', 'officers'].includes(tab) ? 'inline-block' : 'none';
renderTab();
}

function renderTab() {
const area = document.getElementById('content-area');
const rows = store[currentTab] || [];

if (!rows.length) {
area.innerHTML = `<p class="empty-msg">Chưa có dữ liệu trong mục này.</p>`;
return;
}

let html = '<table class="data-table"><thead><tr>';
if (currentTab === 'appointments') {
html += '<th>Mã HS</th><th>Công dân</th><th>Lĩnh vực</th><th>Thời gian hẹn</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>';
html += rows.map(r => `<tr>
<td><b>${r.code}</b></td>
<td><b>${r.citizen_name}</b><br><small>${r.phone}</small></td>
<td>${r.department}<br><small>${r.note || ''}</small></td>
<td>${r.time_slot}<br><small>${r.appointment_date}</small></td>
<td><span class="badge badge-warn">${r.status}</span></td>
<td><button class="btn-link" onclick='openProcess("appointments", ${JSON.stringify(r)})'>Xử lý</button></td>
</tr>`).join('');
} else if (currentTab === 'reports') {
html += '<th>Mã tin</th><th>Vụ việc</th><th>Nội dung & Địa điểm</th><th>Người báo</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>';
html += rows.map(r => `<tr>
<td><b>${r.code}</b></td>
<td>${r.incident_type}</td>
<td>${r.description}<br><small>Địa điểm: ${r.location_text || 'Không rõ'}</small>
${r.latitude ? `<a href="https://google.com{r.latitude},${r.longitude}" target="_blank" class="btn-link">[Bản đồ]</a>` : ''}</td>
<td>${r.reporter_name}<br><small>${r.reporter_phone || ''}</small></td>
<td><span class="badge badge-danger">${r.status}</span></td>
<td><button class="btn-link" onclick='openProcess("reports", ${JSON.stringify(r)})'>Thụ lý</button></td>
</tr>`).join('');
} else if (currentTab === 'feedbacks') {
html += '<th>Mã PA</th><th>Tiêu đề & Nội dung</th><th>Công dân</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>';
html += rows.map(r => `<tr>
<td><b>${r.code}</b></td>
<td><b>[${r.category}] ${r.title}</b><br><small>${r.content}</small></td>
<td>${r.citizen_name}<br><small>${r.phone || ''}</small></td>
<td><span class="badge badge-info">${r.status}</span></td>
<td><button class="btn-link" onclick='openProcess("feedbacks", ${JSON.stringify(r)})'>Trả lời</button></td>
</tr>`).join('');
} else if (currentTab === 'lostFound') {
html += '<th>Mã tin</th><th>Loại tin</th><th>Tiêu đề & Mô tả</th><th>Liên hệ</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>';
html += rows.map(r => `<tr>
<td><b>${r.code}</b></td>
<td>${r.post_type}</td>
<td><b>${r.title}</b><br><small>${r.description}</small></td>
<td>${r.contact_phone}</td>
<td><span class="badge">${r.status}</span></td>
<td><button class="btn-link" onclick='openProcess("lostFound", ${JSON.stringify(r)})'>Cập nhật</button></td>
</tr>`).join('');
} else if (currentTab === 'cms') {
html += '<th>Chuyên mục</th><th>Tiêu đề</th><th>Ghim</th><th>Xóa</th></tr></thead><tbody>';
html += rows.map(r => `<tr>
<td>${r.category || r.content_type}</td>
<td><b>${r.title}</b></td>
<td>${r.is_pinned ? 'Đã ghim' : '-'}</td>
<td><button class="btn-danger-link" onclick="deleteCms(${r.id})">Xóa</button></td>
</tr>`).join('');
} else if (currentTab === 'officers') {
html += '<th>Cấp bậc & Họ tên</th><th>Địa bàn</th><th>Số điện thoại</th><th>Nhiệm vụ</th></tr></thead><tbody>';
html += rows.map(r => `<tr>
<td><b>${r.rank} ${r.full_name}</b></td>
<td>${r.village}</td>
<td>${r.phone}</td>
<td>${r.duties || ''}</td>
</tr>`).join('');
}
html += '</tbody></table>';
area.innerHTML = html;
}

function openProcess(type, item) {
document.getElementById('proc-type').value = type;
document.getElementById('proc-id').value = item.id;
document.getElementById('proc-status').value = item.status;
document.getElementById('proc-assigned').value = item.assigned_to || '';
document.getElementById('proc-note').value = item.staff_note || item.handler_note || item.reply_content || '';

document.getElementById('proc-assign-wrap').style.display = ['appointments', 'reports'].includes(type) ? 'block' : 'none';
document.getElementById('proc-note-wrap').style.display = type === 'lostFound' ? 'none' : 'block';
document.getElementById('process-modal').style.display = 'flex';
}

function openCreateModal() {
if (currentTab === 'cms') document.getElementById('cms-modal').style.display = 'flex';
if (currentTab === 'officers') document.getElementById('officer-modal').style.display = 'flex';
}

function closeModal(id) {
document.getElementById(id).style.display = 'none';
}

document.getElementById('process-form').addEventListener('submit', async (e) => {
e.preventDefault();
const type = document.getElementById('proc-type').value;
const id = document.getElementById('proc-id').value;
await fetch(`${API_URL}/api/admin/records/${type}/${id}`, {
method: 'PATCH',
headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
body: JSON.stringify({
status: document.getElementById('proc-status').value,
assigned_to: document.getElementById('proc-assigned').value,
note: document.getElementById('proc-note').value
})
});
closeModal('process-modal');
loadAllData();
});

document.getElementById('cms-form').addEventListener('submit', async (e) => {
e.preventDefault();
await fetch(`${API_URL}/api/admin/cms`, {
method: 'POST',
headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
body: JSON.stringify({
content_type: document.getElementById('cms-type').value,
category: document.getElementById('cms-category').value,
title: document.getElementById('cms-title').value,
summary: document.getElementById('cms-summary').value,
body: document.getElementById('cms-body').value,
is_pinned: document.getElementById('cms-pinned').checked
})
});
e.target.reset();
closeModal('cms-modal');
loadAllData();
});

async function deleteCms(id) {
if (!confirm('Xác nhận xóa bài viết này?')) return;
await fetch(`${API_URL}/api/admin/cms/${id}`, {
method: 'DELETE',
headers: { Authorization: `Bearer ${token}` }
});
loadAllData();
}

document.getElementById('officer-form').addEventListener('submit', async (e) => {
e.preventDefault();
await fetch(`${API_URL}/api/admin/officers`, {
method: 'POST',
headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
body: JSON.stringify({
rank: document.getElementById('off-rank').value,
full_name: document.getElementById('off-name').value,
village: document.getElementById('off-village').value,
phone: document.getElementById('off-phone').value,
duties: document.getElementById('off-duties').value
})
});
e.target.reset();
closeModal('officer-modal');
loadAllData();
});