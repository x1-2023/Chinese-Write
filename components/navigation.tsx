"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Button } from "@/components/ui/button"
import { PenTool, BookOpen, Brush } from "lucide-react"

export function Navigation() {
  const pathname = usePathname()

  return (
    <nav className="bg-white/80 backdrop-blur-md border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center space-x-4">
            <div className="flex items-center gap-2">
              <Brush className="w-6 h-6 text-blue-600" />
              <h1 className="text-xl sm:text-2xl font-bold text-gray-800">HanziWriter</h1>
            </div>
          </div>

          <div className="flex space-x-2">
            <Link href="/">
              <Button variant={pathname === "/" ? "default" : "ghost"} size="sm" className="flex items-center gap-2">
                <BookOpen className="w-4 h-4" />
                <span className="hidden sm:inline">Luyện tập có hướng dẫn</span>
                <span className="sm:hidden">Hướng dẫn</span>
              </Button>
            </Link>

            <Link href="/recognition">
              <Button
                variant={pathname === "/recognition" ? "default" : "ghost"}
                size="sm"
                className="flex items-center gap-2"
              >
                <PenTool className="w-4 h-4" />
                <span className="hidden sm:inline">Nhận dạng tự do</span>
                <span className="sm:hidden">Tự do</span>
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </nav>
  )
}
