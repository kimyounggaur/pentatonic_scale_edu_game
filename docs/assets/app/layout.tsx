import type { Metadata, Viewport } from "next";
import "@fontsource/jua/400.css";
import "@fontsource/gowun-dodum/400.css";
import "@fontsource/fredoka/600.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "펜타 판다",
  description: "다섯 음 대나무 실로폰. 펜타토닉 스케일을 배우는 게임",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f5f1e3",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
