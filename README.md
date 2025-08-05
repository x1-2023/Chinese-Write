# HanziWriter - Ứng dụng luyện viết chữ Hán

## Cài đặt

1. Clone dự án:
```bash
git clone <repository-url>
cd Chinese\ Writer
```

2. Cài đặt dependencies:
```bash
pnpm install
```

3. Cấu hình environment variables:
```bash
cp .env.example .env
```

4. Thêm API key vào file `.env`:
```env
GEMINI_API_KEY=your_actual_gemini_api_key_here
```

## Cách lấy Gemini API Key

1. Truy cập [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Đăng nhập bằng tài khoản Google
3. Tạo API key mới
4. Copy API key và paste vào file `.env`

## Chạy ứng dụng

### Development mode:
```bash
pnpm dev
```

### Production build:
```bash
pnpm build
pnpm start
```

## Tính năng

- ✅ Luyện viết chữ Hán với hướng dẫn từng nét
- ✅ Nhận dạng ký tự tự do
- ✅ Thông tin chi tiết về ký tự (pinyin, nghĩa, ví dụ)
- ✅ Giao diện responsive
- ✅ Dark/Light mode

## Công nghệ sử dụng

- **Frontend**: Next.js 15, React 19, TypeScript
- **UI Components**: Radix UI, Tailwind CSS
- **AI**: Google Gemini API
- **Package Manager**: pnpm

## Cấu trúc dự án

```
├── app/                    # Next.js App Router
│   ├── api/               # API routes
│   ├── recognition/       # Trang nhận dạng ký tự
│   └── layout.tsx         # Layout chính
├── components/            # React components
│   ├── ui/               # UI components (Radix UI)
│   └── navigation.tsx    # Navigation component
├── hooks/                 # Custom React hooks
├── lib/                   # Utilities
├── public/               # Static assets
└── styles/               # CSS files
```

## Môi trường phát triển

- Node.js 18+
- pnpm (khuyến nghị)
- VS Code với các extension:
  - TypeScript
  - Tailwind CSS IntelliSense
  - ES7+ React/Redux/React-Native snippets

## License

MIT
