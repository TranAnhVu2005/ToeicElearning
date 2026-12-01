/*
 * Bộ hàm tiện ích xử lý giọng nói cho Trợ lý AI Nuna (được gọi trong AiAssistantWidget.jsx).
 * Gồm 3 nhóm chính:
 * 1. Nhận diện khả năng trình duyệt & ghi âm (Web Speech API + MediaRecorder).
 * 2. Chuyển đổi file ghi âm sang chuẩn WAV 16kHz mono PCM 16-bit (encodeMonoPcm16Wav / convertAudioBlobToWav) để backend gửi tới Gemini.
 * 3. Chuẩn hóa văn bản & tách câu ngắn cho Text-to-Speech (SpeechSynthesis) không bị ngắt quãng.
 */

export const MAX_VOICE_RECORD_SECONDS = 45;
export const MAX_VOICE_AUDIO_BYTES = 4 * 1024 * 1024; // Phải khớp giới hạn 4 MiB ở backend để không bị từ chối upload

// Regex phát hiện ký tự tiếng Việt có dấu để tự chọn giọng đọc vi-VN hay en-US
const VIETNAMESE_CHAR_REGEX =
  /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;

// Lấy constructor Web Speech API (Chrome/Edge dùng webkitSpeechRecognition)
export function getSpeechRecognitionConstructor() {
  if (typeof window === 'undefined') return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

// Kiểm tra trình duyệt hiện tại hỗ trợ những tính năng voice nào để bật/ẩn nút micro và loa
export function getVoiceCapabilities() {
  const hasWebSpeech = Boolean(getSpeechRecognitionConstructor());
  const hasMediaRecorder = Boolean(
    typeof navigator !== 'undefined' &&
      navigator.mediaDevices &&
      typeof navigator.mediaDevices.getUserMedia === 'function' &&
      typeof MediaRecorder !== 'undefined'
  );
  const hasTts = Boolean(
    typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      typeof SpeechSynthesisUtterance !== 'undefined'
  );

  return { hasWebSpeech, hasMediaRecorder, hasTts };
}

// Chọn định dạng MIME tốt nhất mà MediaRecorder của trình duyệt hỗ trợ (ưu tiên opus webm/ogg rồi mới tới mp4)
export function pickSupportedRecorderMimeType() {
  if (typeof MediaRecorder === 'undefined') {
    return { mimeType: '', fileExt: 'webm' };
  }
  const candidates = [
    { mimeType: 'audio/webm;codecs=opus', fileExt: 'webm' },
    { mimeType: 'audio/webm', fileExt: 'webm' },
    { mimeType: 'audio/ogg;codecs=opus', fileExt: 'ogg' },
    { mimeType: 'audio/ogg', fileExt: 'ogg' },
    { mimeType: 'audio/mp4', fileExt: 'm4a' },
  ];

  if (typeof MediaRecorder.isTypeSupported !== 'function') {
    return { mimeType: '', fileExt: 'webm' };
  }

  for (const item of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(item.mimeType)) {
        return item;
      }
    } catch {
      // Bỏ qua nếu trình duyệt ném lỗi với codec không hỗ trợ và thử tiếp định dạng kế tiếp
    }
  }
  return { mimeType: '', fileExt: 'webm' };
}

