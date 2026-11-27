# Vehicle Management — Zalo Mini App (TIQN)

Hệ thống quản lý xe đưa đón nội bộ tích hợp Zalo Mini App + ERPNext.

## Tài liệu

| File | Nội dung |
|---|---|
| [`MINIAPP_README.md`](./MINIAPP_README.md) | **Kỹ thuật Mini App** — cấu trúc, routing, API layer, conventions |
| [`ERPNEXT_README.md`](./ERPNEXT_README.md) | **Kỹ thuật Server** — kiến trúc ERPNext, business rules, bẫy đã gặp |
| [`ERPNEXT_SERVER_VEHICLE_PAGE_PROMPT.md`](./ERPNEXT_SERVER_VEHICLE_PAGE_PROMPT.md) | Spec trang `/vehicle` (web dashboard cho dispatcher) |
| [`docs/HUONG_DAN_SU_DUNG.md`](./docs/HUONG_DAN_SU_DUNG.md) | **Hướng dẫn sử dụng** — dành cho nhân viên & tài xế |
| [`docs/HUONG_DAN_DIEU_HANH.md`](./docs/HUONG_DAN_DIEU_HANH.md) | **Hướng dẫn điều hành** — tạo chuyến, gom chuyến, nhắn tin tài xế |

## Khởi động nhanh

```bash
npm install
npm run dev     # simulator VSCode
npm run build   # build → www/
```

Cần điền `API_KEY` và `API_SECRET` vào `src/services/erpnextConfig.js` (không commit).
