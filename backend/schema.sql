-- 1. Bảng users: Lưu thông tin công dân & phân quyền cán bộ theo tổ công tác
CREATE TABLE IF NOT EXISTS public.users (
  id BIGSERIAL PRIMARY KEY,
  zalo_id VARCHAR(100) UNIQUE NOT NULL,
  full_name VARCHAR(150) NOT NULL,
  phone VARCHAR(20),
  address TEXT,
  role VARCHAR(20) NOT NULL DEFAULT 'citizen' CHECK (role IN ('citizen', 'staff', 'admin')),
  team VARCHAR(50),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Bảng appointments: Quản lý đặt lịch làm việc và trạng thái xử lý
CREATE TABLE IF NOT EXISTS public.appointments (
  id BIGSERIAL PRIMARY KEY,
  code VARCHAR(30) UNIQUE NOT NULL,
  zalo_id VARCHAR(100) NOT NULL,
  citizen_name VARCHAR(150) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  department VARCHAR(100) NOT NULL,
  date DATE NOT NULL,
  time_slot VARCHAR(50) NOT NULL,
  note TEXT,
  assigned_to VARCHAR(150),
  status VARCHAR(30) NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Bảng crime_reports: Tiếp nhận tố giác tội phạm kèm tọa độ GPS
CREATE TABLE IF NOT EXISTS public.crime_reports (
  id BIGSERIAL PRIMARY KEY,
  code VARCHAR(30) UNIQUE NOT NULL,
  zalo_id VARCHAR(100) NOT NULL,
  incident_type VARCHAR(100) NOT NULL,
  description TEXT NOT NULL,
  occurred_date DATE,
  occurred_time TIME,
  location_text TEXT,
  lat DOUBLE PRECISION,
  lng DOUBLE PRECISION,
  status VARCHAR(30) NOT NULL DEFAULT 'received',
  handler_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Bảng feedbacks: Quản lý góp ý - phản ánh & ảnh đính kèm
CREATE TABLE IF NOT EXISTS public.feedbacks (
  id BIGSERIAL PRIMARY KEY,
  code VARCHAR(30) UNIQUE NOT NULL,
  zalo_id VARCHAR(100) NOT NULL,
  category VARCHAR(20) NOT NULL CHECK (category IN ('TTHC', 'ANTT')),
  title VARCHAR(255) NOT NULL,
  content TEXT NOT NULL,
  images_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  status VARCHAR(30) NOT NULL DEFAULT 'pending',
  reply_content TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Bảng lost_found: Quản lý & kiểm duyệt tin báo mất - nhặt được
CREATE TABLE IF NOT EXISTS public.lost_found (
  id BIGSERIAL PRIMARY KEY,
  code VARCHAR(30) UNIQUE NOT NULL,
  type VARCHAR(10) NOT NULL CHECK (type IN ('lost', 'found')),
  title VARCHAR(255) NOT NULL,
  description TEXT,
  location TEXT,
  contact_phone VARCHAR(20),
  image_url TEXT,
  is_approved BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Bảng officers: Danh bạ Công an khu vực phụ trách từng thôn (8 thôn)
CREATE TABLE IF NOT EXISTS public.officers (
  id BIGSERIAL PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  rank VARCHAR(50),
  village VARCHAR(100) NOT NULL,
  phone VARCHAR(20),
  zalo_link TEXT,
  duties TEXT,
  avatar_color VARCHAR(20) DEFAULT '#1d4ed8'
);

-- 7. Bảng procedures: Danh mục Thông tin - hướng dẫn TTHC
CREATE TABLE IF NOT EXISTS public.procedures (
  id BIGSERIAL PRIMARY KEY,
  category VARCHAR(100) NOT NULL,
  title VARCHAR(255) NOT NULL,
  summary TEXT,
  requirements TEXT,
  processing_time VARCHAR(100),
  fee VARCHAR(100)
);

-- 8. Bảng cms: Quản lý Banner cảnh báo, Tin tức & Hỏi đáp
CREATE TABLE IF NOT EXISTS public.cms (
  id BIGSERIAL PRIMARY KEY,
  type VARCHAR(20) NOT NULL CHECK (type IN ('warning', 'news', 'faq')),
  category VARCHAR(100),
  title VARCHAR(255) NOT NULL,
  content TEXT NOT NULL,
  is_pinned BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Chỉ mục hỗ trợ tra cứu nhanh theo mã, trạng thái và ghim tin
CREATE INDEX IF NOT EXISTS idx_appointments_code ON public.appointments(code);
CREATE INDEX IF NOT EXISTS idx_crime_reports_code ON public.crime_reports(code);
CREATE INDEX IF NOT EXISTS idx_feedbacks_code ON public.feedbacks(code);
CREATE INDEX IF NOT EXISTS idx_lost_found_approved ON public.lost_found(is_approved);
CREATE INDEX IF NOT EXISTS idx_cms_type_pinned ON public.cms(type, is_pinned DESC);