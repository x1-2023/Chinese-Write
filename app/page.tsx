"use client"

import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { RotateCcw, Play, Pause, SkipForward, Loader2, AlertCircle, BookOpen, X } from "lucide-react"

declare global {
  interface Window {
    HanziWriter: any
  }
}

interface CharacterInfo {
  pinyin: string
  meaning: string
  pronunciation: string
  examples: string[]
}

// Quick select character sets
const QUICK_CHARACTERS = [
  { label: "Cơ bản", chars: "你好我是的" },
  { label: "Số đếm", chars: "一二三四五" },
  { label: "Gia đình", chars: "爸妈儿女家" },
  { label: "Màu sắc", chars: "红黄蓝绿白" },
  { label: "Động vật", chars: "猫狗鸟鱼马" },
  { label: "Thời gian", chars: "年月日时分" },
]

export default function GuidedPractice() {
  const [inputText, setInputText] = useState("")
  const [currentCharIndex, setCurrentCharIndex] = useState(0)
  const [isStarted, setIsStarted] = useState(false)
  const [writer, setWriter] = useState<any>(null)
  const [characters, setCharacters] = useState<string[]>([])
  const [isLibraryLoaded, setIsLibraryLoaded] = useState(false)
  const [loadingError, setLoadingError] = useState<string | null>(null)
  const [isQuizMode, setIsQuizMode] = useState(false)
  const [characterInfo, setCharacterInfo] = useState<CharacterInfo | null>(null)
  const [isLoadingInfo, setIsLoadingInfo] = useState(false)
  const [isCompleted, setIsCompleted] = useState(false)
  const writerContainerRef = useRef<HTMLDivElement>(null)

  // Load HanziWriter library
  useEffect(() => {
    if (window.HanziWriter) {
      setIsLibraryLoaded(true)
      return
    }

    const script = document.createElement("script")
    script.src = "https://cdn.jsdelivr.net/npm/hanzi-writer@3.7.2/dist/hanzi-writer.min.js"
    script.async = true

    script.onload = () => {
      console.log("HanziWriter loaded successfully")
      setIsLibraryLoaded(true)
    }

    script.onerror = () => {
      console.error("Failed to load HanziWriter")
      setLoadingError("Không thể tải thư viện HanziWriter. Vui lòng thử lại.")
    }

    document.head.appendChild(script)

    return () => {
      if (document.head.contains(script)) {
        document.head.removeChild(script)
      }
    }
  }, [])

  // Create custom SVG background with traditional paper style
  const createCustomBackground = (size: number) => {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg")
    svg.setAttribute("xmlns", "http://www.w3.org/2000/svg")
    svg.setAttribute("width", size.toString())
    svg.setAttribute("height", size.toString())
    svg.setAttribute("id", "grid-background-target")
    svg.style.border = "3px solid #8b4513"
    svg.style.borderRadius = "8px"
    svg.style.backgroundColor = "#f4e4bc" // Traditional paper yellow

    // Add fine grid lines (every size/12)
    const gridStep = size / 12
    for (let i = 0; i <= size; i += gridStep) {
      const hLine = document.createElementNS("http://www.w3.org/2000/svg", "line")
      hLine.setAttribute("x1", "0")
      hLine.setAttribute("y1", i.toString())
      hLine.setAttribute("x2", size.toString())
      hLine.setAttribute("y2", i.toString())
      hLine.setAttribute("stroke", "#e6d7b8")
      hLine.setAttribute("stroke-width", "0.5")
      svg.appendChild(hLine)

      const vLine = document.createElementNS("http://www.w3.org/2000/svg", "line")
      vLine.setAttribute("x1", i.toString())
      vLine.setAttribute("y1", "0")
      vLine.setAttribute("x2", i.toString())
      vLine.setAttribute("y2", size.toString())
      vLine.setAttribute("stroke", "#e6d7b8")
      vLine.setAttribute("stroke-width", "0.5")
      svg.appendChild(vLine)
    }

    // Add center lines (traditional style)
    const center = size / 2
    const centerH = document.createElementNS("http://www.w3.org/2000/svg", "line")
    centerH.setAttribute("x1", "0")
    centerH.setAttribute("y1", center.toString())
    centerH.setAttribute("x2", size.toString())
    centerH.setAttribute("y2", center.toString())
    centerH.setAttribute("stroke", "#d4c5a0")
    centerH.setAttribute("stroke-width", "1")
    centerH.setAttribute("stroke-dasharray", "3,3")
    svg.appendChild(centerH)

    const centerV = document.createElementNS("http://www.w3.org/2000/svg", "line")
    centerV.setAttribute("x1", center.toString())
    centerV.setAttribute("y1", "0")
    centerV.setAttribute("x2", center.toString())
    centerV.setAttribute("y2", size.toString())
    centerV.setAttribute("stroke", "#d4c5a0")
    centerV.setAttribute("stroke-width", "1")
    centerV.setAttribute("stroke-dasharray", "3,3")
    svg.appendChild(centerV)

    return svg
  }

  // Fetch character information using Gemini API
  const fetchCharacterInfo = async (character: string) => {
    setIsLoadingInfo(true)
    try {
      const response = await fetch("/api/character-info", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ character }),
      })

      if (response.ok) {
        const info = await response.json()
        setCharacterInfo(info)
      } else {
        console.error("API response not ok:", response.status)
        // Fallback info if API fails
        setCharacterInfo({
          pinyin: getClientFallbackPinyin(character),
          meaning: getClientFallbackMeaning(character),
          pronunciation: getClientFallbackPronunciation(character),
          examples: [`${character} - ký tự luyện tập`],
        })
      }
    } catch (error) {
      console.error("Error fetching character info:", error)
      setCharacterInfo({
        pinyin: getClientFallbackPinyin(character),
        meaning: getClientFallbackMeaning(character),
        pronunciation: getClientFallbackPronunciation(character),
        examples: [`${character} - ký tự cần luyện tập`],
      })
    } finally {
      setIsLoadingInfo(false)
    }
  }

  // Client-side fallback functions
  const getClientFallbackPinyin = (character: string): string => {
    const basicPinyinMap: { [key: string]: string } = {
      你: "nǐ",
      好: "hǎo",
      我: "wǒ",
      是: "shì",
      的: "de",
      在: "zài",
      有: "yǒu",
      不: "bù",
      人: "rén",
      中: "zhōng",
      国: "guó",
      大: "dà",
      小: "xiǎo",
      一: "yī",
      二: "èr",
      三: "sān",
      四: "sì",
      五: "wǔ",
      爸: "bà",
      妈: "mā",
      儿: "ér",
      女: "nǚ",
      家: "jiā",
      红: "hóng",
      黄: "huáng",
      蓝: "lán",
      绿: "lǜ",
      白: "bái",
      猫: "māo",
      狗: "gǒu",
      鸟: "niǎo",
      鱼: "yú",
      马: "mǎ",
      年: "nián",
      月: "yuè",
      日: "rì",
      时: "shí",
      分: "fēn",
    }
    return basicPinyinMap[character] || "Pinyin không có sẵn"
  }

  const getClientFallbackMeaning = (character: string): string => {
    const basicMeaningMap: { [key: string]: string } = {
      你: "bạn, anh, chị",
      好: "tốt, hay, giỏi",
      我: "tôi, ta",
      是: "là, phải",
      的: "của, sở hữu",
      在: "ở, tại",
      有: "có, tồn tại",
      不: "không, chẳng",
      人: "người, nhân",
      中: "giữa, trung",
      国: "nước, quốc gia",
      大: "to, lớn",
      小: "nhỏ, bé",
      一: "một",
      二: "hai",
      三: "ba",
      四: "bốn",
      五: "năm",
      爸: "bố, ba",
      妈: "mẹ, má",
      儿: "con trai",
      女: "con gái, nữ",
      家: "nhà, gia đình",
      红: "đỏ",
      黄: "vàng",
      蓝: "xanh dương",
      绿: "xanh lá",
      白: "trắng",
      猫: "mèo",
      狗: "chó",
      鸟: "chim",
      鱼: "cá",
      马: "ngựa",
      年: "năm",
      月: "tháng",
      日: "ngày",
      时: "giờ",
      分: "phút",
    }
    return basicMeaningMap[character] || "Nghĩa của ký tự cần tra cứu"
  }

  const getClientFallbackPronunciation = (character: string): string => {
    const basicPronunciationMap: { [key: string]: string } = {
      你: "ní",
      好: "hảo",
      我: "ngã",
      是: "thị",
      的: "đích",
      在: "tại",
      有: "hữu",
      不: "bất",
      人: "nhân",
      中: "trung",
      国: "quốc",
      大: "đại",
      小: "tiểu",
      一: "nhất",
      二: "nhị",
      三: "tam",
      四: "tứ",
      五: "ngũ",
      爸: "ba",
      妈: "ma",
      儿: "nhi",
      女: "nữ",
      家: "gia",
      红: "hồng",
      黄: "hoàng",
      蓝: "lam",
      绿: "lục",
      白: "bạch",
      猫: "miêu",
      狗: "cẩu",
      鸟: "điểu",
      鱼: "ngư",
      马: "mã",
      年: "niên",
      月: "nguyệt",
      日: "nhật",
      时: "thời",
      分: "phân",
    }
    return basicPronunciationMap[character] || "Cách đọc tiếng Việt chưa có"
  }

  const initializeWriter = (character: string) => {
    if (!window.HanziWriter || !writerContainerRef.current) {
      console.error("HanziWriter not available")
      return
    }

    // Clear previous content
    writerContainerRef.current.innerHTML = ""

    // Determine canvas size based on screen size
    const isMobile = window.innerWidth <= 480
    const isTablet = window.innerWidth <= 768
    const canvasSize = isMobile ? 280 : isTablet ? 320 : 300

    // Create custom SVG background
    const svg = createCustomBackground(canvasSize)
    writerContainerRef.current.appendChild(svg)

    // Fetch character information
    fetchCharacterInfo(character)

    try {
      const newWriter = window.HanziWriter.create("grid-background-target", character, {
        width: canvasSize,
        height: canvasSize,
        padding: canvasSize * 0.067, // Dynamic padding based on size
        strokeColor: "#000000", // Pure black
        radicalColor: "#000000", // Pure black
        highlightColor: "#8b4513", // Brown highlight
        outlineColor: "#666666", // Dark gray outline
        drawingColor: "#000000", // Pure black drawing
        showCharacter: true,
        showOutline: true,
        showHintAfterMisses: 2,
        highlightOnComplete: true,
        highlightCompleteColor: "#8b4513",
        delayBetweenStrokes: 400,
        strokeAnimationSpeed: 0.8,
        delayBetweenLoops: 2000,
        // Much thicker drawing settings (2/3 of character stroke)
        drawingWidth: Math.max(8, canvasSize * 0.04), // Dynamic drawing width
        strokeWidth: Math.max(6, canvasSize * 0.027), // Dynamic stroke width
        outlineWidth: Math.max(3, canvasSize * 0.013), // Dynamic outline width
        drawingFadeDuration: 400,
      })

      console.log("Writer created for character:", character)
      setWriter(newWriter)
      setIsQuizMode(false)
      setIsCompleted(false)
      return newWriter
    } catch (error) {
      console.error("Error creating writer:", error)
      setLoadingError(`Lỗi tạo writer cho ký tự "${character}"`)
      return null
    }
  }

  // Add custom CSS for traditional paper style and responsive design
  useEffect(() => {
    const style = document.createElement("style")
    style.textContent = `
      .brush-cursor {
        cursor: url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><circle cx="16" cy="16" r="12" fill="%23000000" opacity="0.6"/><circle cx="16" cy="16" r="8" fill="%23000000"/><circle cx="16" cy="16" r="4" fill="%23000000"/></svg>') 16 16, crosshair;
      }
      
      .brush-cursor:active {
        cursor: url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 36 36"><circle cx="18" cy="18" r="14" fill="%23000000" opacity="0.8"/><circle cx="18" cy="18" r="10" fill="%23000000"/><circle cx="18" cy="18" r="6" fill="%23000000"/></svg>') 18 18, crosshair;
      }

      /* Enhanced drawing strokes - responsive thickness */
      #grid-background-target .hz-drawing-stroke {
        stroke-linecap: round !important;
        stroke-linejoin: round !important;
        opacity: 1 !important;
        stroke: #000000 !important;
      }

      /* Traditional paper hover effect */
      #grid-background-target:hover {
        background-color: #f6e6c4;
        box-shadow: 0 4px 12px rgba(139, 69, 19, 0.2);
      }

      /* Animation for completed strokes */
      .stroke-completed {
        animation: strokeGlow 0.3s ease-in-out;
      }

      @keyframes strokeGlow {
        0% { filter: drop-shadow(0 0 0 transparent); }
        50% { filter: drop-shadow(0 0 8px #8b4513); }
        100% { filter: drop-shadow(0 0 0 transparent); }
      }

      /* Responsive canvas container */
      .canvas-container {
        display: flex;
        justify-content: center;
        align-items: center;
        width: 100%;
        min-height: 300px;
      }

      @media (max-width: 480px) {
        .canvas-container {
          min-height: 280px;
        }
      }

      /* Quick character buttons */
      .quick-char-btn {
        transition: all 0.2s ease;
      }
      
      .quick-char-btn:hover {
        transform: scale(1.05);
      }
    `
    document.head.appendChild(style)

    return () => {
      if (document.head.contains(style)) {
        document.head.removeChild(style)
      }
    }
  }, [])

  // Add brush cursor effect when quiz mode is active
  useEffect(() => {
    const svg = document.getElementById("grid-background-target")
    if (svg && isQuizMode) {
      svg.classList.add("brush-cursor")
    } else if (svg) {
      svg.classList.remove("brush-cursor")
    }
  }, [isQuizMode])

  // Handle quick character selection
  const handleQuickSelect = (chars: string) => {
    setInputText(chars)
  }

  const handleStart = () => {
    if (!inputText.trim() || !isLibraryLoaded) return

    const chars = inputText
      .trim()
      .split("")
      .filter((char) => /[\u4e00-\u9fff]/.test(char))

    if (chars.length === 0) {
      setLoadingError("Vui lòng nhập ít nhất một ký tự Hán hợp lệ.")
      return
    }

    setCharacters(chars)
    setCurrentCharIndex(0)
    setIsStarted(true)
    setLoadingError(null)

    // Initialize with first character
    setTimeout(() => {
      initializeWriter(chars[0])
    }, 100)
  }

  const showAnimation = () => {
    if (!writer) {
      console.log("No writer available for animation")
      return
    }

    console.log("Starting animation...")
    writer.animateCharacter({
      onComplete: () => {
        console.log("Animation completed")
      },
    })
  }

  const startQuiz = () => {
    if (!writer) {
      console.log("No writer available for quiz")
      return
    }

    console.log("Starting quiz...")
    setIsQuizMode(true)

    writer.quiz({
      onMistake: (strokeData: any) => {
        console.log("Mistake on stroke:", strokeData)
        // Add shake effect on mistake
        const svg = document.getElementById("grid-background-target")
        if (svg) {
          svg.style.animation = "shake 0.3s ease-in-out"
          setTimeout(() => {
            svg.style.animation = ""
          }, 300)
        }
      },
      onCorrectStroke: (strokeData: any) => {
        console.log("Correct stroke:", strokeData)
        // Add glow effect on correct stroke
        const svg = document.getElementById("grid-background-target")
        if (svg) {
          svg.classList.add("stroke-completed")
          setTimeout(() => {
            svg.classList.remove("stroke-completed")
          }, 300)
        }
      },
      onComplete: () => {
        console.log("Character completed!")
        setIsQuizMode(false)
        setIsCompleted(true)
        // Add completion celebration effect but don't auto-advance
        const svg = document.getElementById("grid-background-target")
        if (svg) {
          svg.style.animation = "pulse 0.6s ease-in-out"
          setTimeout(() => {
            svg.style.animation = ""
          }, 600)
        }
      },
    })
  }

  const resetCurrent = () => {
    if (!writer) return

    console.log("Resetting character...")
    writer.cancelQuiz()
    setIsQuizMode(false)
    setIsCompleted(false)

    // Reinitialize the same character
    if (characters[currentCharIndex]) {
      setTimeout(() => {
        initializeWriter(characters[currentCharIndex])
      }, 100)
    }
  }

  const nextCharacter = () => {
    if (currentCharIndex < characters.length - 1) {
      const nextIndex = currentCharIndex + 1
      setCurrentCharIndex(nextIndex)
      setIsCompleted(false)
      setTimeout(() => {
        initializeWriter(characters[nextIndex])
      }, 100)
    } else {
      // All characters completed
      setIsStarted(false)
      setCurrentCharIndex(0)
      setCharacters([])
      setCharacterInfo(null)
    }
  }

  const handleEndSession = () => {
    setIsStarted(false)
    setCurrentCharIndex(0)
    setCharacters([])
    setInputText("")
    setWriter(null)
    setIsQuizMode(false)
    setLoadingError(null)
    setCharacterInfo(null)
    setIsCompleted(false)
  }

  const currentChar = characters[currentCharIndex] || ""

  if (!isLibraryLoaded && !loadingError) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-blue-600" />
          <p className="text-lg text-gray-600">Đang tải thư viện HanziWriter...</p>
        </div>
      </div>
    )
  }

  if (loadingError) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <Alert className="max-w-md">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            {loadingError}
            <Button onClick={() => window.location.reload()} variant="outline" size="sm" className="mt-2 w-full">
              Tải lại trang
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-2 sm:p-4">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-4 sm:mb-8">
          <p className="text-sm sm:text-lg text-gray-600">
            Luyện viết chữ Hán với HanziWriter - Hướng dẫn từng nét chi tiết
          </p>
        </div>

        {!isStarted ? (
          <Card className="max-w-2xl mx-auto">
            <CardHeader>
              <CardTitle className="text-center">Bắt đầu luyện tập</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <label htmlFor="characters" className="block text-sm font-medium text-gray-700 mb-2">
                  Nhập ký tự Hán muốn luyện tập:
                </label>
                <Input
                  id="characters"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="例如: 你好世界"
                  className="text-center text-lg"
                />
                <p className="text-xs text-gray-500 mt-1">Chỉ các ký tự Hán sẽ được sử dụng</p>
              </div>

              {/* Quick Character Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">Hoặc chọn nhanh:</label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {QUICK_CHARACTERS.map((group, index) => (
                    <Button
                      key={index}
                      variant="outline"
                      size="sm"
                      onClick={() => handleQuickSelect(group.chars)}
                      className="quick-char-btn flex flex-col items-center p-3 h-auto"
                    >
                      <span className="text-lg mb-1">{group.chars}</span>
                      <span className="text-xs text-gray-500">{group.label}</span>
                    </Button>
                  ))}
                </div>
              </div>

              <Button onClick={handleStart} className="w-full" disabled={!inputText.trim()}>
                <Play className="w-4 h-4 mr-2" />
                Bắt đầu
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {/* End Session Button - Mobile First */}
            <div className="flex justify-center lg:hidden">
              <Button onClick={handleEndSession} variant="outline" size="sm" className="bg-white/80 backdrop-blur-sm">
                <X className="w-4 h-4 mr-2" />
                Kết thúc và chọn ký tự mới
              </Button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
              {/* Character Practice Area */}
              <div className="lg:col-span-2">
                <Card>
                  <CardHeader>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <CardTitle className="text-lg sm:text-xl">
                        Ký tự hiện tại: <span className="text-2xl sm:text-3xl text-blue-600">{currentChar}</span>
                      </CardTitle>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">
                          {currentCharIndex + 1} / {characters.length}
                        </Badge>
                        {isQuizMode && <Badge className="bg-blue-600 text-white animate-pulse">🖌️ Đang viết</Badge>}
                        {isCompleted && <Badge className="bg-green-600 text-white">✅ Hoàn thành</Badge>}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="canvas-container mb-4">
                      <div ref={writerContainerRef} className="relative transition-all duration-300 hover:scale-105" />
                    </div>

                    <div className="flex justify-center gap-2 flex-wrap">
                      <Button
                        onClick={showAnimation}
                        variant="outline"
                        disabled={!writer}
                        size="sm"
                        className="text-xs sm:text-sm bg-transparent"
                      >
                        <Play className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                        Xem mẫu
                      </Button>

                      <Button
                        onClick={startQuiz}
                        disabled={!writer || isQuizMode}
                        size="sm"
                        className="text-xs sm:text-sm"
                      >
                        {isQuizMode ? (
                          <>
                            <Pause className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                            Đang luyện tập...
                          </>
                        ) : (
                          <>
                            <Play className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                            Bắt đầu viết
                          </>
                        )}
                      </Button>

                      <Button
                        onClick={resetCurrent}
                        variant="outline"
                        disabled={!writer}
                        size="sm"
                        className="text-xs sm:text-sm bg-transparent"
                      >
                        <RotateCcw className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                        Làm lại
                      </Button>

                      <Button
                        onClick={nextCharacter}
                        variant="outline"
                        disabled={currentCharIndex >= characters.length - 1}
                        size="sm"
                        className="text-xs sm:text-sm"
                      >
                        <SkipForward className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                        Tiếp theo
                      </Button>
                    </div>

                    {loadingError && (
                      <Alert className="mt-4">
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription>{loadingError}</AlertDescription>
                      </Alert>
                    )}

                    <div className="mt-4 text-center text-xs sm:text-sm text-gray-500">
                      {writer ? (
                        <span className="flex items-center justify-center gap-2">
                          ✓ Sẵn sàng luyện tập
                          {isQuizMode && <span className="text-blue-600">🖌️ Sử dụng bút lông để viết</span>}
                        </span>
                      ) : (
                        "⏳ Đang khởi tạo..."
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Character Information and Progress */}
              <div className="space-y-4 sm:space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base sm:text-lg flex items-center gap-2">
                      <BookOpen className="w-4 h-4 sm:w-5 sm:h-5" />
                      Thông tin ký tự
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {isLoadingInfo ? (
                      <div className="flex items-center justify-center py-4">
                        <Loader2 className="w-5 h-5 sm:w-6 sm:h-6 animate-spin text-blue-600" />
                        <span className="ml-2 text-sm sm:text-base">Đang tải thông tin...</span>
                      </div>
                    ) : characterInfo ? (
                      <div className="space-y-3 text-sm">
                        <div>
                          <strong className="text-gray-900">Pinyin:</strong>
                          <p className="text-black">{characterInfo.pinyin}</p>
                        </div>
                        <div>
                          <strong className="text-gray-900">Nghĩa:</strong>
                          <p className="text-black">{characterInfo.meaning}</p>
                        </div>
                        <div>
                          <strong className="text-gray-900">Cách đọc:</strong>
                          <p className="text-black">{characterInfo.pronunciation}</p>
                        </div>
                        {characterInfo.examples.length > 0 && (
                          <div>
                            <strong className="text-gray-900">Ví dụ:</strong>
                            <ul className="text-black list-disc list-inside">
                              {characterInfo.examples.map((example, index) => (
                                <li key={index}>{example}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="text-gray-500 text-sm">Chọn ký tự để xem thông tin</p>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base sm:text-lg">Tiến độ</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2 sm:space-y-3">
                      {characters.map((char, index) => (
                        <div
                          key={index}
                          className={`flex items-center justify-between p-2 rounded transition-all duration-300 ${
                            index === currentCharIndex
                              ? "bg-blue-100 border border-blue-300 scale-105"
                              : index < currentCharIndex
                                ? "bg-green-100 border border-green-300"
                                : "bg-gray-50 border border-gray-200"
                          }`}
                        >
                          <span className="text-xl sm:text-2xl text-black">{char}</span>
                          <Badge
                            variant={
                              index === currentCharIndex
                                ? "default"
                                : index < currentCharIndex
                                  ? "secondary"
                                  : "outline"
                            }
                            className="text-xs"
                          >
                            {index === currentCharIndex
                              ? "Đang luyện"
                              : index < currentCharIndex
                                ? "Hoàn thành"
                                : "Chờ"}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* End Session Button - Desktop */}
                <div className="hidden lg:block">
                  <Button onClick={handleEndSession} variant="outline" className="w-full text-sm bg-transparent">
                    Kết thúc và chọn ký tự mới
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <style jsx>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-5px); }
          75% { transform: translateX(5px); }
        }

        @keyframes pulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.05); }
        }
      `}</style>
    </div>
  )
}
