/**
 * Widget nổi Trợ lý AI Nuna hiển thị ở góc phải dưới trên toàn bộ ứng dụng (trừ trang làm bài thi /courses/:testId/take).
 * Luồng hoạt động chính:
 * - Đồng bộ ngữ cảnh: nhận kết quả bài thi từ TestResultPage qua CustomEvent ('toeic:sync-ai-exam-result',
 *   'toeic:open-ai-assistant') hoặc lấy resultId từ URL /results/:resultId, kết hợp chọn câu (questionId, questionNumber, partNumber).
 * - Nhập giọng nói Hybrid 1 nút Micro: ưu tiên Web Speech API (nhận diện nhanh tại trình duyệt, tự gửi sau 1.8s im lặng);
 *   nếu trình duyệt không hỗ trợ hoặc gặp lỗi mạng thì tự chuyển ngầm sang ghi âm WAV (MediaRecorder -> 16kHz mono <= 4 MB)
 *   và gửi lên POST /api/ai/voice-chat (yêu cầu đã đăng nhập).
 * - Đọc phản hồi (TTS): ưu tiên gọi POST /api/ai/tts lấy audio/mpeg; nếu lỗi hoặc bị chặn phát thì lùi về
 *   window.speechSynthesis, chia văn bản thành từng đoạn <= 220 ký tự để đọc nối tiếp nhau.
 */
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Send,
  X,
  RotateCcw,
  BookOpen,
  CheckCircle2,
  CircleX,
  LoaderCircle,
  Maximize2,
  Minimize2,
  Copy,
  Check,
  Lightbulb,
  Languages,
  Mic,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { aiService } from '../../services/aiService';
import { useAuth } from '../../context/AuthContext';
import { TOBY_IMAGES, TobyAvatar } from './TobyMascot';
import nunaBgImage from '../../assets/img/mascot/anh_cho_ban_sung.jpg';
import {
  MAX_VOICE_AUDIO_BYTES,
  MAX_VOICE_RECORD_SECONDS,
  buildHistoryPayload,
  convertAudioBlobToWav,
  detectSpeechLocale,
  formatRecordingDuration,
  getSpeechRecognitionConstructor,
  getVoiceCapabilities,
  normalizeSpokenVietnameseNumbers,
  pickSupportedRecorderMimeType,
  sanitizeMarkdownForSpeech,
  selectSpeechVoice,
  splitTextIntoSpeechChunks,
} from '../../utils/aiVoiceHelpers';

/*
 * Bộ render Markdown gọn nhẹ sang JSX cho câu trả lời của Nuna (không dùng thư viện ngoài hay dangerouslySetInnerHTML).
 * Hỗ trợ: tiêu đề #..####, đường kẻ ---, trích dẫn >, danh sách gạch đầu dòng/đánh số, **đậm**, *nghiêng* và `code`.
 */
const renderInlineFormatting = (text) => {
  if (!text) return null;
  const tokens = String(text).split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*\n]+\*)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith('**') && token.endsWith('**') && token.length > 4) {
      return (
        <strong key={idx} className="font-bold text-slate-950">
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (token.startsWith('`') && token.endsWith('`') && token.length > 2) {
      return (
        <code
          key={idx}
          className="rounded-md border border-blue-200/80 bg-blue-50/80 px-1.5 py-0.5 text-[12.5px] font-semibold text-[#1D4ED8]"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    if (token.startsWith('*') && token.endsWith('*') && token.length > 2 && !token.startsWith('**')) {
      return (
        <em key={idx} className="italic text-slate-800">
          {token.slice(1, -1)}
        </em>
      );
    }
    return token;
  });
};

const AiMarkdownMessage = ({ content }) => {
  const lines = String(content || '').split('\n');
  const elements = [];
  let listItems = [];
  let listType = 'ul';

  const flushList = (keySuffix) => {
    if (listItems.length === 0) return;
    if (listType === 'ol') {
      const startNum = listItems[0]?.num || 1;
      elements.push(
        <ol
          key={`list-${keySuffix}`}
          start={startNum}
          className="my-2 list-decimal space-y-1.5 pl-5 text-[14px] leading-relaxed text-slate-800 marker:font-bold marker:text-[#1D4ED8]"
        >
          {listItems.map((item, i) => (
            <li key={i} value={item.num} className="pl-0.5">
              {renderInlineFormatting(item.text)}
            </li>
          ))}
        </ol>
      );
    } else {
      elements.push(
        <ul
          key={`list-${keySuffix}`}
          className="my-2 list-disc space-y-1.5 pl-5 text-[14px] leading-relaxed text-slate-800 marker:text-[#1D4ED8]"
        >
          {listItems.map((item, i) => (
            <li key={i} className="pl-0.5">
              {renderInlineFormatting(item.text)}
            </li>
          ))}
        </ul>
      );
    }
    listItems = [];
  };

  lines.forEach((rawLine, index) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(index);
      return;
    }

    // Đường phân cách ngang (---, ***, ___)
    if (/^([-*_])\1{2,}$/.test(line)) {
      flushList(index);
      elements.push(<hr key={index} className="my-3 border-t border-slate-200/90" />);
      return;
    }

    if (line.startsWith('#### ')) {
      flushList(index);
      elements.push(
        <h4
          key={index}
          className="mt-3 mb-1 text-[13.5px] font-bold text-slate-900"
        >
          {renderInlineFormatting(line.slice(5))}
        </h4>
      );
      return;
    }

    if (line.startsWith('### ') || line.startsWith('## ') || line.startsWith('# ')) {
      flushList(index);
      const titleText = line.replace(/^#{1,3}\s+/, '');
      elements.push(
        <div
          key={index}
          className="mt-2.5 mb-1.5 border-b border-slate-200/80 pb-1 text-[14.5px] font-bold text-slate-950 first:mt-0"
        >
          {renderInlineFormatting(titleText)}
        </div>
      );
      return;
    }

    if (line.startsWith('> ')) {
      flushList(index);
      elements.push(
        <blockquote
          key={index}
          className="my-2 rounded-r-lg border-l-2 border-[#1D4ED8] bg-[#EFF6FF]/60 px-3 py-2 text-[13px] leading-relaxed text-slate-700 italic"
        >
          {renderInlineFormatting(line.slice(2))}
        </blockquote>
      );
      return;
    }

    const bulletMatch = line.match(/^[-+•*]\s+(.*)$/);
    if (bulletMatch) {
      if (listType !== 'ul') {
        flushList(index);
        listType = 'ul';
      }
      listItems.push({ text: bulletMatch[1] });
      return;
    }

    const orderedMatch = line.match(/^(\d+)\.\s+(.*)$/);
    if (orderedMatch) {
      if (listType !== 'ol') {
        flushList(index);
        listType = 'ol';
      }
      listItems.push({
        num: Number(orderedMatch[1]) || listItems.length + 1,
        text: orderedMatch[2],
      });
      return;
    }

    flushList(index);
    elements.push(
      <p key={index} className="my-1.5 text-[14px] leading-relaxed text-slate-800 first:mt-0 last:mb-0">
        {renderInlineFormatting(line)}
      </p>
    );
  });

  flushList('end');
  return <div className="space-y-1.5">{elements}</div>;
};

const PLATFORM_QUICK_TOPICS = [
  {
    label: 'Cách làm Full Test và Điểm 990',
    prompt: 'Hướng dẫn chi tiết cách làm bài Full Test 200 câu, cơ chế tự lưu khi F5 và cách quy đổi điểm TOEIC 990 trên trang web.',
  },
  {
    label: 'Nghe chép chính tả Dictation',
    prompt: 'Tính năng luyện nghe chép chính tả (Dictation) trên trang web hoạt động như thế nào và có những phím tắt gì?',
  },
  {
    label: 'Lớp học và Bài tập PDF',
    prompt: 'Hệ thống Lớp học trực tuyến hỗ trợ giao bài tập PDF, học viên nộp bài PDF, xem trước PDF và chấm điểm như thế nào?',
  },
  {
    label: 'Đề thi VIP và Đăng ký Giáo viên',
    prompt: 'Đề thi VIP trên hệ thống có quyền lợi gì, cách mua đề VIP hoặc đăng ký Giáo viên qua PayOS như thế nào?',
  },
];

const AUTO_SPEAK_STORAGE_KEY = 'nuna_ai_auto_speak_voice';

