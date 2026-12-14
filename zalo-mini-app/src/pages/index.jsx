
quoc huy
10:21 (0 phút trước)
đến tôi

import React, { useState, useEffect } from 'react';
import { Page, Box, Text, Button, Input, Select, Tabs, useSnackbar } from 'zmp-ui';
import { getLocation, openPhone } from 'zmp-sdk/apis';

const API_URL = 'https://dichvucong-cax.onrender.com';

export default function App() {
const { openSnackbar } = useSnackbar();
const [activeTab, setActiveTab] = useState('home');
const [officers, setOfficers] = useState([]);
const [cmsList, setCmsList] = useState([]);
const [lostList, setLostList] = useState([]);
const [loading, setLoading] = useState(false);

const [appForm, setAppForm] = useState({ citizen_name: '', phone: '', department: 'Cư trú / Căn cước', appointment_date: '', time_slot: 'Sáng (07h30 - 11h00)', note: '' });
const [repForm, setRepForm] = useState({ reporter_name: '', reporter_phone: '', incident_type: 'An ninh trật tự', description: '', location_text: '', latitude: null, longitude: null });
const [fbForm, setFbForm] = useState({ citizen_name: '', phone: '', category: 'Thủ tục hành chính', title: '', content: '' });
const [lostForm, setLostForm] = useState({ post_type: 'Tìm đồ thất lạc', title: '', description: '', location: '', contact_phone: '' });

useEffect(() => {
fetchPublicData();
}, []);

const fetchPublicData = async () => {
try {
const [resOff, resCms, resLost] = await Promise.all([
fetch(`${API_URL}/api/public/officers`).then(r => r.json()).catch(() => []),
fetch(`${API_URL}/api/public/cms`).then(r => r.json()).catch(() => []),
fetch(`${API_URL}/api/public/lost-found`).then(r => r.json()).catch(() => [])
]);
if (Array.isArray(resOff)) setOfficers(resOff);
if (Array.isArray(resCms)) setCmsList(resCms);
if (Array.isArray(resLost)) setLostList(resLost);
} catch (e) {
console.error(e);
}
};

const submitData = async (endpoint, payload, resetFn, successMsg) => {
setLoading(true);
try {
const res = await fetch(`${API_URL}${endpoint}`, {
method: 'POST',
headers: { 'Content-Type': 'application/json' },
body: JSON.stringify(payload)
});
const data = await res.json();
if (!res.ok) throw new Error(data.error || 'Gửi thất bại');
openSnackbar({ text: `${successMsg} (Mã: ${data.code || 'OK'})`, type: 'success', duration: 4000 });
resetFn();
fetchPublicData();
setActiveTab('home');
} catch (err) {
openSnackbar({ text: err.message, type: 'error' });
} finally {
setLoading(false);
}
};

const handleGetGPS = () => {
getLocation({
success: (data) => {
setRepForm({ ...repForm, latitude: data.latitude, longitude: data.longitude });
openSnackbar({ text: 'Đã lấy tọa độ vị trí hiện tại!', type: 'success' });
},
fail: () => openSnackbar({ text: 'Không thể lấy vị trí, vui lòng nhập địa chỉ tay.', type: 'warning' })
});
};

const handleCall = (phoneNumber) => {
if (!phoneNumber) return;
openPhone({ phoneNumber });
};

const cardStyle = { background: '#fff', borderRadius: 12, padding: 14, marginBottom: 12, boxShadow: '0 1px 4px rgba(0,0,0,0.08)' };

return (
<Page style={{ background: '#f1f5f9', paddingBottom: 70 }}>
<Box style={{ background: 'linear-gradient(135deg, #7f1d1d, #b91c1c)', color: '#fff', padding: '18px 16px' }}>
<Text.Title size="normal" style={{ color: '#fcd34d', textTransform: 'uppercase' }}>★ Công An Xã - Dịch Vụ Công</Text.Title>
<Text size="xSmall" style={{ color: '#fecaca', marginTop: 4 }}>Kết nối trực tuyến - Phục vụ nhân dân 24/7</Text>
</Box>

<Tabs activeKey={activeTab} onChange={setActiveTab} scrollable>
{/* 1. TRANG CHỦ */}
<Tabs.Tab key="home" label="Trang chủ">
<Box p={3}>
<Text.Title size="small" style={{ marginBottom: 10, color: '#991b1b' }}>Tiện ích trực tuyến</Text.Title>
<Box style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 16 }}>
<Button size="medium" style={{ background: '#b91c1c' }} onClick={() => setActiveTab('appointment')}>📅 Đặt lịch hẹn</Button>
<Button size="medium" style={{ background: '#dc2626' }} onClick={() => setActiveTab('report')}>🚨 Tố giác tội phạm</Button>
<Button size="medium" style={{ background: '#d97706' }} onClick={() => setActiveTab('feedback')}>💬 Phản ánh kiến nghị</Button>
<Button size="medium" style={{ background: '#0284c7' }} onClick={() => setActiveTab('lost')}>🔍 Tìm đồ / Nhặt được</Button>
</Box>

