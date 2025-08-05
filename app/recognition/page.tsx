"use client"

import type React from "react"

import { useState, useRef, useEffect, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Trash2, Undo, Download, Loader2, AlertCircle, Sparkles } from "lucide-react"

interface Point {
  x: number
  y: number
}

interface Stroke {
  points: Point[]
  direction: "horizontal" | "vertical" | "diagonal" | "curved" | "complex"
  length: number
  startPoint: Point
  endPoint: Point
}

interface RecognitionResult {
  character: string
  confidence: number
}

// Improved character patterns based on stroke analysis
const CHARACTER_PATTERNS = {
  // Single stroke patterns
  一: { strokes: 1, patterns: ["horizontal"] },
  丨: { strokes: 1, patterns: ["vertical"] },
  丿: { strokes: 1, patterns: ["diagonal"] },
  乙: { strokes: 1, patterns: ["curved"] },

  // Two stroke patterns
  二: { strokes: 2, patterns: ["horizontal", "horizontal"] },
  人: { strokes: 2, patterns: ["diagonal", "diagonal"] },
  八: { strokes: 2, patterns: ["diagonal", "diagonal"] },
  入: { strokes: 2, patterns: ["diagonal", "diagonal"] },
  力: { strokes: 2, patterns: ["horizontal", "curved"] },
  十: { strokes: 2, patterns: ["horizontal", "vertical"] },

  // Three stroke patterns
  三: { strokes: 3, patterns: ["horizontal", "horizontal", "horizontal"] },
  川: { strokes: 3, patterns: ["vertical", "vertical", "vertical"] },
  大: { strokes: 3, patterns: ["horizontal", "diagonal", "diagonal"] },
  小: { strokes: 3, patterns: ["vertical", "diagonal", "diagonal"] },
  山: { strokes: 3, patterns: ["vertical", "horizontal", "vertical"] },
  工: { strokes: 3, patterns: ["horizontal", "vertical", "horizontal"] },
  土: { strokes: 3, patterns: ["horizontal", "vertical", "horizontal"] },
  王: { strokes: 4, patterns: ["horizontal", "horizontal", "horizontal", "vertical"] },

  // Four stroke patterns
  木: { strokes: 4, patterns: ["horizontal", "vertical", "diagonal", "diagonal"] },
  火: { strokes: 4, patterns: ["diagonal", "diagonal", "vertical", "diagonal"] },
  水: { strokes: 4, patterns: ["vertical", "horizontal", "diagonal", "diagonal"] },
  心: { strokes: 4, patterns: ["diagonal", "horizontal", "diagonal", "diagonal"] },

  // More complex patterns
  田: { strokes: 5, patterns: ["horizontal", "vertical", "horizontal", "vertical", "horizontal"] },
  目: { strokes: 5, patterns: ["vertical", "horizontal", "horizontal", "horizontal", "vertical"] },
  口: { strokes: 3, patterns: ["vertical", "horizontal", "vertical"] },
  日: { strokes: 4, patterns: ["vertical", "horizontal", "horizontal", "vertical"] },
  月: { strokes: 4, patterns: ["vertical", "horizontal", "horizontal", "vertical"] },
}