const AiAssistantWidget = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const voiceCapabilities = useMemo(() => getVoiceCapabilities(), []);

  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [examResult, setExamResult] = useState(null);
  const [focusedQuestion, setFocusedQuestion] = useState(null);
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [copiedMsgId, setCopiedMsgId] = useState(null);

  // Trạng thái nhập giọng nói (1 nút Micro duy nhất: 'browser' dùng Web Speech API, 'gemini' dùng MediaRecorder gửi WAV)
  const [voiceMode, setVoiceMode] = useState(() => {
    if (voiceCapabilities.hasWebSpeech) return 'browser';
    if (voiceCapabilities.hasMediaRecorder) return 'gemini';
    return 'browser';
  });
  const [voiceLang, setVoiceLang] = useState('vi-VN');
  const [voiceState, setVoiceState] = useState('idle'); // 'idle' | 'listening' | 'recording'
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [audioLevel, setAudioLevel] = useState(0);
  const [voiceError, setVoiceError] = useState(null);

  // Trạng thái đọc phản hồi (TTS): ưu tiên audio từ backend /api/ai/tts, dự phòng bằng SpeechSynthesis trình duyệt
  const [speakingMsgId, setSpeakingMsgId] = useState(null);
  const [availableVoices, setAvailableVoices] = useState([]);
  const [autoSpeakOnVoice, setAutoSpeakOnVoice] = useState(() => {
    try {
      const saved = localStorage.getItem(AUTO_SPEAK_STORAGE_KEY);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Chào bạn, mình là **Nuna**.\n\nBạn có thể nhập câu hỏi hoặc bấm **Micro** để hỏi trực tiếp về từng câu TOEIC (#1–#200), từ vựng, ngữ pháp và cách sử dụng hệ thống.',
      suggestedFollowUps: PLATFORM_QUICK_TOPICS,
    },
  ]);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // Dùng ref để giữ đối tượng micro/audio và tránh stale closure trong các callback bất đồng bộ
  const recognitionRef = useRef(null);
  const bgRecognitionRef = useRef(null);
  const bgTranscriptRef = useRef('');
  const silenceTimerRef = useRef(null);
  const preVoiceDraftRef = useRef('');
  const finalTranscriptRef = useRef('');
  const combinedTranscriptRef = useRef('');
  const browserDidFinalizeRef = useRef(false);

  const mediaRecorderRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const audioChunksRef = useRef([]);
  const audioContextRef = useRef(null);
  const levelRafRef = useRef(null);
  const recordIntervalRef = useRef(null);
  const recordingDurationRef = useRef(0);
  const voiceCancelledRef = useRef(false);
  // Tăng mỗi khi dừng/đổi câu đọc để hủy các callback phát audio của phiên đọc cũ
  const speechSessionRef = useRef(0);
  const ttsAudioRef = useRef(null);
  const ttsObjectUrlRef = useRef(null);
  const speakMessageRef = useRef(null);
  const sendMessageRef = useRef(null);
  const sendVoiceAudioRef = useRef(null);

  // Ẩn hoàn toàn widget khi học viên đang làm bài thi trực tiếp (/courses/:testId/take) để giữ nghiêm túc phòng thi
  const isLiveExamRoute = /^\/courses\/[^/]+\/take/i.test(location.pathname);

  // Nạp sẵn danh sách giọng đọc của trình duyệt phục vụ fallback khi cần
  useEffect(() => {
    if (!voiceCapabilities.hasTts) return undefined;
    const synth = window.speechSynthesis;
    const loadVoices = () => {
      try {
        const list = synth.getVoices();
        if (Array.isArray(list) && list.length > 0) {
          setAvailableVoices(list);
        }
      } catch {
        // Bỏ qua nếu trình duyệt chặn liệt kê giọng đọc
      }
    };
    loadVoices();
    synth.addEventListener?.('voiceschanged', loadVoices);
    return () => {
      synth.removeEventListener?.('voiceschanged', loadVoices);
    };
  }, [voiceCapabilities.hasTts]);

  // Xóa ngữ cảnh kết quả bài thi cũ khi người dùng rời khỏi trang /results/:resultId
  useEffect(() => {
    if (!location.pathname.startsWith('/results/')) {
      setExamResult(null);
      setFocusedQuestion(null);
    }
  }, [location.pathname]);

  const scrollToBottom = useCallback(() => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }, 60);
  }, []);

  // Tạo câu trả lời dự phòng ngay tại frontend nếu mất mạng hoặc backend AI bận (tận dụng dữ liệu câu hỏi đã có)
  const buildClientFallbackReply = useCallback((promptText, activeResult, activeQuestion) => {
    const lower = String(promptText || '').toLowerCase();

    if (activeQuestion) {
      const qNum = activeQuestion.questionNumber;
      const partNum = activeQuestion.partNumber || '';
      const selected = activeQuestion.selectedAnswer ? activeQuestion.selectedAnswer : 'Bỏ trống';
      const correct = activeQuestion.correctAnswer || 'N/A';
      const statusText = !activeQuestion.selectedAnswer
        ? 'Bạn chưa chọn đáp án (Bỏ trống)'
        : activeQuestion.correct
          ? 'Bạn đã làm ĐÚNG'
          : 'Bạn đã chọn chưa chính xác';

      const lines = [
        `### Giải thích chi tiết Câu #${qNum}${partNum ? ` (Part ${partNum})` : ''}`,
        `- **Trạng thái bài làm**: ${statusText} — Bạn chọn **${selected}** | Đáp án đúng: **${correct}**`,
      ];

      if (activeQuestion.questionContent) {
        lines.push(`- **Nội dung câu hỏi**: ${activeQuestion.questionContent}`);
      }
      if (activeQuestion.paragraph) {
        lines.push(`\n**Đoạn văn (Passage):**\n> ${String(activeQuestion.paragraph).replace(/\n/g, '\n> ')}`);
      }
      if (activeQuestion.transcript) {
        lines.push(`\n**Lời thoại âm thanh (Transcript):**\n> ${String(activeQuestion.transcript).replace(/\n/g, '\n> ')}`);
      }
      if (activeQuestion.translation) {
        lines.push(`\n**Tạm dịch đoạn văn / hội thoại:**\n${activeQuestion.translation}`);
      }

      const opts = [];
      if (activeQuestion.optionA) opts.push(`- **A.** ${activeQuestion.optionA}${correct === 'A' ? ' *(Đáp án đúng)*' : ''}`);
      if (activeQuestion.optionB) opts.push(`- **B.** ${activeQuestion.optionB}${correct === 'B' ? ' *(Đáp án đúng)*' : ''}`);
      if (activeQuestion.optionC) opts.push(`- **C.** ${activeQuestion.optionC}${correct === 'C' ? ' *(Đáp án đúng)*' : ''}`);
      if (activeQuestion.optionD) opts.push(`- **D.** ${activeQuestion.optionD}${correct === 'D' ? ' *(Đáp án đúng)*' : ''}`);
      if (opts.length > 0) {
        lines.push(`\n**Các phương án lựa chọn:**\n${opts.join('\n')}`);
      }

      if (activeQuestion.explanation) {
        lines.push(`\n**Giải thích và Phân tích chi tiết:**\n${activeQuestion.explanation}`);
      } else {
        lines.push(
          `\n**Phân tích trọng tâm:**\n- Đáp án đúng của Câu #${qNum} là **${correct}**. Bạn hãy đối chiếu từ khóa trong câu hỏi/transcript với phương án **${correct}** để nắm chắc ngữ cảnh.`
        );
      }

      return {
        reply: lines.join('\n'),
        referencedQuestionNumber: qNum,
        suggestedFollowUps: [
          `Từ vựng và cấu trúc ngữ pháp cần nhớ ở câu #${qNum}`,
          `Mẹo tránh bẫy thường gặp ở câu #${qNum}`,
          'Phân tích tổng quan kết quả bài thi này',
        ],
      };
    }

    if (
      lower.includes('bao nhiêu câu') ||
      lower.includes('cấu trúc') ||
      lower.includes('thang điểm') ||
      lower.includes('thời gian làm')
    ) {
      return {
        reply: [
          '### Cấu trúc chuẩn của bài thi TOEIC (Listening and Reading)',
          'Một đề thi **TOEIC Full Test** tiêu chuẩn gồm **200 câu hỏi trắc nghiệm**, thực hiện trong **120 phút** với tổng điểm **10 – 990 điểm**:',
          '1. **Phần Nghe (Listening Comprehension — 100 câu / ~45 phút | 5 – 495 điểm):**',
          '   - **Part 1 (6 câu — Câu 1–6)**: Mô tả tranh (*Photographs*).',
          '   - **Part 2 (25 câu — Câu 7–31)**: Hỏi – Đáp ngắn (*Question – Response*, 3 lựa chọn A/B/C).',
          '   - **Part 3 (39 câu — Câu 32–70)**: Đoạn hội thoại ngắn (*Conversations*, 13 đoạn × 3 câu).',
          '   - **Part 4 (30 câu — Câu 71–100)**: Bài nói ngắn (*Short Talks*, 10 bài × 3 câu).',
          '2. **Phần Đọc (Reading Comprehension — 100 câu / 75 phút | 5 – 495 điểm):**',
          '   - **Part 5 (30 câu — Câu 101–130)**: Điền vào câu chưa hoàn chỉnh (*Incomplete Sentences*).',
          '   - **Part 6 (16 câu — Câu 131–146)**: Điền vào đoạn văn (*Text Completion*, 4 đoạn × 4 câu).',
          '   - **Part 7 (54 câu — Câu 147–200)**: Đọc hiểu đoạn đơn và đoạn kép/ba (*Reading Comprehension*).',
        ].join('\n'),
        referencedQuestionNumber: null,
        suggestedFollowUps: [
          'Chiến thuật phân bổ thời gian làm Reading (Part 5, 6, 7)',
          'Mẹo nghe hiệu quả cho Part 2 và Part 3',
          'Cách làm bài thi TOEIC trên trang web như thế nào?',
        ],
      };
    }

    if (activeResult) {
      const total = activeResult.totalQuestions || activeResult.questions?.length || 0;
      const correctCount = activeResult.correctCount || 0;
      const accuracy = total > 0 ? Math.round((correctCount * 100) / total) : 0;
      return {
        reply: [
          `### Tổng quan bài làm: **${activeResult.testTitle || 'Đề thi TOEIC'}**`,
          `- **Điểm quy đổi**: **${activeResult.score || 0}** điểm (Listening: **${activeResult.listeningScore || 0}** | Reading: **${activeResult.readingScore || 0}**)`,
          `- **Độ chính xác**: **${correctCount}/${total}** câu đúng (**${accuracy}%**)`,
          '',
          'Bạn có thể chọn bất kỳ câu nào ở thanh **"Ngữ cảnh đang hỏi"** phía trên hoặc gõ trực tiếp số câu (ví dụ: *"Giải thích câu 8"*, *"Nội dung câu 15 là gì"*) để mình phân tích chi tiết!',
        ].join('\n'),
        referencedQuestionNumber: null,
        suggestedFollowUps: [
          'Giải thích câu 1 giúp mình',
          'Giải thích câu 8 giúp mình',
          'Gợi ý lộ trình cải thiện điểm từ kết quả này',
        ],
      };
    }

    if (
      lower.includes('lớp học') ||
      lower.includes('classroom') ||
      lower.includes('pdf') ||
      lower.includes('xem trước') ||
      lower.includes('gmail') ||
      lower.includes('email')
    ) {
      return {
        reply: [
          '### Hệ thống Lớp học trực tuyến, Xem trước PDF và Thông báo Gmail (`/classrooms`)',
          '- **4 tab trực quan**: **Bảng tin**, **Bài tập trên lớp**, **Mọi người**, và **Điểm số**.',
          '- **Xem trước tài liệu PDF trực tiếp**: Ở mỗi tài liệu PDF trong lớp, bạn bấm nút **"Xem trước"** để mở cửa sổ đọc PDF trực tiếp ngay trên trình duyệt, hoặc bấm **"Tải PDF"** để tải về máy.',
          '- **Mời học viên hàng loạt qua Gmail**: Giáo viên bấm **"Mời qua Gmail"** và nhập danh sách địa chỉ Gmail; học viên đã có tài khoản sẽ được **duyệt thẳng vào lớp**, đồng thời nhận email lời mời kèm Mã lớp (`Class Code`).',
          '- **Thông báo bài tập qua Gmail**: Khi Giáo viên giao bài tập mới, đổi hạn nộp hoặc đăng thông báo Bảng tin, hệ thống tự động gửi email thông báo tới Gmail của toàn bộ học viên trong lớp.',
        ].join('\n'),
        referencedQuestionNumber: null,
        suggestedFollowUps: [
          'Đề thi VIP và Đăng ký Giáo viên qua PayOS hoạt động thế nào?',
          'Hướng dẫn luyện nghe chép chính tả Dictation',
          'Cách làm Full Test 200 câu và tự động lưu khi F5',
        ],
      };
    }

    if (
      lower.includes('vip') ||
      lower.includes('payos') ||
      lower.includes('thanh toán') ||
      lower.includes('giáo viên') ||
      lower.includes('hết hạn')
    ) {
      return {
        reply: [
          '### Đề thi VIP và Đăng ký Giáo viên qua Cổng thanh toán PayOS',
          '- **Mua Đề VIP (Mua 1 lần — Sở hữu vĩnh viễn)**: Mỗi đề VIP có giá VND riêng do Admin thiết lập; quét mã QR VietQR qua **PayOS**, hệ thống xác nhận tự động qua Webhook và mở khóa vĩnh viễn đề đó.',
          '- **Đăng ký Giáo viên (`/teacher/application`)**: Lệ phí xét duyệt là **2.000 ₫** qua PayOS. Nếu link thanh toán cũ hết hạn, bạn chỉ cần bấm tạo lại mã QR PayOS mới ngay trên trang để tiếp tục thanh toán; sau khi thanh toán xong, hồ sơ chuyển sang chờ Admin phê duyệt cấp quyền `ROLE_TEACHER`.',
          '- **Tra cứu giao dịch**: Xem lịch sử biên nhận tại **Hồ sơ cá nhân (`/profile?tab=payments`)**.',
        ].join('\n'),
        referencedQuestionNumber: null,
        suggestedFollowUps: [
          'Lớp học và Tài liệu PDF',
          'Kho 20 bộ đề ETS và YBM',
          'Cách tính điểm TOEIC 990',
        ],
      };
    }

    return {
      reply: [
        '### Nuna có thể hỗ trợ bạn ngay các nội dung sau:',
        '- **Giải thích bài thi (`/results/:resultId`)**: Phân tích đáp án, lời thoại Transcript, bản dịch và từ vựng cho từng câu **#1 – #200**.',
        '- **Luyện thi TOEIC (`/courses`)**: Kho **20 đề chuẩn ETS và YBM 2026**, làm Full Test 120 phút (tự lưu khi F5), luyện từng Part và nghe chép chính tả **Dictation**.',
        '- **Lớp học và Nâng cấp VIP**: Xem trước PDF trực tiếp trong lớp học, mời học viên qua Gmail, mua đề VIP và đăng ký Giáo viên qua **PayOS**.',
      ].join('\n'),
      referencedQuestionNumber: null,
      suggestedFollowUps: [
        'Cấu trúc đề TOEIC 200 câu',
        'Cách làm Full Test và Điểm 990',
        'Nghe chép chính tả Dictation',
      ],
    };
  }, []);

  // Dừng phát mọi âm thanh TTS (cả audio MP3 từ backend lẫn SpeechSynthesis của trình duyệt) và dọn blob URL
  const stopSpeaking = useCallback(() => {
    speechSessionRef.current += 1;
    if (ttsAudioRef.current) {
      try {
        ttsAudioRef.current.pause();
        ttsAudioRef.current.removeAttribute('src');
        ttsAudioRef.current.load();
      } catch {
        // Bỏ qua lỗi khi dừng HTMLAudioElement
      }
    }
    if (ttsObjectUrlRef.current) {
      try {
        URL.revokeObjectURL(ttsObjectUrlRef.current);
      } catch {
        // Bỏ qua lỗi giải phóng ObjectURL
      }
      ttsObjectUrlRef.current = null;
    }
    if (voiceCapabilities.hasTts) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Bỏ qua lỗi hủy SpeechSynthesis
      }
    }
    setSpeakingMsgId(null);
  }, [voiceCapabilities.hasTts]);

  // Đọc dự phòng bằng Web SpeechSynthesis: cắt text thành từng đoạn <= 220 ký tự và đọc nối tiếp
  // (tránh lỗi trình duyệt Chrome tự ngắt giữa chừng nếu utterance quá dài)
  const speakWithBrowserFallback = useCallback(
    (sessionId, plainText, targetLocale) => {
      if (!voiceCapabilities.hasTts || speechSessionRef.current !== sessionId) {
        setSpeakingMsgId(null);
        return;
      }
      const chunks = splitTextIntoSpeechChunks(plainText, 220);
      if (chunks.length === 0) {
        setSpeakingMsgId(null);
        return;
      }

      const synth = window.speechSynthesis;
      const voicesNow = availableVoices.length > 0 ? availableVoices : synth.getVoices?.() || [];
      const chosenVoice = selectSpeechVoice(voicesNow, targetLocale);

      if (!chosenVoice && targetLocale.toLowerCase().startsWith('vi')) {
        setSpeakingMsgId(null);
        setVoiceError({
          message:
            'Trình duyệt trên máy chưa có gói giọng đọc Tiếng Việt và tạm thời không kết nối được máy chủ đọc giọng nói.',
        });
        return;
      }

      try {
        synth.cancel();
      } catch {
        // Bỏ qua lỗi cancel trước khi đọc mới
      }

      // Chờ 75ms sau synth.cancel() để bộ đọc trình duyệt kịp reset hàng đợi rồi mới phát đoạn đầu
      setTimeout(() => {
        if (speechSessionRef.current !== sessionId) return;
        try {
          synth.resume?.();
        } catch {
          // Bỏ qua lỗi resume
        }

        const speakChunkAt = (index) => {
          if (speechSessionRef.current !== sessionId || index >= chunks.length) {
            if (speechSessionRef.current === sessionId) {
              setSpeakingMsgId(null);
            }
            return;
          }
          const utterance = new SpeechSynthesisUtterance(chunks[index]);
          utterance.lang = chosenVoice?.lang || targetLocale;
          if (chosenVoice) {
            utterance.voice = chosenVoice;
          }
          utterance.rate = 1.0;
          utterance.pitch = 1.0;
          utterance.onend = () => {
            if (speechSessionRef.current !== sessionId) return;
            speakChunkAt(index + 1);
          };
          utterance.onerror = () => {
            if (speechSessionRef.current === sessionId) {
              setSpeakingMsgId(null);
            }
          };
          synth.speak(utterance);
        };

        speakChunkAt(0);
      }, 75);
    },
    [availableVoices, voiceCapabilities.hasTts]
  );

  // Đọc thành tiếng một tin nhắn: ưu tiên gọi POST /api/ai/tts lấy audio/mpeg, nếu lỗi hoặc bị chặn thì lùi về SpeechSynthesis
  const speakMessage = useCallback(
    async (msgId, rawText) => {
      if (speakingMsgId === msgId) {
        stopSpeaking();
        return;
      }

      const plainText = sanitizeMarkdownForSpeech(rawText);
      if (!plainText) return;

      stopSpeaking();
      const sessionId = speechSessionRef.current;
      const targetLocale = detectSpeechLocale(plainText, voiceLang);
      const langCode = targetLocale.toLowerCase().startsWith('en') ? 'en' : 'vi';

      setSpeakingMsgId(msgId);
      setVoiceError(null);

      try {
        const audioBlob = await aiService.synthesizeSpeech({
          text: plainText,
          lang: langCode,
        });
        if (speechSessionRef.current !== sessionId) return;

        if (audioBlob && audioBlob.size > 128) {
          const objectUrl = URL.createObjectURL(audioBlob);
          ttsObjectUrlRef.current = objectUrl;
          const player = new Audio(objectUrl);
          player.rate = 1.0;
          player.onended = () => {
            if (speechSessionRef.current === sessionId) {
              setSpeakingMsgId(null);
            }
          };
          player.onerror = () => {
            if (speechSessionRef.current === sessionId) {
              speakWithBrowserFallback(sessionId, plainText, targetLocale);
            }
          };
          ttsAudioRef.current = player;
          await player.play();
          return;
        }
      } catch {
        // Chuyển sang giọng đọc trình duyệt nếu backend TTS không phản hồi hoặc trình duyệt chặn autoplay
      }

      if (speechSessionRef.current === sessionId) {
        speakWithBrowserFallback(sessionId, plainText, targetLocale);
      }
    },
    [speakingMsgId, speakWithBrowserFallback, stopSpeaking, voiceLang]
  );

  useEffect(() => {
    speakMessageRef.current = speakMessage;
  }, [speakMessage]);

  // Giải phóng toàn bộ tài nguyên phần cứng khi dừng/hủy ghi âm (timer, SpeechRecognition nền, AudioContext, track micro)
  const cleanupRecordingResources = useCallback(() => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    if (bgRecognitionRef.current) {
      try {
        bgRecognitionRef.current.abort?.();
        bgRecognitionRef.current.stop?.();
      } catch {
        // Bỏ qua lỗi dừng nhận diện nền
      }
      bgRecognitionRef.current = null;
    }
    if (recordIntervalRef.current) {
      clearInterval(recordIntervalRef.current);
      recordIntervalRef.current = null;
    }
    if (levelRafRef.current) {
      cancelAnimationFrame(levelRafRef.current);
      levelRafRef.current = null;
    }
    if (audioContextRef.current) {
      try {
        audioContextRef.current.close();
      } catch {
        // Bỏ qua lỗi đóng AudioContext
      }
      audioContextRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // Bỏ qua lỗi dừng track micro
        }
      });
      mediaStreamRef.current = null;
    }
    setAudioLevel(0);
  }, []);

  // Hủy phiên thu giọng nói hiện tại và khôi phục lại nội dung người dùng đang gõ dở trước khi bấm Micro
  const cancelVoiceCapture = useCallback(() => {
    voiceCancelledRef.current = true;
    browserDidFinalizeRef.current = true;
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort?.();
        recognitionRef.current.stop?.();
      } catch {
        // Bỏ qua lỗi hủy SpeechRecognition
      }
      recognitionRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // Bỏ qua lỗi dừng MediaRecorder
      }
    }
    cleanupRecordingResources();
    setVoiceState('idle');
    setRecordingSeconds(0);
    recordingDurationRef.current = 0;
    if (preVoiceDraftRef.current !== undefined) {
      setInputValue(preVoiceDraftRef.current);
      preVoiceDraftRef.current = '';
    }
  }, [cleanupRecordingResources]);

  // Xác định resultId và câu hỏi đang được nhắc tới (hỗ trợ bắt số câu trong câu nói như "câu tám" -> 8)
  const resolveActiveExamTarget = useCallback(
    (overrideContext = {}, textForQuestionMatch = '') => {
      const activeResult = overrideContext.result !== undefined ? overrideContext.result : examResult;
      let activeQuestion =
        overrideContext.question !== undefined ? overrideContext.question : focusedQuestion;

      if (textForQuestionMatch && activeResult?.questions?.length) {
        const normalizedMatchText = normalizeSpokenVietnameseNumbers(textForQuestionMatch);
        const match = normalizedMatchText.match(/(?:câu|cau|question|q|#)\s*(?:số|so)?\s*(\d{1,3})\b/i);
        if (match) {
          const parsedNum = Number(match[1]);
          const matchedFromPrompt = activeResult.questions.find(
            (q) => Number(q.questionNumber) === parsedNum
          );
          if (matchedFromPrompt) {
            activeQuestion = matchedFromPrompt;
            setFocusedQuestion(matchedFromPrompt);
          }
        }
      }

      const routeResultIdMatch = location.pathname.match(/^\/results\/([^/?#]+)/i);
      const resolvedResultId =
        activeResult?.testResultId || (routeResultIdMatch ? routeResultIdMatch[1] : null);

      return { activeResult, activeQuestion, resolvedResultId };
    },
    [examResult, focusedQuestion, location.pathname]
  );

  // Gửi câu hỏi dạng văn bản lên POST /api/ai/chat kèm ngữ cảnh kết quả bài thi, câu hỏi và lịch sử hội thoại
  const sendMessage = useCallback(
    async (rawPrompt, overrideContext = {}) => {
      const promptText = String(rawPrompt || '').trim();
      if (!promptText || loading) return;

      const viaVoice = Boolean(overrideContext.viaVoice);
      const { activeResult, activeQuestion, resolvedResultId } = resolveActiveExamTarget(
        overrideContext,
        promptText
      );

      const userMsg = {
        id: `user-${Date.now()}`,
        role: 'user',
        content: promptText,
        viaVoiceAudio: viaVoice,
        questionBadge: activeQuestion ? `Câu #${activeQuestion.questionNumber}` : null,
      };

      const historyPayload = buildHistoryPayload(messages);

      setMessages((prev) => [...prev, userMsg]);
      setInputValue('');
      preVoiceDraftRef.current = '';
      combinedTranscriptRef.current = '';
      finalTranscriptRef.current = '';
      setVoiceError(null);
      setLoading(true);
      scrollToBottom();

      try {
        const response = await aiService.chat({
          message: promptText,
          resultId: resolvedResultId,
          questionId: activeQuestion?.questionId || null,
          questionNumber: activeQuestion?.questionNumber || null,
          pageContext: location.pathname,
          history: historyPayload,
        });

        const data = response?.data;
        const replyText =
          data?.reply ||
          'Mình đã ghi nhận câu hỏi của bạn nhưng phản hồi hiện đang trống. Bạn vui lòng thử hỏi lại nhé!';

        if (data?.referencedQuestionNumber && activeResult?.questions) {
          const matchedQ = activeResult.questions.find(
            (q) => Number(q.questionNumber) === Number(data.referencedQuestionNumber)
          );
          if (matchedQ) {
            setFocusedQuestion(matchedQ);
          }
        }

        const aiMsgId = `ai-${Date.now()}`;
        setMessages((prev) => [
          ...prev,
          {
            id: aiMsgId,
            role: 'assistant',
            content: replyText,
            referencedQuestionNumber:
              data?.referencedQuestionNumber || activeQuestion?.questionNumber || null,
            suggestedFollowUps: Array.isArray(data?.suggestedFollowUps) ? data.suggestedFollowUps : [],
          },
        ]);

        if (viaVoice && autoSpeakOnVoice) {
          speakMessageRef.current?.(aiMsgId, replyText);
        }
      } catch (err) {
        const localFallback = buildClientFallbackReply(promptText, activeResult, activeQuestion);
        if (localFallback) {
          const fallbackMsgId = `ai-fallback-${Date.now()}`;
          setMessages((prev) => [
            ...prev,
            {
              id: fallbackMsgId,
              role: 'assistant',
              content: localFallback.reply,
              referencedQuestionNumber: localFallback.referencedQuestionNumber,
              suggestedFollowUps: localFallback.suggestedFollowUps,
            },
          ]);
          if (viaVoice && autoSpeakOnVoice) {
            speakMessageRef.current?.(fallbackMsgId, localFallback.reply);
          }
        } else {
          const errMsg =
            err?.response?.data?.message ||
            'Hiện tại kết nối tới Trợ lý AI đang bận. Bạn vui lòng thử lại sau giây lát nhé.';
          setMessages((prev) => [
            ...prev,
            {
              id: `err-${Date.now()}`,
              role: 'assistant',
              isError: true,
              content: errMsg,
            },
          ]);
        }
      } finally {
        setLoading(false);
        scrollToBottom();
      }
    },
    [
      autoSpeakOnVoice,
      buildClientFallbackReply,
      loading,
      location.pathname,
      messages,
      resolveActiveExamTarget,
      scrollToBottom,
    ]
  );

  // Gửi file ghi âm WAV lên POST /api/ai/voice-chat (chỉ dành cho người dùng đã đăng nhập);
  // nếu endpoint lỗi nhưng đã bắt được clientTranscript song song thì trả lời dự phòng tại trình duyệt
  const sendVoiceAudio = useCallback(
    async (audioBlob, fileName, durationSec, clientTranscript = '') => {
      if (!audioBlob || loading) return;
      if (!isAuthenticated) {
        setVoiceError({
          message: 'Tính năng ghi âm gửi trực tiếp cho AI chỉ dành cho tài khoản đã đăng nhập.',
          actionLabel: 'Đăng nhập ngay',
          actionType: 'login',
        });
        return;
      }

      const trimmedClientTranscript = String(clientTranscript || '').trim();
      const { activeResult, activeQuestion, resolvedResultId } = resolveActiveExamTarget(
        {},
        trimmedClientTranscript
      );
      const tempUserMsgId = `user-voice-${Date.now()}`;
      const historyPayload = buildHistoryPayload(messages);

      setMessages((prev) => [
        ...prev,
        {
          id: tempUserMsgId,
          role: 'user',
          content:
            trimmedClientTranscript ||
            `Đang gửi câu hỏi giọng nói (${formatRecordingDuration(durationSec)})...`,
          viaVoiceAudio: true,
          questionBadge: activeQuestion ? `Câu #${activeQuestion.questionNumber}` : null,
        },
      ]);
      setInputValue('');
      preVoiceDraftRef.current = '';
      setVoiceError(null);
      setLoading(true);
      scrollToBottom();

      try {
        const response = await aiService.voiceChat({
          audioBlob,
          fileName,
          resultId: resolvedResultId,
          questionId: activeQuestion?.questionId || null,
          questionNumber: activeQuestion?.questionNumber || null,
          pageContext: location.pathname,
          history: historyPayload,
          languageHint: voiceLang.startsWith('en') ? 'en' : 'vi',
          clientTranscript: trimmedClientTranscript,
        });

        const data = response?.data;
        const transcriptText = data?.userTranscript
          ? String(data.userTranscript).trim()
          : trimmedClientTranscript || '(Tin nhắn thoại)';
        const replyText =
          data?.reply ||
          'Mình đã nghe đoạn ghi âm nhưng chưa tạo được phản hồi. Bạn vui lòng thử lại nhé!';

        if (data?.referencedQuestionNumber && activeResult?.questions) {
          const matchedQ = activeResult.questions.find(
            (q) => Number(q.questionNumber) === Number(data.referencedQuestionNumber)
          );
          if (matchedQ) {
            setFocusedQuestion(matchedQ);
          }
        }

        const resolvedQuestionBadge = data?.referencedQuestionNumber
          ? `Câu #${data.referencedQuestionNumber}`
          : activeQuestion
            ? `Câu #${activeQuestion.questionNumber}`
            : null;

        const aiMsgId = `ai-voice-${Date.now()}`;
        setMessages((prev) => [
          ...prev.map((m) =>
            m.id === tempUserMsgId
              ? {
                ...m,
                content: transcriptText,
                questionBadge: resolvedQuestionBadge,
              }
              : m
          ),
          {
            id: aiMsgId,
            role: 'assistant',
            content: replyText,
            referencedQuestionNumber:
              data?.referencedQuestionNumber || activeQuestion?.questionNumber || null,
            suggestedFollowUps: Array.isArray(data?.suggestedFollowUps)
              ? data.suggestedFollowUps
              : [],
          },
        ]);

        if (autoSpeakOnVoice) {
          speakMessageRef.current?.(aiMsgId, replyText);
        }
      } catch (err) {
        // Nếu endpoint voice-chat lỗi nhưng có clientTranscript thu song song thì vẫn cố trả lời dự phòng
        if (trimmedClientTranscript) {
          const localFallback = buildClientFallbackReply(
            trimmedClientTranscript,
            activeResult,
            activeQuestion
          );
          if (localFallback) {
            const fallbackMsgId = `ai-voice-fallback-${Date.now()}`;
            setMessages((prev) => [
              ...prev.map((m) =>
                m.id === tempUserMsgId ? { ...m, content: trimmedClientTranscript } : m
              ),
              {
                id: fallbackMsgId,
                role: 'assistant',
                content: localFallback.reply,
                referencedQuestionNumber: localFallback.referencedQuestionNumber,
                suggestedFollowUps: localFallback.suggestedFollowUps,
              },
            ]);
            if (autoSpeakOnVoice) {
              speakMessageRef.current?.(fallbackMsgId, localFallback.reply);
            }
            return;
          }
        }

        const errCode = Number(err?.response?.data?.code);
        const errMsg =
          err?.response?.data?.message ||
          'Không thể xử lý đoạn ghi âm lúc này. Bạn vui lòng thử lại hoặc dùng nhận diện nhanh.';

        setMessages((prev) => prev.filter((m) => m.id !== tempUserMsgId));
        if (errCode === 3018 && voiceCapabilities.hasWebSpeech) {
          setVoiceError({
            message: errMsg,
            actionLabel: 'Dùng nhận diện trình duyệt',
            actionType: 'switch-browser',
          });
        } else {
          setMessages((prev) => [
            ...prev,
            {
              id: `err-voice-${Date.now()}`,
              role: 'assistant',
              isError: true,
              content: errMsg,
            },
          ]);
        }
      } finally {
        setLoading(false);
        scrollToBottom();
      }
    },
    [
      autoSpeakOnVoice,
      buildClientFallbackReply,
      isAuthenticated,
      loading,
      location.pathname,
      messages,
      resolveActiveExamTarget,
      scrollToBottom,
      voiceCapabilities.hasWebSpeech,
      voiceLang,
    ]
  );

  useEffect(() => {
    sendMessageRef.current = sendMessage;
  }, [sendMessage]);

  useEffect(() => {
    sendVoiceAudioRef.current = sendVoiceAudio;
  }, [sendVoiceAudio]);

  const stopVoiceInput = useCallback(
    (cancelOnly = false) => {
      voiceCancelledRef.current = Boolean(cancelOnly);
      if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current);
        silenceTimerRef.current = null;
      }
      if (voiceState === 'listening' && recognitionRef.current) {
        try {
          if (cancelOnly) {
            recognitionRef.current.abort?.();
          } else {
            recognitionRef.current.stop?.();
          }
        } catch {
          setVoiceState('idle');
        }
        return;
      }

      if (voiceState === 'recording' && mediaRecorderRef.current) {
        if (mediaRecorderRef.current.state !== 'inactive') {
          try {
            mediaRecorderRef.current.stop();
          } catch {
            cleanupRecordingResources();
            setVoiceState('idle');
          }
        } else {
          cleanupRecordingResources();
          setVoiceState('idle');
        }
      }
    },
    [cleanupRecordingResources, voiceState]
  );

  // Chế độ ghi âm gửi server (Gemini Audio): thu từ MediaRecorder, vẽ thanh âm lượng bằng AudioContext,
  // chạy song song Web Speech nền (nếu có) để xem trước chữ, rồi chuyển sang WAV 16kHz mono trước khi upload
  const startGeminiVoiceRecording = useCallback(async () => {
    if (!isAuthenticated) {
      setVoiceError({
        message: 'Chế độ ghi âm gửi trực tiếp cho AI chỉ dành cho người dùng đã đăng nhập.',
        actionLabel: 'Đăng nhập ngay',
        actionType: 'login',
      });
      return;
    }
    if (!voiceCapabilities.hasMediaRecorder) {
      setVoiceError({
        message: 'Trình duyệt của bạn không hỗ trợ ghi âm Micro (MediaRecorder).',
      });
      return;
    }

    stopSpeaking();
    setVoiceError(null);
    voiceCancelledRef.current = false;
    preVoiceDraftRef.current = inputValue;
    bgTranscriptRef.current = '';

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const mimeOption = pickSupportedRecorderMimeType();
      const recorder = mimeOption.mimeType
        ? new MediaRecorder(stream, { mimeType: mimeOption.mimeType })
        : new MediaRecorder(stream);

      audioChunksRef.current = [];
      recordingDurationRef.current = 0;
      setRecordingSeconds(0);
      mediaRecorderRef.current = recorder;

      // Chạy song song nhận diện giọng nói nền (nếu trình duyệt có) để vừa hiện chữ xem trước vừa làm dự phòng
      const SpeechRecCtor = getSpeechRecognitionConstructor();
      if (SpeechRecCtor) {
        try {
          const bgRec = new SpeechRecCtor();
          bgRec.lang = voiceLang;
          bgRec.interimResults = true;
          bgRec.continuous = true;
          bgRec.maxAlternatives = 1;
          bgRec.onresult = (event) => {
            let textAcc = '';
            for (let i = 0; i < event.results.length; i += 1) {
              textAcc += `${event.results[i][0]?.transcript || ''} `;
            }
            const cleaned = textAcc.replace(/\s+/g, ' ').trim();
            if (cleaned) {
              bgTranscriptRef.current = cleaned;
              setInputValue(cleaned);
            }
          };
          bgRec.onerror = () => {
            // Bỏ qua lỗi nhận diện nền trong lúc MediaRecorder vẫn đang ghi âm bình thường
          };
          bgRec.start();
          bgRecognitionRef.current = bgRec;
        } catch {
          // Bỏ qua nếu trình duyệt không cho chạy đồng thời cả hai API micro
        }
      }

      // Đọc biên độ âm thanh theo thời gian thực qua Web Audio API để hiển thị thanh mức âm lượng
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          const audioCtx = new AudioCtx();
          const sourceNode = audioCtx.createMediaStreamSource(stream);
          const analyser = audioCtx.createAnalyser();
          analyser.fftSize = 256;
          sourceNode.connect(analyser);
          audioContextRef.current = audioCtx;
          const dataArr = new Uint8Array(analyser.frequencyBinCount);
          const updateMeter = () => {
            if (!audioContextRef.current) return;
            analyser.getByteFrequencyData(dataArr);
            let sum = 0;
            for (let i = 0; i < dataArr.length; i += 1) {
              sum += dataArr[i];
            }
            const avg = sum / dataArr.length;
            setAudioLevel(Math.min(100, Math.round((avg / 95) * 100)));
            levelRafRef.current = requestAnimationFrame(updateMeter);
          };
          levelRafRef.current = requestAnimationFrame(updateMeter);
        }
      } catch {
        // Vẫn cho phép ghi âm bình thường nếu AudioContext bị chặn
      }

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        const capturedDuration = Math.max(1, recordingDurationRef.current);
        const wasCancelled = voiceCancelledRef.current;
        const capturedBgTranscript = bgTranscriptRef.current;
        cleanupRecordingResources();
        setVoiceState('idle');
        setRecordingSeconds(0);
        recordingDurationRef.current = 0;

        if (wasCancelled) {
          setInputValue(preVoiceDraftRef.current || '');
          preVoiceDraftRef.current = '';
          return;
        }

        const blobType = recorder.mimeType || mimeOption.mimeType || 'audio/webm';
        const rawBlob = new Blob(audioChunksRef.current, { type: blobType });
        audioChunksRef.current = [];

        if (rawBlob.size < 256 && !capturedBgTranscript) {
          setVoiceError({
            message: 'Đoạn ghi âm quá ngắn. Hãy nói ít nhất 1 giây rồi bấm Dừng và Gửi.',
          });
          return;
        }

        // Chuẩn hóa audio sang WAV 16kHz mono PCM để backend kiểm tra magic-byte và gửi Gemini ổn định
        const { blob: finalAudioBlob, fileExt: finalExt } = await convertAudioBlobToWav(
          rawBlob,
          mimeOption.fileExt
        );

        if (finalAudioBlob.size > MAX_VOICE_AUDIO_BYTES) {
          setVoiceError({
            message: 'Đoạn ghi âm vượt quá giới hạn 4 MB. Vui lòng nói ngắn gọn hơn dưới 45 giây.',
          });
          return;
        }

        const fileName = `nuna-voice-${Date.now()}.${finalExt}`;
        sendVoiceAudioRef.current?.(
          finalAudioBlob,
          fileName,
          capturedDuration,
          capturedBgTranscript
        );
      };

      recorder.start(250);
      setVoiceState('recording');

      recordIntervalRef.current = setInterval(() => {
        recordingDurationRef.current += 1;
        setRecordingSeconds(recordingDurationRef.current);
        if (recordingDurationRef.current >= MAX_VOICE_RECORD_SECONDS) {
          voiceCancelledRef.current = false;
          if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
            try {
              mediaRecorderRef.current.stop();
            } catch {
              cleanupRecordingResources();
              setVoiceState('idle');
            }
          }
        }
      }, 1000);
    } catch (err) {
      cleanupRecordingResources();
      setVoiceState('idle');
      const errName = err?.name || '';
      if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
        setVoiceError({
          message: 'Trình duyệt chưa được cấp quyền Micro. Vui lòng cho phép Micro rồi thử lại.',
        });
      } else if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
        setVoiceError({
          message: 'Không tìm thấy thiết bị Micro trên máy của bạn.',
        });
      } else {
        setVoiceError({
          message: 'Không thể khởi động Micro ghi âm. Vui lòng kiểm tra thiết bị hoặc nhập chữ.',
        });
      }
    }
  }, [
    cleanupRecordingResources,
    inputValue,
    isAuthenticated,
    stopSpeaking,
    voiceCapabilities.hasMediaRecorder,
    voiceLang,
  ]);

  // Chế độ nhận diện ưu tiên bằng Web Speech API của trình duyệt;
  // nếu trình duyệt không hỗ trợ hoặc gặp lỗi mạng (khi đã đăng nhập), tự chuyển ngầm sang chế độ ghi âm WAV
  const startBrowserRecognition = useCallback(() => {
    const SpeechRecCtor = getSpeechRecognitionConstructor();
    if (!SpeechRecCtor) {
      if (voiceCapabilities.hasMediaRecorder) {
        if (isAuthenticated) {
          setVoiceMode('gemini');
          startGeminiVoiceRecording();
        } else {
          setVoiceError({
            message:
              'Trình duyệt này chưa hỗ trợ nhận diện giọng nói nhanh. Hãy đăng nhập để dùng Micro AI ghi âm song ngữ.',
            actionLabel: 'Đăng nhập ngay',
            actionType: 'login',
          });
        }
      } else {
        setVoiceError({
          message: 'Trình duyệt của bạn hiện chưa hỗ trợ nhập liệu bằng giọng nói.',
        });
      }
      return;
    }

    stopSpeaking();
    setVoiceError(null);
    voiceCancelledRef.current = false;
    browserDidFinalizeRef.current = false;
    preVoiceDraftRef.current = inputValue;
    finalTranscriptRef.current = '';
    combinedTranscriptRef.current = '';

    try {
      const recognition = new SpeechRecCtor();
      recognition.lang = voiceLang;
      recognition.interimResults = true;
      recognition.continuous = true;
      recognition.maxAlternatives = 1;
      recognitionRef.current = recognition;

      recognition.onresult = (event) => {
        let finalSeg = '';
        let interimSeg = '';
        for (let i = 0; i < event.results.length; i += 1) {
          const transcriptPiece = event.results[i][0]?.transcript || '';
          if (event.results[i].isFinal) {
            finalSeg += `${transcriptPiece} `;
          } else {
            interimSeg += transcriptPiece;
          }
        }
        finalTranscriptRef.current = finalSeg.trim();
        const combined = `${finalSeg}${interimSeg}`.replace(/\s+/g, ' ').trim();
        combinedTranscriptRef.current = combined;
        setInputValue(combined);

        // Mỗi lần người dùng nói thêm từ mới thì đặt lại đồng hồ im lặng 1.8 giây để tự gửi
        if (silenceTimerRef.current) {
          clearTimeout(silenceTimerRef.current);
        }
        if (combined.length > 0) {
          silenceTimerRef.current = setTimeout(() => {
            if (recognitionRef.current && !voiceCancelledRef.current) {
              try {
                recognitionRef.current.stop();
              } catch {
                // Bỏ qua lỗi dừng recognition
              }
            }
          }, 1800);
        }
      };

      recognition.onerror = (event) => {
        const code = event?.error || '';
        if (silenceTimerRef.current) {
          clearTimeout(silenceTimerRef.current);
          silenceTimerRef.current = null;
        }
        if (voiceCancelledRef.current || code === 'aborted') {
          return;
        }
        recognitionRef.current = null;
        setVoiceState('idle');

        if (code === 'not-allowed' || code === 'service-not-allowed') {
          setVoiceError({
            message: 'Trình duyệt chưa được cấp quyền Micro. Vui lòng cho phép quyền Micro trên thanh địa chỉ.',
          });
          return;
        }
        if (code === 'audio-capture') {
          setVoiceError({
            message: 'Không tìm thấy hoặc không thể truy cập thiết bị Micro.',
          });
          return;
        }
        if (code === 'no-speech') {
          setVoiceError({
            message: 'Nuna chưa nghe thấy tiếng nói. Hãy bấm Micro và thử nói lại rõ hơn nhé.',
          });
          return;
        }

        // Chuyển ngầm sang ghi âm WAV gửi backend khi Web Speech gặp lỗi mạng/dịch vụ (nếu đã đăng nhập)
        if (voiceCapabilities.hasMediaRecorder && isAuthenticated) {
          browserDidFinalizeRef.current = true;
          setVoiceMode('gemini');
          startGeminiVoiceRecording();
        } else if (voiceCapabilities.hasMediaRecorder && !isAuthenticated) {
          setVoiceError({
            message:
              'Nhận diện nhanh trình duyệt gặp lỗi mạng. Đăng nhập để dùng chế độ Ghi âm AI (Song ngữ).',
            actionLabel: 'Đăng nhập ngay',
            actionType: 'login',
          });
        } else {
          setVoiceError({
            message: 'Nhận diện giọng nói tạm thời gián đoạn. Vui lòng thử lại hoặc nhập chữ.',
          });
        }
      };

      recognition.onend = () => {
        if (silenceTimerRef.current) {
          clearTimeout(silenceTimerRef.current);
          silenceTimerRef.current = null;
        }
        if (browserDidFinalizeRef.current) return;
        browserDidFinalizeRef.current = true;
        recognitionRef.current = null;
        setVoiceState('idle');

        if (voiceCancelledRef.current) {
          setInputValue(preVoiceDraftRef.current);
          preVoiceDraftRef.current = '';
          return;
        }

        const spokenText = (combinedTranscriptRef.current || finalTranscriptRef.current || '').trim();
        if (spokenText) {
          sendMessageRef.current?.(spokenText, { viaVoice: true });
        } else if (preVoiceDraftRef.current) {
          setInputValue(preVoiceDraftRef.current);
          preVoiceDraftRef.current = '';
        }
      };

      recognition.start();
      setVoiceState('listening');
    } catch {
      recognitionRef.current = null;
      setVoiceState('idle');
      setVoiceError({
        message: 'Không thể khởi động nhận diện giọng nói. Vui lòng thử lại hoặc chuyển sang Ghi âm AI.',
      });
    }
  }, [
    inputValue,
    isAuthenticated,
    startGeminiVoiceRecording,
    stopSpeaking,
    voiceCapabilities.hasMediaRecorder,
    voiceLang,
  ]);

  // Khởi tạo sẵn phần tử Audio ngay trong thao tác click/submit để tránh bị trình duyệt chặn autoplay khi AI trả lời
  const primeTtsAudioElement = useCallback(() => {
    if (!ttsAudioRef.current && typeof Audio !== 'undefined') {
      ttsAudioRef.current = new Audio();
    }
  }, []);

  // Nút Micro duy nhất: đang thu/nghe thì dừng để gửi, đang rảnh thì chạy theo voiceMode hiện tại ('browser' hoặc 'gemini')
  const handleMicButtonClick = useCallback(() => {
    if (loading) return;
    primeTtsAudioElement();
    if (voiceState !== 'idle') {
      stopVoiceInput(false);
      return;
    }
    if (voiceMode === 'gemini') {
      startGeminiVoiceRecording();
    } else {
      startBrowserRecognition();
    }
  }, [
    loading,
    primeTtsAudioElement,
    startBrowserRecognition,
    startGeminiVoiceRecording,
    stopVoiceInput,
    voiceMode,
    voiceState,
  ]);

  const handleComposerSubmit = useCallback(
    (e) => {
      if (e) e.preventDefault();
      if (loading) return;
      primeTtsAudioElement();

      if (voiceState === 'recording') {
        stopVoiceInput(false);
        return;
      }

      if (voiceState === 'listening') {
        const textToSubmit = (
          inputValue ||
          combinedTranscriptRef.current ||
          finalTranscriptRef.current ||
          ''
        ).trim();
        if (silenceTimerRef.current) {
          clearTimeout(silenceTimerRef.current);
          silenceTimerRef.current = null;
        }
        voiceCancelledRef.current = true;
        browserDidFinalizeRef.current = true;
        if (recognitionRef.current) {
          try {
            recognitionRef.current.stop?.();
          } catch {
            // Ignore stop error
          }
          recognitionRef.current = null;
        }
        setVoiceState('idle');
        if (textToSubmit) {
          sendMessage(textToSubmit, { viaVoice: true });
        }
        return;
      }

      sendMessage(inputValue);
    },
    [inputValue, loading, primeTtsAudioElement, sendMessage, stopVoiceInput, voiceState]
  );

  const handleToggleAutoSpeak = useCallback(() => {
    setAutoSpeakOnVoice((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(AUTO_SPEAK_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage errors
      }
      if (!next) {
        stopSpeaking();
      }
      return next;
    });
  }, [stopSpeaking]);

  // Dừng micro và tắt giọng đọc ngay khi người dùng đóng khung chat hoặc bước vào trang làm bài thi (/take)
  useEffect(() => {
    if (!isOpen || isLiveExamRoute) {
      cancelVoiceCapture();
      stopSpeaking();
    }
  }, [cancelVoiceCapture, isLiveExamRoute, isOpen, stopSpeaking]);

  // Đảm bảo tắt luồng micro phần cứng và TTS khi component bị unmount
  useEffect(() => {
    return () => {
      cancelVoiceCapture();
      stopSpeaking();
    };
  }, [cancelVoiceCapture, stopSpeaking]);

  // Lắng nghe CustomEvent từ TestResultPage hoặc các trang khác để đồng bộ kết quả và mở widget kèm câu hỏi sẵn
  useEffect(() => {
    const handleSyncResult = (event) => {
      const incomingResult = event.detail?.result || null;
      setExamResult(incomingResult);
    };

    const handleOpenAssistant = (event) => {
      const detail = event.detail || {};
      const nextResult = detail.result !== undefined ? detail.result : examResult;
      const nextQuestion = detail.question !== undefined ? detail.question : focusedQuestion;

      if (detail.result !== undefined) {
        setExamResult(detail.result);
      }
      if (detail.question !== undefined) {
        setFocusedQuestion(detail.question);
      }

      setIsOpen(true);

      if (detail.autoPrompt) {
        setTimeout(() => {
          sendMessage(detail.autoPrompt, {
            result: nextResult,
            question: nextQuestion,
          });
        }, 80);
      } else {
        setTimeout(() => {
          inputRef.current?.focus();
        }, 120);
      }
    };

    window.addEventListener('toeic:sync-ai-exam-result', handleSyncResult);
    window.addEventListener('toeic:open-ai-assistant', handleOpenAssistant);
    return () => {
      window.removeEventListener('toeic:sync-ai-exam-result', handleSyncResult);
      window.removeEventListener('toeic:open-ai-assistant', handleOpenAssistant);
    };
  }, [examResult, focusedQuestion, sendMessage]);

  // Phím Escape: nếu đang thu âm/nghe thì hủy thu trước, nếu đang rảnh thì đóng cửa sổ chat
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (voiceState !== 'idle') {
          cancelVoiceCapture();
        } else {
          setIsOpen(false);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [cancelVoiceCapture, isOpen, voiceState]);

  const resultQuestions = useMemo(
    () => (Array.isArray(examResult?.questions) ? examResult.questions : []),
    [examResult]
  );

  if (isLiveExamRoute) {
    return null;
  }

  const handleCopyMessage = (msgId, text) => {
    if (!navigator?.clipboard) return;
    navigator.clipboard.writeText(String(text || '')).then(() => {
      setCopiedMsgId(msgId);
      setTimeout(() => {
        setCopiedMsgId((prev) => (prev === msgId ? null : prev));
      }, 1800);
    });
  };

  const handleResetConversation = () => {
    cancelVoiceCapture();
    stopSpeaking();
    setVoiceError(null);
    setMessages([
      {
        id: 'welcome',
        role: 'assistant',
        content: examResult
          ? `Mình đang kết nối với bài làm **${examResult.testTitle || 'Đề thi TOEIC'}** của bạn.\nBạn có thể nhập câu hỏi, bấm **Micro** hoặc chọn câu từ **#1 – #${resultQuestions.length}** để xem lời giải chi tiết.`
          : 'Đã làm mới cuộc trò chuyện. Bạn có thể nhập câu hỏi hoặc bấm **Micro** để trao đổi về TOEIC và cách sử dụng hệ thống.',
        suggestedFollowUps: examResult
          ? [
            'Phân tích điểm mạnh và yếu bài này',
            'Nên ôn Part nào để tăng điểm?',
            'Cách luyện lại các câu làm sai',
          ]
          : PLATFORM_QUICK_TOPICS,
      },
    ]);
  };

  const headerTobyMood = loading
    ? 'thinking'
    : focusedQuestion
      ? focusedQuestion.isCorrect
        ? 'trophy'
        : 'studying'
      : examResult
        ? 'studying'
        : 'laptop';

  return (
    <>
      {/* Nút tròn nổi mở Trợ lý Nuna ở góc phải dưới màn hình */}
      {!isOpen && (
        <div className="ai-assistant-launcher fixed right-5 bottom-5 z-40 flex flex-col items-end gap-2">
          <button
            type="button"
            onClick={() => {
              setIsOpen(true);
              setTimeout(() => inputRef.current?.focus(), 120);
            }}
            className="ai-launcher-btn group relative flex h-14 w-14 cursor-pointer items-center justify-center rounded-full border border-zinc-200 bg-white p-1 shadow-[0_10px_28px_-6px_rgba(15,23,42,0.22)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_32px_-6px_rgba(15,23,42,0.28)]"
            aria-label="Mở Trợ lý Nuna"
          >
            <span className="toby-launcher-avatar relative flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-[#FFFDF9]">
              <img
                src={examResult ? TOBY_IMAGES.studying : TOBY_IMAGES.cheering}
                alt="Trợ lý Nuna"
                className="h-full w-full object-contain transition-transform duration-200 group-hover:scale-110"
              />
            </span>
            <span className="absolute right-0.5 bottom-0.5 h-3 w-3 rounded-full border-2 border-white bg-emerald-500" />
          </button>
        </div>
      )}

      {/* Cửa sổ chat Trợ lý AI Nuna (hỗ trợ mở rộng / thu gọn) */}
      {isOpen && (
        <aside
          aria-label="Cửa sổ Trợ lý Nuna TOEIC Learning"
          style={{
            backgroundImage: `linear-gradient(180deg, rgba(255, 253, 249, 0.84) 0%, rgba(248, 250, 252, 0.88) 55%, rgba(255, 253, 249, 0.94) 100%), url(${nunaBgImage})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center center',
          }}
          className={`ai-assistant-panel fixed z-50 flex flex-col overflow-hidden transition-all duration-300 ${isExpanded
            ? 'inset-3 sm:inset-6 lg:left-auto lg:w-[680px]'
            : 'inset-x-0 bottom-0 h-[86vh] sm:right-5 sm:bottom-5 sm:left-auto sm:h-[670px] sm:max-h-[calc(100vh-36px)] sm:w-[454px]'
            }`}
        >
          {/* Phần đầu khung chat: avatar Nuna đổi theo ngữ cảnh và các nút làm mới / mở rộng / đóng */}
          <header className="ai-assistant-header flex items-center justify-between gap-3 px-4 py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <TobyAvatar
                mood={headerTobyMood}
                size="md"
                showOnlineDot
                className="ai-header-avatar bg-[#FFFDF9]"
              />
              <div className="min-w-0">
                <div className="ai-assistant-title truncate text-[16px] font-bold tracking-tight text-slate-900">
                  Trợ lý Nuna
                </div>
                <p className="mt-0.5 truncate text-xs text-slate-600">
                  {examResult
                    ? `Đang xem: ${examResult.testTitle || 'Bài thi TOEIC'}`
                    : 'Giải đáp TOEIC và hướng dẫn học tập'}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={handleResetConversation}
                title="Làm mới hội thoại"
                className="ai-header-icon-btn flex h-8 w-8 cursor-pointer items-center justify-center rounded-full transition-all"
              >
                <RotateCcw size={14} />
              </button>
              <button
                type="button"
                onClick={() => setIsExpanded((prev) => !prev)}
                title={isExpanded ? 'Thu gọn khung chat' : 'Mở rộng khung chat'}
                className="ai-header-icon-btn hidden h-8 w-8 cursor-pointer items-center justify-center rounded-full transition-all sm:inline-flex"
              >
                {isExpanded ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Đóng Trợ lý AI (Esc)"
                aria-label="Đóng Trợ lý AI"
                className="ai-header-icon-btn ai-header-close-btn flex h-8 w-8 cursor-pointer items-center justify-center rounded-full transition-all"
              >
                <X size={16} />
              </button>
            </div>
          </header>

          {/* Thanh ngữ cảnh xem lại bài thi (hiện khi mở từ /results/:resultId): chọn nhanh câu và các nút hỏi nhanh */}
          {examResult && (
            <div className="ai-assistant-context px-4 py-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-100/90 text-[#1D4ED8]">
                    <BookOpen size={13} />
                  </span>
                  {focusedQuestion ? (
                    <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-xs">
                      <span className="font-bold text-slate-900 tabular-nums">
                        Câu #{focusedQuestion.questionNumber} · Part {focusedQuestion.partNumber}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${focusedQuestion.isCorrect
                          ? 'bg-emerald-100/90 text-emerald-800'
                          : 'bg-rose-100/90 text-rose-800'
                          }`}
                      >
                        {focusedQuestion.isCorrect ? <CheckCircle2 size={11} /> : <CircleX size={11} />}
                        Chọn: {focusedQuestion.selectedAnswer || 'Trống'} · Đúng: {focusedQuestion.correctAnswer}
                      </span>
                    </div>
                  ) : (
                    <span className="truncate text-xs font-bold text-slate-800">
                      Ngữ cảnh: Toàn bộ đề thi ({resultQuestions.length} câu)
                    </span>
                  )}
                </div>

                <select
                  aria-label="Chọn câu hỏi cần hỏi Trợ lý AI"
                  value={focusedQuestion?.questionId || ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (!val) {
                      setFocusedQuestion(null);
                    } else {
                      const found = resultQuestions.find((q) => q.questionId === val);
                      setFocusedQuestion(found || null);
                    }
                  }}
                  className="max-w-[165px] shrink-0 cursor-pointer rounded-full px-3 py-1 text-xs font-bold text-[#1D4ED8] tabular-nums transition-colors focus:outline-none"
                >
                  <option value="">Cả đề ({resultQuestions.length} câu)</option>
                  {resultQuestions.map((q) => (
                    <option key={q.questionId} value={q.questionId}>
                      Câu #{q.questionNumber} · P{q.partNumber} ({q.isCorrect ? 'Đúng' : q.selectedAnswer ? 'Sai' : 'Trống'})
                    </option>
                  ))}
                </select>
              </div>

              {/* Quick Action Pill Chips */}
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                {focusedQuestion ? (
                  <>
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() =>
                        sendMessage(
                          `Giải thích chi tiết vì sao câu ${focusedQuestion.questionNumber} (Part ${focusedQuestion.partNumber}) chọn đáp án ${focusedQuestion.correctAnswer} và phân tích các phương án còn lại.`
                        )
                      }
                      className="ai-context-chip-primary inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold text-white transition-all disabled:opacity-50"
                    >
                      <Sparkles size={11} />
                      <span>Giải thích đáp án</span>
                    </button>
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() =>
                        sendMessage(
                          `Trích lọc các từ vựng, cụm từ (collocations) và cấu trúc ngữ pháp quan trọng trong câu ${focusedQuestion.questionNumber}.`
                        )
                      }
                      className="ai-context-chip inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold text-slate-700 transition-colors disabled:opacity-50"
                    >
                      <Languages size={11} className="text-[#1D4ED8]" />
                      <span>Từ vựng và Ngữ pháp</span>
                    </button>
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() =>
                        sendMessage(
                          `Chỉ ra bẫy thường gặp trong câu ${focusedQuestion.questionNumber} (Part ${focusedQuestion.partNumber}) và mẹo làm nhanh dạng bài này.`
                        )
                      }
                      className="ai-context-chip inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold text-slate-700 transition-colors disabled:opacity-50"
                    >
                      <Lightbulb size={11} className="text-amber-600" />
                      <span>Mẹo tránh bẫy</span>
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() =>
                        sendMessage(
                          'Hãy phân tích tổng quan kết quả bài thi này của tôi, chỉ ra Part nào tôi đang làm tốt, Part nào yếu nhất và gợi ý chiến lược cải thiện.'
                        )
                      }
                      className="ai-context-chip inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold text-[#1D4ED8] transition-colors disabled:opacity-50"
                    >
                      <Sparkles size={11} />
                      <span>Phân tích điểm mạnh và yếu</span>
                    </button>
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() =>
                        sendMessage('Tóm tắt các dạng câu hỏi tôi làm sai nhiều nhất trong bài thi này và cách khắc phục.')
                      }
                      className="ai-context-chip inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold text-slate-700 transition-colors disabled:opacity-50"
                    >
                      <Lightbulb size={11} className="text-amber-600" />
                      <span>Tổng hợp lỗi sai cần tránh</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Danh sách tin nhắn hội thoại (kèm nút Đọc TTS, Chép và các gợi ý hỏi tiếp) */}
          <div className="ai-assistant-body flex-1 space-y-3.5 overflow-y-auto px-4 py-4">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              const followUps = Array.isArray(msg.suggestedFollowUps) ? msg.suggestedFollowUps : [];
              return (
                <div key={msg.id} className={`group flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
                  {/* Optional compact context tag for User messages */}
                  {isUser && (msg.questionBadge || msg.viaVoiceAudio) && (
                    <div className="mb-1 flex items-center gap-1.5 px-1 text-[11px] text-slate-600">
                      {msg.questionBadge && (
                        <span className="font-semibold text-[#1D4ED8] tabular-nums">{msg.questionBadge}</span>
                      )}
                      {msg.questionBadge && msg.viaVoiceAudio && <span>·</span>}
                      {msg.viaVoiceAudio && (
                        <span className="inline-flex items-center gap-1 text-slate-600">
                          <Mic size={10} className="text-[#1D4ED8]" />
                          <span>Giọng nói</span>
                        </span>
                      )}
                    </div>
                  )}

                  {/* Message Bubble */}
                  <div
                    className={`max-w-[94%] ${isUser
                      ? 'ai-msg-bubble-user px-4 py-2.5 text-[14px] leading-relaxed text-white'
                      : msg.isError
                        ? 'ai-msg-bubble-error px-4 py-3 text-sm text-red-900'
                        : 'ai-msg-bubble-assistant px-4 py-3 text-slate-900'
                      }`}
                  >
                    {isUser ? (
                      <p className="whitespace-pre-wrap text-[14px] leading-relaxed text-white">{msg.content}</p>
                    ) : (
                      <>
                        <AiMarkdownMessage content={msg.content} />
                        {!msg.isError && (
                          <div className="ai-msg-footer mt-2.5 flex items-center justify-between gap-2 border-t border-slate-100 pt-2">
                            <span className="text-[11.5px] font-medium text-slate-500">
                              Nuna{msg.referencedQuestionNumber ? ` · Câu #${msg.referencedQuestionNumber}` : ''}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => speakMessage(msg.id, msg.content)}
                                title={speakingMsgId === msg.id ? 'Dừng đọc' : 'Nghe đọc câu trả lời'}
                                aria-label={
                                  speakingMsgId === msg.id
                                    ? 'Dừng đọc câu trả lời của Nuna'
                                    : 'Đọc thành tiếng câu trả lời của Nuna'
                                }
                                className={`ai-speak-btn inline-flex cursor-pointer items-center gap-1 px-2 py-0.5 text-[11px] font-medium transition-all ${speakingMsgId === msg.id ? 'is-speaking' : ''}`}
                              >
                                {speakingMsgId === msg.id ? (
                                  <>
                                    <VolumeX size={11} />
                                    <span>Dừng</span>
                                  </>
                                ) : (
                                  <>
                                    <Volume2 size={11} />
                                    <span>Đọc</span>
                                  </>
                                )}
                              </button>

                              {msg.id !== 'welcome' && (
                                <button
                                  type="button"
                                  onClick={() => handleCopyMessage(msg.id, msg.content)}
                                  title="Sao chép câu trả lời"
                                  className="ai-copy-btn inline-flex cursor-pointer items-center gap-1 px-2 py-0.5 text-[11px] font-medium text-slate-500 transition-all hover:text-slate-800"
                                >
                                  {copiedMsgId === msg.id ? (
                                    <>
                                      <Check size={11} className="text-emerald-600" />
                                      <span className="text-emerald-600">Đã chép</span>
                                    </>
                                  ) : (
                                    <>
                                      <Copy size={11} />
                                      <span>Chép</span>
                                    </>
                                  )}
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </div>

                  {/* Compact Inline Suggestion Pills */}
                  {!isUser && followUps.length > 0 && (
                    <div className="mt-2 flex max-w-[96%] flex-wrap gap-1.5">
                      {followUps.map((followUp, idx) => {
                        const label = typeof followUp === 'object' ? followUp.label : followUp;
                        const promptText = typeof followUp === 'object' ? followUp.prompt : followUp;
                        return (
                          <button
                            key={idx}
                            type="button"
                            disabled={loading}
                            onClick={() => sendMessage(promptText)}
                            className="ai-quick-chip inline-flex cursor-pointer items-center px-3 py-1.5 text-left text-[12px] font-medium text-slate-700 transition-all disabled:opacity-50"
                          >
                            <span>{label}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}

            {loading && (
              <div className="flex items-start gap-2.5">
                <img
                  src={TOBY_IMAGES.thinking}
                  alt="Nuna đang suy nghĩ"
                  className="ai-thinking-avatar h-10 w-10 shrink-0 object-contain p-1"
                />
                <div className="ai-msg-bubble-assistant flex items-center gap-2.5 px-4 py-2.5 text-xs font-medium text-slate-700">
                  <LoaderCircle size={15} className="animate-spin text-[#1D4ED8]" />
                  <span>Đang phân tích câu trả lời...</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Thanh nhập liệu dưới đáy: thẻ câu đang chọn, báo lỗi/trạng thái micro, 1 nút Micro + Gửi + cài đặt giọng */}
          <form
            onSubmit={handleComposerSubmit}
            className="ai-composer-footer px-4 pt-2 pb-2.5"
          >
            {focusedQuestion && (
              <div className="mb-1.5 flex items-center justify-between px-1">
                <span className="ai-focused-pill inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-[#1D4ED8] tabular-nums">
                  <span>Đang hỏi Câu #{focusedQuestion.questionNumber}</span>
                  <button
                    type="button"
                    onClick={() => setFocusedQuestion(null)}
                    title="Bỏ chọn câu này để hỏi chung cả đề"
                    className="ml-0.5 inline-flex h-4 w-4 cursor-pointer items-center justify-center rounded-full text-blue-600 hover:bg-blue-100"
                  >
                    <X size={10} />
                  </button>
                </span>
              </div>
            )}

            {voiceError && (
              <div
                role="alert"
                className="ai-voice-error-bar mb-2 flex items-start justify-between gap-2 px-3 py-2 text-xs"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="font-medium leading-snug">{voiceError.message}</p>
                  {voiceError.actionType === 'login' && (
                    <button
                      type="button"
                      onClick={() => {
                        setVoiceError(null);
                        setIsOpen(false);
                        navigate('/login');
                      }}
                      className="inline-flex cursor-pointer items-center rounded-full bg-[#1D4ED8] px-2.5 py-0.5 text-[11px] font-bold text-white hover:bg-blue-800"
                    >
                      {voiceError.actionLabel || 'Đăng nhập ngay'}
                    </button>
                  )}
                  {voiceError.actionType === 'switch-browser' && (
                    <button
                      type="button"
                      onClick={() => {
                        setVoiceMode('browser');
                        setVoiceError(null);
                      }}
                      className="inline-flex cursor-pointer items-center rounded-full border border-amber-400 bg-white px-2.5 py-0.5 text-[11px] font-bold text-amber-900 hover:bg-amber-50"
                    >
                      {voiceError.actionLabel || 'Chuyển sang nhận diện nhanh'}
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setVoiceError(null)}
                  aria-label="Đóng thông báo micro"
                  className="inline-flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-full text-amber-800 hover:bg-amber-200/60"
                >
                  <X size={12} />
                </button>
              </div>
            )}

            {voiceState !== 'idle' && (
              <div
                role="status"
                aria-live="polite"
                className={`ai-voice-recording-bar mb-2 flex items-center justify-between gap-2.5 px-3 py-2 text-xs ${voiceState === 'listening' ? 'is-browser' : ''}`}
              >
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  <span
                    className={`ai-voice-pulse inline-block h-2.5 w-2.5 shrink-0 rounded-full ${voiceState === 'recording' ? 'animate-pulse bg-[#DC2626]' : 'animate-pulse bg-[#1D4ED8]'}`}
                  />
                  {voiceState === 'recording' ? (
                    <div className="flex min-w-0 flex-1 items-center gap-2">
                      <span className="truncate font-semibold">
                        Đang ghi âm ({formatRecordingDuration(recordingSeconds)} / {formatRecordingDuration(MAX_VOICE_RECORD_SECONDS)})
                      </span>
                      <div className="h-1.5 w-14 shrink-0 overflow-hidden rounded-full bg-red-200/80">
                        <div
                          className="h-full rounded-full bg-[#DC2626] transition-all duration-100"
                          style={{ width: `${Math.max(10, audioLevel)}%` }}
                        />
                      </div>
                    </div>
                  ) : (
                    <span className="truncate font-semibold">
                      Đang nghe ({voiceLang === 'en-US' ? 'Tiếng Anh' : 'Tiếng Việt'}) — bấm Dừng để gửi
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => stopVoiceInput(true)}
                  className="shrink-0 cursor-pointer rounded-full border border-current/25 bg-white/85 px-2.5 py-0.5 text-[11px] font-bold hover:bg-white"
                >
                  Hủy
                </button>
              </div>
            )}

            <div className="ai-composer-box flex items-end gap-2 px-3.5 py-2 transition-all">
              <textarea
                ref={inputRef}
                rows={1}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    handleComposerSubmit(e);
                  }
                }}
                placeholder={
                  voiceState === 'recording'
                    ? 'Đang thu âm câu hỏi của bạn (bấm Dừng hoặc Gửi để hoàn tất)...'
                    : voiceState === 'listening'
                      ? 'Đang chuyển giọng nói thành chữ (tự gửi khi ngừng nói)...'
                      : focusedQuestion
                        ? `Hỏi về Câu #${focusedQuestion.questionNumber}...`
                        : examResult
                          ? 'Hỏi về câu bất kỳ trong bài thi...'
                          : 'Nhập câu hỏi hoặc bấm Micro để nói...'
                }
                disabled={loading || voiceState === 'recording'}
                className="max-h-28 min-h-[26px] flex-1 resize-none border-0 bg-transparent p-0 text-[14px] leading-relaxed text-slate-900 placeholder:text-slate-400 focus:outline-none disabled:opacity-60"
              />

              {(voiceCapabilities.hasWebSpeech || voiceCapabilities.hasMediaRecorder) && (
                <button
                  type="button"
                  onClick={handleMicButtonClick}
                  disabled={loading}
                  aria-label={
                    voiceState !== 'idle'
                      ? 'Dừng micro và gửi câu hỏi'
                      : 'Bật micro để hỏi bằng giọng nói'
                  }
                  title={
                    voiceState !== 'idle'
                      ? 'Dừng và Gửi câu hỏi giọng nói'
                      : 'Nhấn để nói câu hỏi với Nuna'
                  }
                  className={`ai-mic-btn inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center transition-all disabled:cursor-not-allowed ${voiceState !== 'idle' ? 'is-active' : ''}`}
                >
                  {voiceState !== 'idle' ? <Square size={14} /> : <Mic size={16} />}
                </button>
              )}

              <button
                type="submit"
                disabled={
                  loading ||
                  (voiceState !== 'recording' && !inputValue.trim())
                }
                aria-label="Gửi câu hỏi"
                className="ai-send-btn inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center text-white transition-all disabled:cursor-not-allowed"
              >
                <Send size={15} />
              </button>
            </div>

            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1.5 px-1 text-[11px] text-slate-500">
              <div className="flex flex-wrap items-center gap-1">
                {(voiceCapabilities.hasWebSpeech || voiceCapabilities.hasMediaRecorder) && (
                  <button
                    type="button"
                    disabled={voiceState !== 'idle'}
                    onClick={() => setVoiceLang((prev) => (prev === 'vi-VN' ? 'en-US' : 'vi-VN'))}
                    title="Chuyển ngôn ngữ khi nói (Tiếng Việt / Tiếng Anh)"
                    className="ai-voice-toolbar-btn cursor-pointer transition-colors disabled:opacity-50"
                  >
                    {voiceLang === 'en-US' ? 'Tiếng Anh' : 'Tiếng Việt'}
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={handleToggleAutoSpeak}
                title="Tự động đọc thành tiếng khi hỏi bằng micro"
                className={`ai-voice-toolbar-btn inline-flex cursor-pointer items-center gap-1 transition-colors ${autoSpeakOnVoice ? 'is-active' : ''}`}
              >
                {autoSpeakOnVoice ? <Volume2 size={11} /> : <VolumeX size={11} />}
                <span>{autoSpeakOnVoice ? 'Tự đọc' : 'Tắt đọc'}</span>
              </button>
            </div>
          </form>
        </aside>
      )}
    </>
  );
};

export default AiAssistantWidget;
