import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pixverse 视频生成器 - AI驱动的视频创作平台",
  description: "使用先进的AI技术将文字描述转换为精美视频内容，支持多种风格和参数自定义，体验前沿的视频生成技术。",
  keywords: "AI视频生成,文本生视频,Pixverse,视频创作,人工智能",
  authors: [{ name: "Pixverse Video Generator" }],
  robots: "index, follow",
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