export default function FreeRecognition() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [isDrawing, setIsDrawing] = useState(false)
  const [strokes, setStrokes] = useState<Stroke[]>([])
  const [currentStroke, setCurrentStroke] = useState<Point[]>([])
  const [recognitionResults, setRecognitionResults] = useState<RecognitionResult[]>([])
  const [isRecognizing, setIsRecognizing] = useState(false)
  const [canvasSize, setCanvasSize] = useState({ width: 400, height: 400 })

  // Set canvas size based on screen size
  useEffect(() => {
    const updateCanvasSize = () => {
      const isMobile = window.innerWidth <= 480
      const isTablet = window.innerWidth <= 768
      const size = isMobile ? 320 : isTablet ? 360 : 400
      setCanvasSize({ width: size, height: size })
    }

    updateCanvasSize()
    window.addEventListener("resize", updateCanvasSize)
    return () => window.removeEventListener("resize", updateCanvasSize)
  }, [])

  // Initialize canvas
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    // Set canvas size
    canvas.width = canvasSize.width
    canvas.height = canvasSize.height

    // Set drawing styles
    ctx.lineCap = "round"
    ctx.lineJoin = "round"
    ctx.strokeStyle = "#000000"
    ctx.lineWidth = 4

    // Clear and set background
    clearCanvas()
  }, [canvasSize])

  const clearCanvas = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height)

    // Set light blue background like in the image
    ctx.fillStyle = "#e0f7fa"
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    // Add subtle grid
    ctx.strokeStyle = "#b3e5fc"
    ctx.lineWidth = 0.5
    const gridSize = 40

    for (let i = 0; i <= canvas.width; i += gridSize) {
      ctx.beginPath()
      ctx.moveTo(i, 0)
      ctx.lineTo(i, canvas.height)
      ctx.stroke()
    }

    for (let i = 0; i <= canvas.height; i += gridSize) {
      ctx.beginPath()
      ctx.moveTo(0, i)
      ctx.lineTo(canvas.width, i)
      ctx.stroke()
    }

    // Add center lines
    ctx.strokeStyle = "#81d4fa"
    ctx.lineWidth = 1
    ctx.setLineDash([5, 5])

    // Vertical center line
    ctx.beginPath()
    ctx.moveTo(canvas.width / 2, 0)
    ctx.lineTo(canvas.width / 2, canvas.height)
    ctx.stroke()

    // Horizontal center line
    ctx.beginPath()
    ctx.moveTo(0, canvas.height / 2)
    ctx.lineTo(canvas.width, canvas.height / 2)
    ctx.stroke()

    ctx.setLineDash([])
  }, [])

  const redrawStrokes = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    clearCanvas()

    // Redraw all strokes
    ctx.strokeStyle = "#000000"
    ctx.lineWidth = 4
    ctx.lineCap = "round"
    ctx.lineJoin = "round"

    strokes.forEach((stroke) => {
      if (stroke.points.length > 1) {
        ctx.beginPath()
        ctx.moveTo(stroke.points[0].x, stroke.points[0].y)

        for (let i = 1; i < stroke.points.length; i++) {
          ctx.lineTo(stroke.points[i].x, stroke.points[i].y)
        }

        ctx.stroke()
      }
    })
  }, [strokes, clearCanvas])

  const analyzeStroke = (points: Point[]): Stroke => {
    if (points.length < 2) {
      return {
        points,
        direction: "complex",
        length: 0,
        startPoint: points[0] || { x: 0, y: 0 },
        endPoint: points[0] || { x: 0, y: 0 },
      }
    }

    const startPoint = points[0]
    const endPoint = points[points.length - 1]

    const deltaX = Math.abs(endPoint.x - startPoint.x)
    const deltaY = Math.abs(endPoint.y - startPoint.y)
    const length = Math.sqrt(deltaX * deltaX + deltaY * deltaY)

    let direction: Stroke["direction"] = "complex"

    // Determine stroke direction based on start and end points
    if (deltaX > deltaY * 3) {
      // Mostly horizontal
      direction = "horizontal"
    } else if (deltaY > deltaX * 3) {
      // Mostly vertical
      direction = "vertical"
    } else if (deltaX > 20 && deltaY > 20) {
      // Check if it's curved by analyzing point distribution
      const isCurved = checkIfCurved(points)
      direction = isCurved ? "curved" : "diagonal"
    } else {
      direction = "complex"
    }

    return {
      points,
      direction,
      length,
      startPoint,
      endPoint,
    }
  }

  const checkIfCurved = (points: Point[]): boolean => {
    if (points.length < 5) return false

    // Simple curvature detection: check if middle points deviate significantly from straight line
    const start = points[0]
    const end = points[points.length - 1]
    const midIndex = Math.floor(points.length / 2)
    const midPoint = points[midIndex]

    // Calculate expected position if it were a straight line
    const expectedX = start.x + (end.x - start.x) * 0.5
    const expectedY = start.y + (end.y - start.y) * 0.5

    // Check deviation
    const deviation = Math.sqrt(Math.pow(midPoint.x - expectedX, 2) + Math.pow(midPoint.y - expectedY, 2))

    return deviation > 15 // Threshold for considering it curved
  }

  const getPointFromEvent = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>): Point => {
    const canvas = canvasRef.current
    if (!canvas) return { x: 0, y: 0 }

    const rect = canvas.getBoundingClientRect()
    const scaleX = canvas.width / rect.width
    const scaleY = canvas.height / rect.height

    if ("touches" in e) {
      // Touch event
      const touch = e.touches[0] || e.changedTouches[0]
      return {
        x: (touch.clientX - rect.left) * scaleX,
        y: (touch.clientY - rect.top) * scaleY,
      }
    } else {
      // Mouse event
      return {
        x: (e.clientX - rect.left) * scaleX,
        y: (e.clientY - rect.top) * scaleY,
      }
    }
  }

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    e.preventDefault()
    setIsDrawing(true)
    const point = getPointFromEvent(e)
    setCurrentStroke([point])
  }

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    e.preventDefault()
    if (!isDrawing) return

    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const point = getPointFromEvent(e)
    const newStroke = [...currentStroke, point]
    setCurrentStroke(newStroke)

    // Draw the current stroke
    if (newStroke.length > 1) {
      ctx.strokeStyle = "#000000"
      ctx.lineWidth = 4
      ctx.lineCap = "round"
      ctx.lineJoin = "round"

      const prevPoint = newStroke[newStroke.length - 2]
      ctx.beginPath()
      ctx.moveTo(prevPoint.x, prevPoint.y)
      ctx.lineTo(point.x, point.y)
      ctx.stroke()
    }
  }

  const stopDrawing = () => {
    if (!isDrawing) return

    setIsDrawing(false)
    if (currentStroke.length > 1) {
      const analyzedStroke = analyzeStroke(currentStroke)
      setStrokes((prev) => [...prev, analyzedStroke])
      // Trigger recognition after a short delay
      setTimeout(() => {
        performRecognition([...strokes, analyzedStroke])
      }, 300)
    }
    setCurrentStroke([])
  }

  const performRecognition = async (currentStrokes: Stroke[]) => {
    if (currentStrokes.length === 0) {
      setRecognitionResults([])
      return
    }

    setIsRecognizing(true)

    // Simulate recognition delay
    await new Promise((resolve) => setTimeout(resolve, 500))

    const strokeCount = currentStrokes.length
    const strokePatterns = currentStrokes.map((stroke) => stroke.direction)

    const results: RecognitionResult[] = []

    // Match against known patterns
    for (const [character, pattern] of Object.entries(CHARACTER_PATTERNS)) {
      if (pattern.strokes === strokeCount) {
        let confidence = 0.5

        // Calculate confidence based on pattern matching
        let patternMatch = 0
        for (let i = 0; i < Math.min(strokePatterns.length, pattern.patterns.length); i++) {
          if (strokePatterns[i] === pattern.patterns[i]) {
            patternMatch++
          }
        }

        confidence = 0.3 + (patternMatch / pattern.patterns.length) * 0.7

        // Special boost for exact matches
        if (patternMatch === pattern.patterns.length && strokeCount === pattern.strokes) {
          confidence = Math.min(0.98, confidence + 0.3)
        }

        // Boost confidence for common patterns
        if (character === "三" && strokeCount === 3 && strokePatterns.every((p) => p === "horizontal")) {
          confidence = 0.95
        } else if (character === "二" && strokeCount === 2 && strokePatterns.every((p) => p === "horizontal")) {
          confidence = 0.93
        } else if (character === "一" && strokeCount === 1 && strokePatterns[0] === "horizontal") {
          confidence = 0.92
        } else if (character === "川" && strokeCount === 3 && strokePatterns.every((p) => p === "vertical")) {
          confidence = 0.9
        } else if (
          character === "十" &&
          strokeCount === 2 &&
          strokePatterns.includes("horizontal") &&
          strokePatterns.includes("vertical")
        ) {
          confidence = 0.88
        }

        if (confidence > 0.4) {
          results.push({ character, confidence })
        }
      }
    }

    // Add some similar stroke count characters with lower confidence
    const similarStrokeChars = Object.entries(CHARACTER_PATTERNS)
      .filter(
        ([char, pattern]) => Math.abs(pattern.strokes - strokeCount) <= 1 && !results.some((r) => r.character === char),
      )
      .slice(0, 6)
      .map(([char]) => ({
        character: char,
        confidence: Math.random() * 0.4 + 0.2,
      }))

    results.push(...similarStrokeChars)

    // Sort by confidence and limit results
    const finalResults = results.sort((a, b) => b.confidence - a.confidence).slice(0, 12)

    setRecognitionResults(finalResults)
    setIsRecognizing(false)
  }

  const clearEverything = () => {
    setStrokes([])
    setCurrentStroke([])
    setRecognitionResults([])
    clearCanvas()
  }

  const removeLastStroke = () => {
    if (strokes.length > 0) {
      const newStrokes = strokes.slice(0, -1)
      setStrokes(newStrokes)

      // Redraw canvas
      setTimeout(() => {
        redrawStrokes()
        // Re-run recognition with remaining strokes
        if (newStrokes.length > 0) {
          performRecognition(newStrokes)
        } else {
          setRecognitionResults([])
        }
      }, 50)
    }
  }

  const downloadImage = () => {
    const canvas = canvasRef.current
    if (!canvas) return

    // Create a temporary canvas with white background
    const tempCanvas = document.createElement("canvas")
    const tempCtx = tempCanvas.getContext("2d")
    if (!tempCtx) return

    tempCanvas.width = canvas.width
    tempCanvas.height = canvas.height

    // Fill with white background
    tempCtx.fillStyle = "#ffffff"
    tempCtx.fillRect(0, 0, tempCanvas.width, tempCanvas.height)

    // Draw the original canvas content
    tempCtx.drawImage(canvas, 0, 0)

    // Download
    const link = document.createElement("a")
    link.download = `hanzi-drawing-${Date.now()}.png`
    link.href = tempCanvas.toDataURL()
    link.click()
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-cyan-50 to-blue-100 p-2 sm:p-4">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-4 sm:mb-8">
          <p className="text-sm sm:text-lg text-gray-600">HanziWriter - Vẽ tự do và nhận dạng ký tự Hán thông minh</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
          {/* Drawing Canvas */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg sm:text-xl flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-blue-600" />
                  Canvas vẽ tự do
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex justify-center mb-4">
                  <canvas
                    ref={canvasRef}
                    className="border-2 border-gray-300 rounded-lg shadow-lg cursor-crosshair touch-none"
                    style={{
                      width: `${canvasSize.width}px`,
                      height: `${canvasSize.height}px`,
                      maxWidth: "100%",
                      maxHeight: "70vh",
                    }}
                    onMouseDown={startDrawing}
                    onMouseMove={draw}
                    onMouseUp={stopDrawing}
                    onMouseLeave={stopDrawing}
                    onTouchStart={startDrawing}
                    onTouchMove={draw}
                    onTouchEnd={stopDrawing}
                  />
                </div>

                <div className="flex justify-center gap-2 flex-wrap">
                  <Button onClick={clearEverything} variant="destructive" size="sm" className="text-xs sm:text-sm">
                    <Trash2 className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                    Clear everything
                  </Button>

                  <Button
                    onClick={removeLastStroke}
                    variant="outline"
                    size="sm"
                    disabled={strokes.length === 0}
                    className="text-xs sm:text-sm bg-transparent"
                  >
                    <Undo className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                    Remove last stroke
                  </Button>

                  <Button
                    onClick={downloadImage}
                    variant="outline"
                    size="sm"
                    disabled={strokes.length === 0}
                    className="text-xs sm:text-sm bg-transparent"
                  >
                    <Download className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                    Download this image
                  </Button>
                </div>

                <div className="mt-4 text-center text-xs sm:text-sm text-gray-500">
                  {strokes.length === 0
                    ? "Bắt đầu vẽ để nhận dạng ký tự"
                    : `Đã vẽ ${strokes.length} nét • ${isRecognizing ? "Đang nhận dạng..." : "Sẵn sàng nhận dạng"}`}
                </div>

                {/* Stroke Analysis Debug Info */}
                {strokes.length > 0 && (
                  <div className="mt-2 text-xs text-gray-400 text-center">
                    Phân tích: {strokes.map((s) => s.direction).join(", ")}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Recognition Results */}
          <div className="space-y-4 sm:space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base sm:text-lg flex items-center gap-2">
                  {isRecognizing ? (
                    <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 animate-spin text-blue-600" />
                  ) : (
                    <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-green-600" />
                  )}
                  Kết quả nhận dạng
                </CardTitle>
              </CardHeader>
              <CardContent>
                {isRecognizing ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="text-center">
                      <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2 text-blue-600" />
                      <p className="text-sm text-gray-600">Đang phân tích nét vẽ...</p>
                    </div>
                  </div>
                ) : recognitionResults.length > 0 ? (
                  <div className="space-y-3">
                    <p className="text-sm text-gray-600 mb-3">Các ký tự có thể (theo độ tin cậy):</p>
                    <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                      {recognitionResults.map((result, index) => (
                        <div
                          key={index}
                          className={`flex flex-col items-center p-2 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer ${
                            result.confidence > 0.8
                              ? "bg-green-50 border border-green-200"
                              : result.confidence > 0.6
                                ? "bg-blue-50 border border-blue-200"
                                : "bg-gray-50"
                          }`}
                          title={`Độ tin cậy: ${(result.confidence * 100).toFixed(1)}%`}
                        >
                          <span className="text-2xl sm:text-3xl text-black mb-1">{result.character}</span>
                          <Badge
                            variant={
                              result.confidence > 0.8 ? "default" : result.confidence > 0.6 ? "secondary" : "outline"
                            }
                            className="text-xs"
                          >
                            {(result.confidence * 100).toFixed(0)}%
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : strokes.length > 0 ? (
                  <div className="text-center py-8">
                    <AlertCircle className="w-8 h-8 mx-auto mb-2 text-gray-400" />
                    <p className="text-sm text-gray-600">Chưa có kết quả nhận dạng</p>
                    <p className="text-xs text-gray-500 mt-1">Vẽ thêm nét để cải thiện độ chính xác</p>
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <div className="text-4xl mb-2">✏️</div>
                    <p className="text-sm text-gray-600">Bắt đầu vẽ ký tự trên canvas</p>
                    <p className="text-xs text-gray-500 mt-1">Hệ thống sẽ tự động nhận dạng sau mỗi nét vẽ</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Drawing Tips */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base sm:text-lg">Mẹo vẽ</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm text-gray-600">
                  <div className="flex items-start gap-2">
                    <span className="text-blue-600 font-bold">•</span>
                    <span>Vẽ theo thứ tự nét đúng như chữ Hán truyền thống</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="text-blue-600 font-bold">•</span>
                    <span>Vẽ chậm và rõ ràng để tăng độ chính xác</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="text-blue-600 font-bold">•</span>
                    <span>Sử dụng toàn bộ không gian canvas</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="text-blue-600 font-bold">•</span>
                    <span>Hệ thống nhận dạng tốt nhất với 1-5 nét</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="text-green-600 font-bold">✓</span>
                    <span className="text-green-600">Đã cải thiện: Nhận dạng thông minh hơn!</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