<Text.Title size="small" style={{ marginBottom: 10, color: '#991b1b' }}>Tin tức & Cảnh báo an ninh</Text.Title>
{cmsList.length === 0 ? (
<Text size="small" style={{ color: '#64748b' }}>Chưa có bài viết mới.</Text>
) : cmsList.map(item => (
<Box key={item.id} style={cardStyle}>
<Text size="xSmall" style={{ color: '#b91c1c', fontWeight: 'bold' }}>{item.category || 'Thông báo'}</Text>
<Text.Title size="small" style={{ marginTop: 2 }}>{item.title}</Text.Title>
<Text size="small" style={{ color: '#475569', marginTop: 4 }}>{item.summary || item.body}</Text>
</Box>
))}
</Box>
</Tabs.Tab>

{/* 2. ĐẶT LỊCH HẸN */}
<Tabs.Tab key="appointment" label="Đặt lịch hẹn">
<Box p={3}>
<Box style={cardStyle}>
<Text.Title size="small" style={{ color: '#991b1b', marginBottom: 12 }}>Đăng ký lịch làm việc</Text.Title>
<Input label="Họ và tên công dân *" value={appForm.citizen_name} onChange={e => setAppForm({ ...appForm, citizen_name: e.target.value })} />
<Box mt={3}><Input label="Số điện thoại *" type="number" value={appForm.phone} onChange={e => setAppForm({ ...appForm, phone: e.target.value })} /></Box>
<Box mt={3}>
<Select label="Lĩnh vực giải quyết" value={appForm.department} onChange={val => setAppForm({ ...appForm, department: val })}>
<Select.Option value="Cư trú / Căn cước" title="Cư trú / Căn cước" />
<Select.Option value="Xác nhận thông tin cư trú" title="Xác nhận thông tin cư trú" />
<Select.Option value="Đăng ký xe / Biển số" title="Đăng ký xe / Biển số" />
<Select.Option value="Phòng cháy chữa cháy" title="Phòng cháy chữa cháy" />
</Select>
</Box>
<Box mt={3}><Input label="Ngày hẹn (VD: 20/12/2026) *" value={appForm.appointment_date} onChange={e => setAppForm({ ...appForm, appointment_date: e.target.value })} /></Box>
<Box mt={3}>
<Select label="Khung giờ" value={appForm.time_slot} onChange={val => setAppForm({ ...appForm, time_slot: val })}>
<Select.Option value="Sáng (07h30 - 11h00)" title="Sáng (07h30 - 11h00)" />
<Select.Option value="Chiều (13h30 - 17h00)" title="Chiều (13h30 - 17h00)" />
</Select>
</Box>
<Box mt={3}><Input label="Nội dung cần giải quyết" value={appForm.note} onChange={e => setAppForm({ ...appForm, note: e.target.value })} /></Box>
<Box mt={4}>
<Button fullWidth loading={loading} style={{ background: '#b91c1c' }} onClick={() => submitData('/api/public/appointments', appForm, () => setAppForm({ ...appForm, citizen_name: '', phone: '', note: '' }), 'Đặt lịch hẹn thành công')}>
Gửi đăng ký lịch hẹn
</Button>
</Box>
</Box>
</Box>
</Tabs.Tab>

{/* 3. TỐ GIÁC TỘI PHẠM */}
<Tabs.Tab key="report" label="Tố giác">
<Box p={3}>
<Box style={cardStyle}>
<Text.Title size="small" style={{ color: '#dc2626', marginBottom: 12 }}>Tin báo tố giác tội phạm</Text.Title>
<Input label="Họ tên người báo (Để trống nếu ẩn danh)" value={repForm.reporter_name} onChange={e => setRepForm({ ...repForm, reporter_name: e.target.value })} />
<Box mt={3}><Input label="Số điện thoại liên hệ" type="number" value={repForm.reporter_phone} onChange={e => setRepForm({ ...repForm, reporter_phone: e.target.value })} /></Box>
<Box mt={3}><Input label="Loại vụ việc *" value={repForm.incident_type} onChange={e => setRepForm({ ...repForm, incident_type: e.target.value })} /></Box>
<Box mt={3}><Input.TextArea label="Nội dung chi tiết vụ việc *" value={repForm.description} onChange={e => setRepForm({ ...repForm, description: e.target.value })} /></Box>
<Box mt={3}><Input label="Địa điểm xảy ra" value={repForm.location_text} onChange={e => setRepForm({ ...repForm, location_text: e.target.value })} /></Box>
<Box mt={2}>
<Button size="small" variant="secondary" onClick={handleGetGPS}>
📍 {repForm.latitude ? `Đã gắn tọa độ (${repForm.latitude.toFixed(4)}, ${repForm.longitude.toFixed(4)})` : 'Đính kèm vị trí GPS hiện tại'}
</Button>
</Box>
<Box mt={4}>
<Button fullWidth loading={loading} style={{ background: '#dc2626' }} onClick={() => submitData('/api/public/crime-reports', { ...repForm, reporter_name: repForm.reporter_name || 'Ẩn danh' }, () => setRepForm({ ...repForm, description: '', location_text: '' }), 'Đã gửi tin báo khẩn')}>
Gửi tin tố giác ngay
</Button>
</Box>
</Box>
</Box>
</Tabs.Tab>

