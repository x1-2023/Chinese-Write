import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const { character } = await request.json()

    // Check if API key exists
    const GEMINI_API_KEY = process.env.GEMINI_API_KEY

    if (!GEMINI_API_KEY) {
      return NextResponse.json({
        pinyin: "API chưa được cấu hình",
        meaning: "Vui lòng thêm GEMINI_API_KEY vào environment variables",
        pronunciation: "Không có thông tin",
        examples: [],
      })
    }

    const prompt = `Hãy cung cấp thông tin chi tiết về ký tự Hán "${character}" theo định dạng JSON chính xác sau:
    {
      "pinyin": "phiên âm pinyin của ký tự",
      "meaning": "nghĩa tiếng Việt chi tiết của ký tự",
      "pronunciation": "cách đọc bằng tiếng Việt (ví dụ: ní hảo, trung quốc)",
      "examples": ["ví dụ từ 1: nghĩa", "ví dụ từ 2: nghĩa"]
    }
    
    Chỉ trả lời JSON, không thêm text khác. Trả lời bằng tiếng Việt. Phần pronunciation phải là cách đọc bằng tiếng Việt, không phải hướng dẫn phát âm.`

    // Use the correct Gemini API endpoint
    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent?key=${GEMINI_API_KEY}`

    const response = await fetch(apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: prompt,
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.1,
          topK: 1,
          topP: 1,
          maxOutputTokens: 1000,
        },
      }),
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error("Gemini API Error:", response.status, errorText)

      // Return fallback info with error details
      return NextResponse.json({
        pinyin: getBasicPinyin(character),
        meaning: getBasicMeaning(character),
        pronunciation: getBasicPronunciation(character),
        examples: [],
      })
    }

    const data = await response.json()
    const generatedText = data.candidates?.[0]?.content?.parts?.[0]?.text

    if (!generatedText) {
      throw new Error("No response content from Gemini API")
    }

    // Try to parse JSON from the response
    try {
      // Clean the response text
      let cleanedText = generatedText.trim()

      // Remove markdown code blocks if present
      cleanedText = cleanedText.replace(/```json\n?/g, "").replace(/```\n?/g, "")

      // Find JSON object
      const jsonMatch = cleanedText.match(/\{[\s\S]*\}/)
      if (jsonMatch) {
        const characterInfo = JSON.parse(jsonMatch[0])

        // Validate the response structure
        if (characterInfo.pinyin && characterInfo.meaning) {
          return NextResponse.json(characterInfo)
        }
      }
    } catch (parseError) {
      console.error("Failed to parse JSON from Gemini response:", parseError)
      console.log("Raw response:", generatedText)
    }

    // Fallback with basic info if parsing fails
    return NextResponse.json({
      pinyin: getBasicPinyin(character),
      meaning: getBasicMeaning(character),
      pronunciation: getBasicPronunciation(character),
      examples: [`${character} - ký tự cần luyện tập`],
    })
  } catch (error) {
    console.error("Error in character-info API:", error)

    // Get character from request for fallback
    let character = "?"
    try {
      const body = await request.json()
      character = body.character || "?"
    } catch {}

    return NextResponse.json({
      pinyin: getBasicPinyin(character),
      meaning: getBasicMeaning(character),
      pronunciation: getBasicPronunciation(character),
      examples: [],
    })
  }
}

// Basic fallback functions for common characters
function getBasicPinyin(character: string): string {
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
    上: "shàng",
    下: "xià",
    来: "lái",
    去: "qù",
    说: "shuō",
    看: "kàn",
    听: "tīng",
  }

  return basicPinyinMap[character] || "Không có thông tin pinyin"
}

function getBasicMeaning(character: string): string {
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
    上: "trên, lên",
    下: "dưới, xuống",
    来: "đến, tới",
    去: "đi, tới",
    说: "nói, bảo",
    看: "nhìn, xem",
    听: "nghe, lắng nghe",
  }

  return basicMeaningMap[character] || "Ký tự Hán cần tra cứu thêm thông tin"
}

function getBasicPronunciation(character: string): string {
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
    上: "thượng",
    下: "hạ",
    来: "lai",
    去: "khứ",
    说: "thuyết",
    看: "khán",
    听: "thính",
  }

  return basicPronunciationMap[character] || "Cách đọc tiếng Việt chưa có"
}