// Format số giây ghi âm thành chuỗi MM:SS hiển thị trên giao diện micro
export function formatRecordingDuration(totalSeconds) {
  const safeSec = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const mins = String(Math.floor(safeSec / 60)).padStart(2, '0');
  const secs = String(safeSec % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

// Làm sạch emoji và ký tự Markdown (#, **, *, `) để bộ đọc TTS không đọc thành chữ "dấu sao", "thăng"...
// Đồng thời thêm dấu chấm cuối dòng nếu thiếu để TTS ngắt nhịp tự nhiên giữa các ý.
export function sanitizeMarkdownForSpeech(rawText) {
  if (!rawText) return '';
  const cleanedLines = String(rawText)
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, ' ')
    .split('\n')
    .map((line) => {
      let s = line.trim();
      if (!s || /^([-*_])\1{2,}$/.test(s)) return '';
      s = s.replace(/^#{1,6}\s+/, '');
      s = s.replace(/^>\s*/, '');
      s = s.replace(/^[-+*]\s+/, '');
      s = s.replace(/\*\*([^*]+)\*\*/g, '$1');
      s = s.replace(/\*([^*\n]+)\*/g, '$1');
      s = s.replace(/`([^`]+)`/g, '$1');
      s = s.replace(/\s+/g, ' ').trim();
      if (!s) return '';
      if (!/[.!?:;]$/.test(s)) {
        s += '.';
      }
      return s;
    })
    .filter(Boolean);

  return cleanedLines.join(' ').replace(/\s+/g, ' ').trim();
}

// Đoán ngôn ngữ câu trả lời (vi-VN nếu có dấu tiếng Việt, ngược lại en-US nếu là tiếng Anh) để chọn voice TTS phù hợp
export function detectSpeechLocale(text, preferredLocale = 'vi-VN') {
  const sample = String(text || '').trim();
  if (!sample) return preferredLocale;
  if (VIETNAMESE_CHAR_REGEX.test(sample)) {
    return 'vi-VN';
  }
  if (preferredLocale.toLowerCase().startsWith('en') || /[a-z]{3,}/i.test(sample)) {
    return 'en-US';
  }
  return preferredLocale;
}

// Chọn giọng đọc SpeechSynthesis khớp locale nhất (ưu tiên giọng Natural / Google / Microsoft nghe tự nhiên hơn)
export function selectSpeechVoice(voices, targetLocale) {
  if (!Array.isArray(voices) || voices.length === 0) return null;
  const targetLower = String(targetLocale || 'vi-VN').toLowerCase();
  const baseLang = targetLower.split('-')[0];

  const exactMatches = voices.filter(
    (v) => String(v.lang || '').toLowerCase() === targetLower
  );
  if (exactMatches.length > 0) {
    return (
      exactMatches.find((v) => /natural|google|microsoft/i.test(v.name || '')) ||
      exactMatches[0]
    );
  }

  const baseMatches = voices.filter((v) =>
    String(v.lang || '')
      .toLowerCase()
      .startsWith(baseLang)
  );
  if (baseMatches.length > 0) {
    return (
      baseMatches.find((v) => /natural|google|microsoft/i.test(v.name || '')) ||
      baseMatches[0]
    );
  }

  return null;
}

// Chia đoạn văn dài thành các đoạn nhỏ <= maxChunkLength ký tự (mặc định 220) theo ranh giới câu (. ! ?)
// Lý do: Web Speech API của Chrome/Edge hay bị ngắt tiếng giữa chừng nếu đưa 1 utterance quá dài;
// nếu một câu đơn vẫn vượt giới hạn thì cắt tiếp theo ranh giới từ để không cắt đứt giữa chữ.
export function splitTextIntoSpeechChunks(text, maxChunkLength = 220) {
  const normalized = String(text || '').replace(/\s+/g, ' ').trim();
  if (!normalized) return [];
  if (normalized.length <= maxChunkLength) return [normalized];

  const sentences = normalized.match(/[^.!?]+[.!?]*/g) || [normalized];
  const chunks = [];
  let buffer = '';

  for (const rawSentence of sentences) {
    const sentence = rawSentence.trim();
    if (!sentence) continue;
    if (!buffer) {
      if (sentence.length <= maxChunkLength) {
        buffer = sentence;
      } else {
        const words = sentence.split(' ');
        let wordChunk = '';
        for (const w of words) {
          if (wordChunk && wordChunk.length + 1 + w.length > maxChunkLength) {
            chunks.push(wordChunk);
            wordChunk = w;
          } else {
            wordChunk = wordChunk ? `${wordChunk} ${w}` : w;
          }
        }
        if (wordChunk) buffer = wordChunk;
      }
      continue;
    }

    if (buffer.length + 1 + sentence.length <= maxChunkLength) {
      buffer = `${buffer} ${sentence}`;
    } else {
      chunks.push(buffer);
      buffer = sentence.length <= maxChunkLength ? sentence : '';
      if (!buffer) {
        const words = sentence.split(' ');
        let wordChunk = '';
        for (const w of words) {
          if (wordChunk && wordChunk.length + 1 + w.length > maxChunkLength) {
            chunks.push(wordChunk);
            wordChunk = w;
          } else {
            wordChunk = wordChunk ? `${wordChunk} ${w}` : w;
          }
        }
        if (wordChunk) buffer = wordChunk;
      }
    }
  }
  if (buffer) {
    chunks.push(buffer);
  }
  return chunks;
}

// Trích 6 tin nhắn hợp lệ gần nhất (bỏ lời chào mặc định & tin lỗi, cắt tối đa 1500 ký tự/tin) gửi làm ngữ cảnh cho AI
export function buildHistoryPayload(messages) {
  if (!Array.isArray(messages)) return [];
  return messages
    .filter(
      (m) =>
        m.id !== 'welcome' &&
        !m.isError &&
        (m.role === 'user' || m.role === 'assistant') &&
        typeof m.content === 'string' &&
        m.content.trim().length > 0
    )
    .slice(-6)
    .map((m) => ({
      role: m.role,
      content: m.content.slice(0, 1500),
    }));
}

// Chuyển số đếm bằng chữ tiếng Việt sau từ khóa "câu / part / phần" thành chữ số (vd: "câu mười lăm" -> "câu 15")
// Giúp nhận diện chính xác số câu hỏi người dùng muốn hỏi khi dùng giọng nói.
export function normalizeSpokenVietnameseNumbers(rawText) {
  if (!rawText) return '';
  let normalized = String(rawText).replace(/\b(câu|cau)\s+số\b/giu, 'câu');
  const pairs = [
    ['hai trăm', '200'],
    ['một trăm', '100'],
    ['chín mươi', '90'],
    ['tám mươi', '80'],
    ['bảy mươi', '70'],
    ['sáu mươi', '60'],
    ['năm mươi', '50'],
    ['bốn mươi', '40'],
    ['ba mươi', '30'],
    ['hai mươi', '20'],
    ['mười chín', '19'],
    ['mười tám', '18'],
    ['mười bảy', '17'],
    ['mười sáu', '16'],
    ['mười lăm', '15'],
    ['mười bốn', '14'],
    ['mười ba', '13'],
    ['mười hai', '12'],
    ['mười một', '11'],
    ['mười', '10'],
    ['chín', '9'],
    ['tám', '8'],
    ['bảy', '7'],
    ['sáu', '6'],
    ['năm', '5'],
    ['bốn', '4'],
    ['tư', '4'],
    ['ba', '3'],
    ['hai', '2'],
    ['một', '1'],
  ];

  for (const [word, digit] of pairs) {
    const regex = new RegExp(`\\b(câu|cau|part|phần)\\s+${word}\\b`, 'giu');
    normalized = normalized.replace(regex, `$1 ${digit}`);
  }
  return normalized;
}

// Đóng gói mảng mẫu Float32 PCM [-1..1] thành file WAV chuẩn (44-byte header RIFF/WAVE + dữ liệu PCM 16-bit mono little-endian)
function encodeMonoPcm16Wav(samples, sampleRate) {
  const numSamples = samples.length;
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  const writeAscii = (offset, str) => {
    for (let i = 0; i < str.length; i += 1) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  // Ghi 44 byte header chuẩn WAV RIFF/fmt/data
  writeAscii(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeAscii(8, 'WAVE');
  writeAscii(12, 'fmt ');
  view.setUint32(16, 16, true); // Kích thước chunk fmt cho PCM = 16
  view.setUint16(20, 1, true); // Format = 1 (PCM không nén)
  view.setUint16(22, 1, true); // Số kênh = 1 (Mono)
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // Byte rate = sampleRate * channels * 2
  view.setUint16(32, 2, true); // Block align = channels * 2
  view.setUint16(34, 16, true); // Độ sâu bit = 16-bit
  writeAscii(36, 'data');
  view.setUint32(40, numSamples * 2, true);

  // Chuyển từng mẫu float [-1.0, 1.0] sang số nguyên có dấu 16-bit [-32768, 32767]
  let offset = 44;
  for (let i = 0; i < numSamples; i += 1) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(
      offset,
      clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff,
      true
    );
    offset += 2;
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

/**
 * Chuyển Blob âm thanh trình duyệt ghi được (thường là audio/webm hoặc ogg) sang WAV PCM 16-bit mono 16kHz
 * bằng AudioContext + OfflineAudioContext để đảm bảo tương thích ổn định với Google Cloud Vertex AI và AI Studio.
 * Nếu trình duyệt không hỗ trợ decode hoặc file WAV vượt quá 4 MiB thì fallback về Blob gốc.
 */
export async function convertAudioBlobToWav(audioBlob, fallbackExt = 'webm') {
  if (!audioBlob || typeof window === 'undefined') {
    return { blob: audioBlob, fileExt: fallbackExt };
  }
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) {
    return { blob: audioBlob, fileExt: fallbackExt };
  }

  let audioCtx = null;
  try {
    const arrayBuffer = await audioBlob.arrayBuffer();
    audioCtx = new AudioCtx();
    // Giải mã luồng âm thanh nén (webm/ogg) thành AudioBuffer thô
    const decodedBuffer = await audioCtx.decodeAudioData(arrayBuffer.slice(0));
    const targetSampleRate = 16000;

    let monoSamples = null;
    if (typeof OfflineAudioContext !== 'undefined') {
      // Resample về 16kHz và gộp xuống 1 kênh Mono để file nhẹ và tối ưu cho nhận dạng giọng nói
      const targetLength = Math.max(
        1,
        Math.ceil(decodedBuffer.duration * targetSampleRate)
      );
      const offlineCtx = new OfflineAudioContext(1, targetLength, targetSampleRate);
      const source = offlineCtx.createBufferSource();
      source.buffer = decodedBuffer;
      source.connect(offlineCtx.destination);
      source.start(0);
      const renderedBuffer = await offlineCtx.startRendering();
      monoSamples = renderedBuffer.getChannelData(0);
    } else {
      monoSamples = decodedBuffer.getChannelData(0);
    }

    const wavBlob = encodeMonoPcm16Wav(
      monoSamples,
      typeof OfflineAudioContext !== 'undefined'
        ? targetSampleRate
        : decodedBuffer.sampleRate
    );
    if (wavBlob.size > 64 && wavBlob.size <= MAX_VOICE_AUDIO_BYTES) {
      return { blob: wavBlob, fileExt: 'wav' };
    }
  } catch {
    // Fallback về Blob gốc nếu trình duyệt không decode được định dạng ghi âm
  } finally {
    if (audioCtx) {
      try {
        await audioCtx.close();
      } catch {
        // Bỏ qua lỗi khi đóng AudioContext
      }
    }
  }

  return { blob: audioBlob, fileExt: fallbackExt };
}
