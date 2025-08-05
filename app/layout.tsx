import type React from "react"
import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import { Navigation } from "@/components/navigation"

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "HanziWriter - Luyện viết chữ Hán",
  description: "Ứng dụng luyện viết chữ Hán với hướng dẫn từng nét và nhận dạng tự do",
  keywords: "Chinese characters, Hanzi, writing practice, stroke order, character recognition",
  authors: [{ name: "HanziWriter Team" }],
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  manifest: "/site.webmanifest",
  generator: 'HanziWriter'
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="vi">
      <head>{/* Icons are configured in metadata, no need to duplicate here */}</head>
      <body className={inter.className}>
        <Navigation />
        {children}
      </body>
    </html>
  )
}