{/* 4. PHẢN ÁNH KIẾN NGHỊ */}
<Tabs.Tab key="feedback" label="Phản ánh">
<Box p={3}>
<Box style={cardStyle}>
<Text.Title size="small" style={{ color: '#d97706', marginBottom: 12 }}>Gửi phản ánh, kiến nghị</Text.Title>
<Input label="Họ và tên *" value={fbForm.citizen_name} onChange={e => setFbForm({ ...fbForm, citizen_name: e.target.value })} />
<Box mt={3}><Input label="Số điện thoại *" type="number" value={fbForm.phone} onChange={e => setFbForm({ ...fbForm, phone: e.target.value })} /></Box>
<Box mt={3}><Input label="Tiêu đề phản ánh *" value={fbForm.title} onChange={e => setFbForm({ ...fbForm, title: e.target.value })} /></Box>
<Box mt={3}><Input.TextArea label="Nội dung kiến nghị *" value={fbForm.content} onChange={e => setFbForm({ ...fbForm, content: e.target.value })} /></Box>
<Box mt={4}>
<Button fullWidth loading={loading} style={{ background: '#d97706' }} onClick={() => submitData('/api/public/feedbacks', fbForm, () => setFbForm({ ...fbForm, title: '', content: '' }), 'Đã gửi phản ánh')}>
Gửi phản ánh kiến nghị
</Button>
</Box>
</Box>
</Box>
</Tabs.Tab>

{/* 5. TÌM ĐỒ / NHẶT ĐƯỢC */}
<Tabs.Tab key="lost" label="Tìm đồ">
<Box p={3}>
<Box style={cardStyle}>
<Text.Title size="small" style={{ color: '#0284c7', marginBottom: 10 }}>Đăng tin tìm đồ / Nhặt được tài sản</Text.Title>
<Select label="Loại tin" value={lostForm.post_type} onChange={val => setLostForm({ ...lostForm, post_type: val })}>
<Select.Option value="Tìm đồ thất lạc" title="Tìm đồ thất lạc" />
<Select.Option value="Nhặt được tài sản" title="Nhặt được tài sản" />
</Select>
<Box mt={3}><Input label="Tên tài sản / Giấy tờ *" value={lostForm.title} onChange={e => setLostForm({ ...lostForm, title: e.target.value })} /></Box>
<Box mt={3}><Input label="Mô tả & Khu vực rơi/nhặt" value={lostForm.description} onChange={e => setLostForm({ ...lostForm, description: e.target.value })} /></Box>
<Box mt={3}><Input label="Số điện thoại liên hệ *" type="number" value={lostForm.contact_phone} onChange={e => setLostForm({ ...lostForm, contact_phone: e.target.value })} /></Box>
<Box mt={3}>
<Button fullWidth loading={loading} onClick={() => submitData('/api/public/lost-found', lostForm, () => setLostForm({ ...lostForm, title: '', description: '' }), 'Đã đăng tin tìm đồ')}>
Đăng tin lên bảng tin
</Button>
</Box>
</Box>

<Text.Title size="small" style={{ margin: '12px 0 8px' }}>Danh sách tin đang hiển thị</Text.Title>
{lostList.map(item => (
<Box key={item.id} style={cardStyle}>
<Text size="xSmall" style={{ color: '#0284c7', fontWeight: 'bold' }}>[{item.post_type}]</Text>
<Text.Title size="small">{item.title}</Text.Title>
<Text size="small" style={{ color: '#475569' }}>{item.description}</Text>
<Text size="xSmall" style={{ marginTop: 4, fontWeight: 'bold' }}>Liên hệ: {item.contact_phone}</Text>
</Box>
))}
</Box>
</Tabs.Tab>

{/* 6. CẢNH SÁT KHU VỰC */}
<Tabs.Tab key="officers" label="Cảnh sát KV">
<Box p={3}>
<Text.Title size="small" style={{ marginBottom: 10, color: '#991b1b' }}>Danh bạ Cảnh sát khu vực phụ trách địa bàn</Text.Title>
{officers.length === 0 ? (
<Text size="small" style={{ color: '#64748b' }}>Chưa cập nhật danh bạ.</Text>
) : officers.map(off => (
<Box key={off.id} style={{ ...cardStyle, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
<Box>
<Text.Title size="small">{off.rank} {off.full_name}</Text.Title>
<Text size="small" style={{ color: '#b91c1c', fontWeight: 'bold' }}>Địa bàn: {off.village}</Text>
<Text size="xSmall" style={{ color: '#64748b' }}>{off.duties}</Text>
</Box>
<Button size="small" style={{ background: '#16a34a' }} onClick={() => handleCall(off.phone)}>
📞 Gọi
</Button>
</Box>
))}
</Box>
</Tabs.Tab>
</Tabs>
</Page>
);
}