import { defineConfig } from "vite";
import zaloMiniApp from "zmp-vite-plugin";
import react from "@vitejs/plugin-react";

// https://vitejs.dev/config/
export default () => {
  return defineConfig({
    root: "./src",
    base: "",
    plugins: [zaloMiniApp(), react()],
    build: {
      assetsInlineLimit: 0,
      // Thêm đoạn cấu hình rollupOptions dưới đây để chia nhỏ file index.js
      rollupOptions: {
        output: {
          manualChunks(id) {
            // Gom tất cả mã nguồn từ thư mục node_modules (các thư viện ngoài) thành một file vendor riêng
            if (id.includes('node_modules')) {
              return 'vendor';
            }
          }
        }
      }
    },
  });
};
