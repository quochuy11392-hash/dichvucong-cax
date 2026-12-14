CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Xóa các bảng cũ chưa đồng bộ (nếu có)
DROP TABLE IF EXISTS public.staff_users, public.appointments, public.crime_reports, public.feedbacks, public.lost_found, public.officers, public.cms_contents CASCADE;

-- 1. Bảng tài khoản cán bộ (Khớp /api/admin/login)
CREATE TABLE public.staff_users (
id BIGSERIAL PRIMARY KEY,
username VARCHAR(100) UNIQUE NOT NULL,
password_hash TEXT NOT NULL,
full_name VARCHAR(150) NOT NULL,
rank VARCHAR(50),
team VARCHAR(100),
role VARCHAR(30) DEFAULT 'admin',
created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Bảng lịch hẹn làm việc (Khớp /api/public/appointments)
CREATE TABLE public.appointments (
id BIGSERIAL PRIMARY KEY,
code VARCHAR(30) UNIQUE NOT NULL,
zalo_id VARCHAR(100),
citizen_name VARCHAR(150) NOT NULL,
phone VARCHAR(20) NOT NULL,
department VARCHAR(100) NOT NULL,
appointment_date VARCHAR(50) NOT NULL,
time_slot VARCHAR(50) NOT NULL,
note TEXT,
assigned_to VARCHAR(150),
staff_note TEXT,
status VARCHAR(50) DEFAULT 'Chờ tiếp nhận',
created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Bảng tố giác tội phạm (Khớp /api/public/crime-reports)
CREATE TABLE public.crime_reports (
id BIGSERIAL PRIMARY KEY,
code VARCHAR(30) UNIQUE NOT NULL,
zalo_id VARCHAR(100),
reporter_name VARCHAR(150) DEFAULT 'Ẩn danh',
reporter_phone VARCHAR(20),
incident_type VARCHAR(150) NOT NULL,
description TEXT NOT NULL,
occurred_date VARCHAR(50),
occurred_time VARCHAR(50),
location_text TEXT,
latitude DOUBLE PRECISION,
longitude DOUBLE PRECISION,
assigned_to VARCHAR(150),
handler_note TEXT,
status VARCHAR(50) DEFAULT 'Chờ tiếp nhận',
created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Bảng phản ánh kiến nghị (Khớp /api/public/feedbacks)
CREATE TABLE public.feedbacks (
id BIGSERIAL PRIMARY KEY,
code VARCHAR(30) UNIQUE NOT NULL,
zalo_id VARCHAR(100),
citizen_name VARCHAR(150) DEFAULT 'Công dân',
phone VARCHAR(20),
category VARCHAR(100),
title VARCHAR(255) NOT NULL,
content TEXT NOT NULL,
images JSONB DEFAULT '[]'::jsonb,
reply_content TEXT,
status VARCHAR(50) DEFAULT 'Chờ tiếp nhận',
created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Bảng tìm đồ / nhặt được (Khớp /api/public/lost-found)
CREATE TABLE public.lost_found (
id BIGSERIAL PRIMARY KEY,
code VARCHAR(30) UNIQUE NOT NULL,
zalo_id VARCHAR(100),
post_type VARCHAR(50) NOT NULL,
title VARCHAR(255) NOT NULL,
description TEXT,
location TEXT,
contact_phone VARCHAR(20),
image_url TEXT,
status VARCHAR(50) DEFAULT 'Đang hiển thị',
created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Bảng danh bạ Cảnh sát khu vực (Khớp /api/admin/officers)
CREATE TABLE public.officers (
id BIGSERIAL PRIMARY KEY,
full_name VARCHAR(150) NOT NULL,
rank VARCHAR(50),
village VARCHAR(100) NOT NULL,
phone VARCHAR(20),
zalo_id VARCHAR(100),
duties TEXT,
sort_order INT DEFAULT 0,
created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Bảng tin tức & hướng dẫn thủ tục (Khớp /api/admin/cms)
CREATE TABLE public.cms_contents (
id BIGSERIAL PRIMARY KEY,
content_type VARCHAR(50) NOT NULL,
category VARCHAR(100),
title VARCHAR(255) NOT NULL,
summary TEXT,
body TEXT NOT NULL,
is_pinned BOOLEAN DEFAULT FALSE,
created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tạo sẵn tài khoản Admin (Tài khoản: admin | Mật khẩu: 123456)
INSERT INTO public.staff_users (username, password_hash, full_name, rank, team, role)
VALUES ('admin', crypt('123456', gen_salt('bf')), 'Quản trị viên Hệ thống', 'Đại úy', 'Tổng hợp', 'admin')
VALUES ('admin', '$2a$10$BRjIcr7vCBbfVlHkBuvAFu8vHhlBmsA8jTGdr0naTogl2qDpld2Rm', 'Quản trị viên Hệ thống', 'Đại úy', 'Tổng hợp', 'admin')
ON CONFLICT (username)
DO UPDATE SET password_hash = EXCLUDED.password_hash;