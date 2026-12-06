/**
 * Trang Quản lý đề thi TOEIC (/admin/tests và nhúng làm Studio soạn đề riêng trong ClassroomsPage khi truyền prop classroomScope).
 * Hỗ trợ lọc đề Đã xuất bản / Bản nháp, mở trình soạn thảo toàn màn hình cho 7 Part chuẩn ETS, auto-save localStorage và upload audio/ảnh lên Cloudinary.
 */
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  BookOpen,
  Search,
  Plus,
  Edit2,
  Trash2,
  ExternalLink,
  Clock,
  Layers,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  X,
  FileText,
  Volume2,
  Image as ImageIcon,
  Save,
  RefreshCw,
  PlusCircle,
  UploadCloud,
  RotateCcw,
  Info,
  ChevronDown,
  ChevronUp,
  ZoomIn,
  Link2,
  Check,
  Headphones,
  Languages,
  ArrowLeft,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { examService } from '../../services/examService';
import { uploadMediaFile } from '../../services/uploadService';
import Pagination from '../../components/common/Pagination';
import Modal from '../../components/common/Modal';
import AdminPageHeader from '../../components/common/AdminPageHeader';
import testStudioBanner from '../../assets/img/home/bangtrang.jpg';

import Toast from '../../components/common/Toast';
import {
  ETS_PART_DIRECTIONS,
} from '../../constants/etsDirections';

// CẤU TRÚC ĐỀ THI TOEIC LISTENING & READING CHUẨN ETS MỚI NHẤT
const ETS_STRUCTURE_SPECS = {
  1: {
    partNumber: 1,
    name: 'Part 1: Mô tả hình ảnh (Photographs)',
    skill: 'Listening',
    standardQuestions: 6,
    questionsPerContext: 1,
    totalContexts: 6,
    optionsCount: 4,
    hasImage: true,
    hasAudio: true,
    hasParagraph: false,
    hasTranscript: true,
    badgeColor: '#10b981',
    description:
      'Thí sinh xem 1 bức hình và nghe 4 câu mô tả A, B, C, D qua audio, chọn 1 câu đúng nhất mô tả đồ vật hoặc hành động người trong tranh.',
  },
  2: {
    partNumber: 2,
    name: 'Part 2: Hỏi và Đáp (Question - Response)',
    skill: 'Listening',
    standardQuestions: 25,
    questionsPerContext: 1,
    totalContexts: 25,
    optionsCount: 3, // ĐẶC BIỆT: CHỈ CÓ 3 LỰA CHỌN A, B, C THEO CHUẨN ETS!
    hasImage: false,
    hasAudio: true,
    hasParagraph: false,
    hasTranscript: true,
    badgeColor: '#0ea5e9',
    description:
      'Thí sinh nghe 1 câu hỏi/nhận định và 3 câu phản hồi A, B, C. LƯU Ý CHUẨN ETS: Chỉ có 3 lựa chọn A, B, C (KHÔNG có đáp án D).',
  },
  3: {
    partNumber: 3,
    name: 'Part 3: Đoạn hội thoại ngắn (Short Conversations)',
    skill: 'Listening',
    standardQuestions: 39,
    questionsPerContext: 3,
    totalContexts: 13, // 13 đoạn x 3 câu = 39 câu
    optionsCount: 4,
    hasImage: true, // Biểu đồ / hình ảnh đính kèm nếu có
    hasAudio: true,
    hasParagraph: false,
    hasTranscript: true,
    badgeColor: '#8b5cf6',
    description:
      '13 đoạn hội thoại (2-3 người đối thoại), mỗi đoạn kèm đúng 3 câu hỏi trắc nghiệm A, B, C, D.',
  },
  4: {
    partNumber: 4,
    name: 'Part 4: Bài nói ngắn / Độc thoại (Short Talks)',
    skill: 'Listening',
    standardQuestions: 30,
    questionsPerContext: 3,
    totalContexts: 10, // 10 bài độc thoại x 3 câu = 30 câu
    optionsCount: 4,
    hasImage: true,
    hasAudio: true,
    hasParagraph: false,
    hasTranscript: true,
    badgeColor: '#f59e0b',
    description:
      '10 bài nói chuyện ngắn / thông báo độc thoại, mỗi bài kèm đúng 3 câu hỏi trắc nghiệm A, B, C, D.',
  },
  5: {
    partNumber: 5,
    name: 'Part 5: Hoàn chỉnh câu (Incomplete Sentences)',
    skill: 'Reading',
    standardQuestions: 30,
    questionsPerContext: 1,
    totalContexts: 30,
    optionsCount: 4,
    hasImage: false,
    hasAudio: false,
    hasParagraph: false,
    hasTranscript: false,
    badgeColor: '#059669',
    description:
      '30 câu hỏi độc lập đánh giá ngữ pháp và từ vựng thực tế trong môi trường doanh nghiệp, 4 lựa chọn A, B, C, D.',
  },
  6: {
    partNumber: 6,
    name: 'Part 6: Hoàn chỉnh đoạn văn (Text Completion)',
    skill: 'Reading',
    standardQuestions: 16,
    questionsPerContext: 4,
    totalContexts: 4, // 4 đoạn văn x 4 câu = 16 câu
    optionsCount: 4,
    hasImage: false,
    hasAudio: false,
    hasParagraph: true,
    hasTranscript: false,
    badgeColor: '#0284c7',
    description:
      '4 đoạn văn (thư tín, thông báo, bản tin), mỗi đoạn gồm 4 chỗ trống cần điền từ/câu, tổng cộng 16 câu.',
  },
  7: {
    partNumber: 7,
    name: 'Part 7: Đọc hiểu văn bản (Reading Comprehension)',
    skill: 'Reading',
    standardQuestions: 54, // 29 câu đoạn đơn + 25 câu đoạn đa
    questionsPerContext: 4,
    totalContexts: 15, // 10 bài đơn + 5 bài kép/ba
    optionsCount: 4,
    hasImage: true,
    hasAudio: false,
    hasParagraph: true,
    hasTranscript: false,
    badgeColor: '#dc2626',
    description:
      '54 câu hỏi: Gồm 10 bài đọc đơn (29 câu) và 5 nhóm bài đọc đôi/ba (25 câu: 2 bài đoạn đôi và 3 bài đoạn ba).',
  },
};

// CẤU TRÚC CHI TIẾT 15 BÀI ĐỌC PART 7 CHUẨN ETS (54 CÂU: CÂU 147 -> 200)
// - 10 Bài đọc đơn (Single Passages: Câu 147 - 175 = 29 câu)
// - 2 Bài đọc kép (Double Passages: Câu 176 - 185 = 10 câu)
// - 3 Bài đọc ba (Triple Passages: Câu 186 - 200 = 15 câu)
const ETS_PART7_STRUCTURE = [
  // 10 BÀI ĐỌC ĐƠN (SINGLE PASSAGES: 29 CÂU)
  { index: 0, startQ: 147, endQ: 148, qCount: 2, passageCount: 1, label: '147-148', typeName: 'Đoạn đơn (Single)', theme: 'rose' },
  { index: 1, startQ: 149, endQ: 150, qCount: 2, passageCount: 1, label: '149-150', typeName: 'Đoạn đơn (Single)', theme: 'rose' },
  { index: 2, startQ: 151, endQ: 152, qCount: 2, passageCount: 1, label: '151-152', typeName: 'Đoạn đơn (Single)', theme: 'rose' },
  { index: 3, startQ: 153, endQ: 155, qCount: 3, passageCount: 1, label: '153-155', typeName: 'Đoạn đơn (Single)', theme: 'rose' },
  { index: 4, startQ: 156, endQ: 157, qCount: 2, passageCount: 1, label: '156-157', typeName: 'Đoạn đơn (Single)', theme: 'rose' },
  { index: 5, startQ: 158, endQ: 160, qCount: 3, passageCount: 1, label: '158-160', typeName: 'Đoạn đơn (Single)', theme: 'rose' },
  { index: 6, startQ: 161, endQ: 163, qCount: 3, passageCount: 1, label: '161-163', typeName: 'Đoạn đơn (Single)', theme: 'rose' },
  { index: 7, startQ: 164, endQ: 167, qCount: 4, passageCount: 1, label: '164-167', typeName: 'Đoạn đơn (Single)', theme: 'rose' },
  { index: 8, startQ: 168, endQ: 171, qCount: 4, passageCount: 1, label: '168-171', typeName: 'Đoạn đơn (Single)', theme: 'rose' },
  { index: 9, startQ: 172, endQ: 175, qCount: 4, passageCount: 1, label: '172-175', typeName: 'Đoạn đơn (Single)', theme: 'rose' },

  // 2 BÀI ĐỌC KÉP (DOUBLE PASSAGES: 10 CÂU)
  { index: 10, startQ: 176, endQ: 180, qCount: 5, passageCount: 2, label: '176-180', typeName: '2 bài đọc (Đoạn kép - Double)', theme: 'purple' },
  { index: 11, startQ: 181, endQ: 185, qCount: 5, passageCount: 2, label: '181-185', typeName: '2 bài đọc (Đoạn kép - Double)', theme: 'purple' },

  // 3 BÀI ĐỌC BA (TRIPLE PASSAGES: 15 CÂU)
  { index: 12, startQ: 186, endQ: 190, qCount: 5, passageCount: 3, label: '186-190', typeName: '3 bài đọc (Đoạn ba - Triple)', theme: 'amber' },
  { index: 13, startQ: 191, endQ: 195, qCount: 5, passageCount: 3, label: '191-195', typeName: '3 bài đọc (Đoạn ba - Triple)', theme: 'amber' },
  { index: 14, startQ: 196, endQ: 200, qCount: 5, passageCount: 3, label: '196-200', typeName: '3 bài đọc (Đoạn ba - Triple)', theme: 'amber' },
];

const PART_DEFINITIONS = Object.fromEntries(
  Object.entries(ETS_STRUCTURE_SPECS).map(([num, spec]) => [
    num,
    {
      name: spec.name,
      type: spec.skill.toLowerCase(),
      defaultQCount: spec.questionsPerContext,
    },
  ])
);

const createFreshQuestion = (qNum = 1, partNumber = 1) => {
  const isPart2 = partNumber === 2;

  let defaultContent = '';
  let defaultOptA = '';
  let defaultOptB = '';
  let defaultOptC = '';
  let defaultOptD = '';
  let defaultCorrectAnswer = 'A';
  let defaultExplanation = '';

  if (partNumber === 1) {
    // Theo chuẩn ETS: Đề thi không in câu hỏi chữ và 4 lựa chọn cho Part 1
    defaultContent = 'Select the statement that best describes what you see in the picture.';
    defaultOptA = '(A)';
    defaultOptB = '(B)';
    defaultOptC = '(C)';
    defaultOptD = '(D)';
    defaultCorrectAnswer = 'A';
    defaultExplanation = '';
  } else if (isPart2) {
    // Theo chuẩn ETS: Đề thi không in câu hỏi chữ cho Part 2, chỉ có 3 phương án A, B, C
    defaultContent = 'Mark your answer on your answer sheet.';
    defaultOptA = '(A)';
    defaultOptB = '(B)';
    defaultOptC = '(C)';
    defaultOptD = '';
    defaultCorrectAnswer = 'A';
    defaultExplanation = '';
  }

  return {
    questionContent: defaultContent,
    optionA: defaultOptA,
    optionB: defaultOptB,
    optionC: defaultOptC,
    optionD: isPart2 ? '' : defaultOptD,
    correctAnswer: defaultCorrectAnswer,
    explanation: defaultExplanation,
  };
};

const createFreshContextQuestion = (partNumber = 1) => {
  const spec = ETS_STRUCTURE_SPECS[partNumber] || ETS_STRUCTURE_SPECS[1];
  const qCount = spec.questionsPerContext || 1;

  const questions = Array.from({ length: qCount }, (_, i) =>
    createFreshQuestion(i + 1, partNumber)
  );

  return {
    audioUrl: '',
    imageUrl: '',
    paragraph: '',
    transcript: '',
    translation: '',
    questions,
  };
};

// Khởi tạo Part 1 có sẵn đúng 6 câu trống chuẩn ETS (6 Audio, 6 Ảnh, 4 đáp án cố định A, B, C, D)
const createFreshPart1Blank = () => ({
  partNumber: 1,
  contextQuestions: Array.from({ length: 6 }, () => ({
    audioUrl: '',
    imageUrl: '',
    paragraph: '',
    transcript: '',
    translation: '',
    questions: [
      {
        questionContent: 'Select the statement that best describes what you see in the picture.',
        optionA: '(A)',
        optionB: '(B)',
        optionC: '(C)',
        optionD: '(D)',
        correctAnswer: 'A',
        explanation: '',
      },
    ],
  })),
});

// Khởi tạo Part 2 có sẵn đúng 25 câu trống chuẩn ETS (Câu 7 -> 31, mỗi câu 1 Audio lẻ, KHÔNG ẢNH, 3 đáp án cố định A, B, C)
const createFreshPart2Blank = () => ({
  partNumber: 2,
  contextQuestions: Array.from({ length: 25 }, () => ({
    audioUrl: '',
    imageUrl: '',
    paragraph: '',
    transcript: '',
    translation: '',
    questions: [
      {
        questionContent: 'Mark your answer on your answer sheet.',
        optionA: '(A)',
        optionB: '(B)',
        optionC: '(C)',
        optionD: '',
        correctAnswer: 'A',
        explanation: '',
      },
    ],
  })),
});

// Khởi tạo Part 3 có sẵn đúng 13 bài nghe (Câu 32 -> 70, mỗi bài 1 Audio chung + 3 câu hỏi có nội dung A, B, C, D)
const createFreshPart3Blank = () => ({
  partNumber: 3,
  contextQuestions: Array.from({ length: 13 }, () => ({
    audioUrl: '',
    imageUrl: '', // Ảnh biểu đồ/lịch trình tùy chọn
    paragraph: '',
    transcript: '',
    translation: '',
    questions: Array.from({ length: 3 }, () => ({
      questionContent: '',
      optionA: '',
      optionB: '',
      optionC: '',
      optionD: '',
      correctAnswer: 'A',
      explanation: '',
    })),
  })),
});

// Khởi tạo Part 4 có sẵn đúng 10 bài nghe (Câu 71 -> 100, mỗi bài 1 Audio chung + 3 câu hỏi có nội dung A, B, C, D)
const createFreshPart4Blank = () => ({
  partNumber: 4,
  contextQuestions: Array.from({ length: 10 }, () => ({
    audioUrl: '',
    imageUrl: '', // Ảnh minh họa/bảng biểu tùy chọn
    paragraph: '',
    transcript: '',
    translation: '',
    questions: Array.from({ length: 3 }, () => ({
      questionContent: '',
      optionA: '',
      optionB: '',
      optionC: '',
      optionD: '',
      correctAnswer: 'A',
      explanation: '',
    })),
  })),
});

// Khởi tạo Part 5 có sẵn đúng 30 câu hỏi độc lập chuẩn ETS (Câu 101 -> 130)
const createFreshPart5Blank = () => ({
  partNumber: 5,
  contextQuestions: Array.from({ length: 30 }, () => ({
    audioUrl: '',
    imageUrl: '',
    paragraph: '',
    transcript: '',
    translation: '',
    questions: [
      {
        questionContent: '',
        optionA: '',
        optionB: '',
        optionC: '',
        optionD: '',
        correctAnswer: 'A',
        explanation: '',
      },
    ],
  })),
});

// Khởi tạo Part 6 có sẵn đúng 4 bài đọc điền khuyết chuẩn ETS (Câu 131 -> 146, 4 đoạn x 4 câu)
const createFreshPart6Blank = () => ({
  partNumber: 6,
  contextQuestions: Array.from({ length: 4 }, () => ({
    audioUrl: '',
    imageUrl: '',
    paragraph: '',
    transcript: '',
    translation: '',
    questions: Array.from({ length: 4 }, () => ({
      questionContent: '',
      optionA: '',
      optionB: '',
      optionC: '',
      optionD: '',
      correctAnswer: 'A',
      explanation: '',
    })),
  })),
});

// Khởi tạo Part 7 có sẵn đúng 15 bài đọc hiểu chuẩn ETS 2026 (Câu 147 -> 200: 10 bài đơn + 2 bài kép + 3 bài ba = 54 câu)
const createFreshPart7Blank = () => {
  return {
    partNumber: 7,
    contextQuestions: ETS_PART7_STRUCTURE.map((spec) => ({
      audioUrl: '',
      imageUrl: '',
      paragraph: '',
      transcript: '',
      translation: '',
      questions: Array.from({ length: spec.qCount }, () => ({
        questionContent: '',
        optionA: '',
        optionB: '',
        optionC: '',
        optionD: '',
        correctAnswer: 'A',
        explanation: '',
      })),
    })),
  };
};

// Khởi tạo trọn bộ 100 câu Listening (Part 1 -> Part 4) trống chuẩn ETS
const createFreshListening100Blank = () => [
  createFreshPart1Blank(),
  createFreshPart2Blank(),
  createFreshPart3Blank(),
  createFreshPart4Blank(),
];

// Khởi tạo trọn bộ 100 câu Reading (Part 5 -> Part 7) trống chuẩn ETS (Câu 101 -> 200)
const createFreshReading100Blank = () => [
  createFreshPart5Blank(),
  createFreshPart6Blank(),
  createFreshPart7Blank(),
];

// Khởi tạo trọn bộ Full Test 200 câu (Part 1 -> Part 7) trống chuẩn ETS
const createFreshFull200Blank = () => [
  createFreshPart1Blank(),
  createFreshPart2Blank(),
  createFreshPart3Blank(),
  createFreshPart4Blank(),
  createFreshPart5Blank(),
  createFreshPart6Blank(),
  createFreshPart7Blank(),
];

const createFreshPart = (partNumber = 1) => {
  if (partNumber === 1) return createFreshPart1Blank();
  if (partNumber === 2) return createFreshPart2Blank();
  if (partNumber === 3) return createFreshPart3Blank();
  if (partNumber === 4) return createFreshPart4Blank();
  if (partNumber === 5) return createFreshPart5Blank();
  if (partNumber === 6) return createFreshPart6Blank();
  if (partNumber === 7) return createFreshPart7Blank();
  return {
    partNumber,
    contextQuestions: [createFreshContextQuestion(partNumber)],
  };
};

// Hàm tạo trọn bộ 1 Part theo số lượng câu chuẩn ETS
const createFullETSPart = (partNumber = 1) => {
  if (partNumber === 1) return createFreshPart1Blank();
  if (partNumber === 2) return createFreshPart2Blank();
  if (partNumber === 3) return createFreshPart3Blank();
  if (partNumber === 4) return createFreshPart4Blank();
  if (partNumber === 5) return createFreshPart5Blank();
  if (partNumber === 6) return createFreshPart6Blank();
  if (partNumber === 7) return createFreshPart7Blank();
  return createFreshPart(partNumber);
};

// Hàm khởi tạo toàn bộ Full Test 200 câu chuẩn ETS mới nhất 100%
const createFull200QuestionETSTest = () => {
  return createFreshFull200Blank();
};

// Hàm khởi tạo Mini Test rút gọn 50 câu theo đúng tỷ lệ chuẩn ETS (hoàn toàn trống sẵn sàng nhập)
const createMiniETSTest50Questions = () => {
  return [
    {
      partNumber: 1,
      contextQuestions: Array.from({ length: 3 }, () => ({
        ...createFreshContextQuestion(1),
        transcript: '',
      })),
    },
    {
      partNumber: 2,
      contextQuestions: Array.from({ length: 7 }, () => ({
        ...createFreshContextQuestion(2),
        transcript: '',
      })),
    },
    {
      partNumber: 3,
      contextQuestions: Array.from({ length: 3 }, () => ({
        ...createFreshContextQuestion(3),
        transcript: '',
      })),
    },
    {
      partNumber: 4,
      contextQuestions: Array.from({ length: 2 }, () => ({
        ...createFreshContextQuestion(4),
        transcript: '',
      })),
    },
    {
      partNumber: 5,
      contextQuestions: Array.from({ length: 8 }, () => ({
        ...createFreshContextQuestion(5),
      })),
    },
    {
      partNumber: 6,
      contextQuestions: [createFreshContextQuestion(6)],
    },
    {
      partNumber: 7,
      contextQuestions: [
        {
          ...createFreshContextQuestion(7),
          paragraph: '',
          questions: [createFreshQuestion(1, 7), createFreshQuestion(2, 7), createFreshQuestion(3, 7)],
        },
        {
          ...createFreshContextQuestion(7),
          paragraph: '',
          questions: [createFreshQuestion(1, 7), createFreshQuestion(2, 7), createFreshQuestion(3, 7)],
        },
        {
          ...createFreshContextQuestion(7),
          paragraph: '',
          questions: [createFreshQuestion(1, 7), createFreshQuestion(2, 7)],
        },
        {
          ...createFreshContextQuestion(7),
          paragraph: '',
          questions: Array.from({ length: 5 }, (_, idx) => createFreshQuestion(idx + 1, 7)),
        },
      ],
    },
  ];
};

const TestManagementPage = ({ classroomScope = '', initialTest = null }) => {
  const { isAdmin } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [tests, setTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);

  // Status Tab Filter: 'PUBLISHED' | 'DRAFT'
  const [statusTab, setStatusTab] = useState('PUBLISHED');

  // Search & Filter
  const [searchInput, setSearchInput] = useState('');
  const [debouncedKeyword, setDebouncedKeyword] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [direction, setDirection] = useState('DESC');

  // Exam Builder Modal State
  const [builderOpen, setBuilderOpen] = useState(false);
  const [builderMode, setBuilderMode] = useState('create'); // 'create' | 'edit'
  const [selectedTest, setSelectedTest] = useState(null);
  const [formTitle, setFormTitle] = useState('');
  const [formCoverImageUrl, setFormCoverImageUrl] = useState('');
  const [coverImagePreviewUrl, setCoverImagePreviewUrl] = useState('');
  const [formClearCoverImage, setFormClearCoverImage] = useState(false);
  // Lưu snapshot JSON của formParts lúc vừa tải từ server để biết lúc bấm Lưu có thay đổi câu hỏi không (quyết định gọi PATCH metadata hay PUT toàn bộ đề)
  const editPartsBaselineRef = useRef({ testId: null, serialized: null });
  // Chặn bấm Lưu / Xóa đúp khi request trước chưa phản hồi xong
  const saveInFlightRef = useRef(false);
  const deleteInFlightRef = useRef(false);
  const [formStatus, setFormStatus] = useState('PUBLISHED'); // 'DRAFT' | 'PUBLISHED'
  const [formIsVip, setFormIsVip] = useState(false);
  const [formVipPriceVnd, setFormVipPriceVnd] = useState('');
  const [classroomId, setClassroomId] = useState(classroomScope);
  const [formParts, setFormParts] = useState([createFreshPart(1), createFreshPart(5)]);
  const [activePartIndex, setActivePartIndex] = useState(0);

  // ETS Guide Modal State
  const [etsGuideOpen, setEtsGuideOpen] = useState(false);
  const [showPartDirections, setShowPartDirections] = useState(true);

  // Delete Modal State
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);

  // File Uploading State
  const [uploadingKey, setUploadingKey] = useState(null);

  // Modal phóng to xem ảnh sắc nét
  const [previewImageModalUrl, setPreviewImageModalUrl] = useState(null);

  // Dọn dẹp Blob preview của ảnh bìa nếu component unmount hoặc đổi ảnh khác trước khi upload xong
  useEffect(() => () => {
    if (coverImagePreviewUrl.startsWith('blob:')) URL.revokeObjectURL(coverImagePreviewUrl);
  }, [coverImagePreviewUrl]);

  const [showUrlInputs, setShowUrlInputs] = useState({});
  const toggleShowUrl = (key) => {
    setShowUrlInputs((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Toggle chế độ nhập liệu phân tách từng bài đọc vs gộp chung 1 ô cho Part 7
  const [p7RawMode, setP7RawMode] = useState({});
  const toggleP7RawMode = (cqIdx) => {
    setP7RawMode((prev) => ({ ...prev, [cqIdx]: !prev[cqIdx] }));
  };

  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast] = useState(null);

  // Cơ chế lưu nháp tự động: tách key localStorage riêng cho tạo mới và sửa từng đề để không ghi đè lẫn nhau;
  // nội dung đang gõ được debounce 2.5s lưu vào localStorage, còn đồng bộ lên server thực hiện khi bấm Lưu hoặc Ctrl+S.
  const AUTOSAVE_STORAGE_KEY = classroomScope
    ? `toeic_exam_studio_autosave_class_${classroomScope}`
    : 'toeic_exam_studio_autosave';
  const getAutosaveStorageKey = useCallback(
    (mode, testId) => {
      if (mode === 'edit' && testId) {
        return `${AUTOSAVE_STORAGE_KEY}_edit_${testId}`;
      }
      return `${AUTOSAVE_STORAGE_KEY}_create`;
    },
    [AUTOSAVE_STORAGE_KEY]
  );
  const isDirtyRef = useRef(false);
  // Chống race condition khi admin đóng/mở sửa nhiều đề liên tiếp
  const editLoadRequestRef = useRef(0);
  const [isLoadingTestDetail, setIsLoadingTestDetail] = useState(false);
  const [closeConfirmOpen, setCloseConfirmOpen] = useState(false);
  const [incompletePublishInfo, setIncompletePublishInfo] = useState(null);
  const [autoSaveState, setAutoSaveState] = useState({
    status: 'idle', // 'idle' | 'unsaved' | 'saving' | 'saved' | 'synced_server'
    savedAt: null,
  });
  const [recoverableDraft, setRecoverableDraft] = useState(null);
  const markDirty = () => {
    isDirtyRef.current = true;
    setAutoSaveState((previous) => (
      previous.status === 'unsaved' ? previous : { ...previous, status: 'unsaved' }
    ));
  };

  const handleRestoreDraft = () => {
    if (!recoverableDraft) return;
    if (recoverableDraft.formTitle) setFormTitle(recoverableDraft.formTitle);
    if (recoverableDraft.formCoverImageUrl !== undefined) setFormCoverImageUrl(recoverableDraft.formCoverImageUrl || '');
    if (recoverableDraft.formClearCoverImage !== undefined) setFormClearCoverImage(Boolean(recoverableDraft.formClearCoverImage));
    if (recoverableDraft.formStatus) setFormStatus(recoverableDraft.formStatus);
    if (recoverableDraft.formIsVip !== undefined) setFormIsVip(Boolean(recoverableDraft.formIsVip));
    if (recoverableDraft.formVipPriceVnd !== undefined) setFormVipPriceVnd(recoverableDraft.formVipPriceVnd);
    if (recoverableDraft.formParts && Array.isArray(recoverableDraft.formParts)) {
      setFormParts(recoverableDraft.formParts);
    }
    isDirtyRef.current = true;
    setAutoSaveState({
      status: 'saved',
      savedAt: recoverableDraft.savedAt ? new Date(recoverableDraft.savedAt) : new Date(),
    });
    setToast({
      type: 'success',
      message: 'Đã khôi phục toàn bộ nội dung bản nháp từ bộ nhớ trình duyệt!',
    });
    setRecoverableDraft(null);
  };

  const handleDismissDraft = () => {
    try {
      localStorage.removeItem(getAutosaveStorageKey(builderMode, selectedTest?.id));
      localStorage.removeItem(AUTOSAVE_STORAGE_KEY);
    } catch {
      // Storage may be unavailable; the in-memory draft remains usable.
    }
    setRecoverableDraft(null);
  };

  const clearAutosaveDraft = useCallback(() => {
    try {
      localStorage.removeItem(getAutosaveStorageKey(builderMode, selectedTest?.id));
      localStorage.removeItem(AUTOSAVE_STORAGE_KEY);
    } catch {
      // Storage may be unavailable; the in-memory draft remains usable.
    }
    setRecoverableDraft(null);
    setAutoSaveState({ status: 'saved', savedAt: new Date() });
  }, [AUTOSAVE_STORAGE_KEY, builderMode, getAutosaveStorageKey, selectedTest]);

  // Tính toán số lượng câu hỏi và đối chiếu chuẩn ETS trực tiếp
  const etsMetrics = useMemo(() => {
    let listeningCount = 0;
    let readingCount = 0;
    const partCounts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0 };

    formParts.forEach((p) => {
      const pNum = p.partNumber;
      let countInPart = 0;
      (p.contextQuestions || []).forEach((cq) => {
        countInPart += cq.questions?.length || 0;
      });
      partCounts[pNum] = (partCounts[pNum] || 0) + countInPart;
      if (pNum <= 4) {
        listeningCount += countInPart;
      } else {
        readingCount += countInPart;
      }
    });

    const totalCount = listeningCount + readingCount;

    return {
      totalCount,
      listeningCount,
      readingCount,
      partCounts,
      isFullETS:
        totalCount === 200 &&
        listeningCount === 100 &&
        readingCount === 100 &&
        partCounts[1] === 6 &&
        partCounts[2] === 25 &&
        partCounts[3] === 39 &&
        partCounts[4] === 30 &&
        partCounts[5] === 30 &&
        partCounts[6] === 16 &&
        partCounts[7] === 54,
    };
  }, [formParts]);

  // Áp dụng khung đề Full Test 200 câu chuẩn ETS
  const handleApplyFullETSTest = () => {
    markDirty();
    const fullParts = createFull200QuestionETSTest();
    setFormParts(fullParts);
    setActivePartIndex(0);
    setToast({
      type: 'success',
      message: 'Đã khởi tạo khung đề thi FULL TEST 200 câu chuẩn ETS mới nhất (100 câu Listening + 100 câu Reading)!',
    });
  };

  // Áp dụng khung đề Mini Test 50 câu
  const handleApplyMiniETSTest = () => {
    markDirty();
    const miniParts = createMiniETSTest50Questions();
    setFormParts(miniParts);
    setActivePartIndex(0);
    setToast({
      type: 'info',
      message: 'Đã khởi tạo khung Mini Test 50 câu rút gọn theo tỷ lệ chuẩn ETS!',
    });
  };

  // Thêm trọn bộ 1 Part theo chuẩn số câu ETS (hoặc chuyển sang Part đó nếu đã tồn tại để bảo toàn dữ liệu)
  const handleAddFullETSPart = (partNum) => {
    const existingIdx = formParts.findIndex((p) => p.partNumber === partNum);
    if (existingIdx !== -1) {
      setActivePartIndex(existingIdx);
      return;
    }
    markDirty();
    const fullPart = createFullETSPart(partNum);
    const nextParts = [...formParts, fullPart].sort((a, b) => a.partNumber - b.partNumber);
    const targetIdx = nextParts.findIndex((p) => p.partNumber === partNum);
    setFormParts(nextParts);
    setActivePartIndex(targetIdx !== -1 ? targetIdx : 0);
    setToast({
      type: 'success',
      message: `Đã thêm Part ${partNum} theo chuẩn số câu ETS (${ETS_STRUCTURE_SPECS[partNum].standardQuestions} câu).`,
    });
  };

  // Khởi tạo lại 6 câu trống chuẩn Part 1
  const handleResetPart1To6 = () => {
    markDirty();
    setFormParts((prev) =>
      prev.map((p, pIdx) => {
        if (pIdx !== activePartIndex) return p;
        return createFreshPart1Blank();
      })
    );
    setToast({
      type: 'info',
      message: 'Đã thiết lập Part 1 sẵn sàng với đúng 6 câu hỏi tranh (6 Audio, 6 Ảnh, A-B-C-D trống)!',
    });
  };

  // Khởi tạo lại 25 câu trống chuẩn Part 2 (bảo toàn các câu đã có)
  const handleResetPart2To25 = () => {
    markDirty();
    setFormParts((prev) =>
      prev.map((p, pIdx) => {
        if (pIdx !== activePartIndex) return p;
        const existing = p.contextQuestions || [];
        if (existing.length >= 25) return p;
        const remainingCount = 25 - existing.length;
        const newContexts = Array.from({ length: remainingCount }, () => createFreshContextQuestion(2));
        return {
          ...p,
          contextQuestions: [...existing, ...newContexts],
        };
      })
    );
    setToast({
      type: 'info',
      message: 'Đã bổ sung đủ 25 câu phản hồi chuẩn Part 2 (bảo toàn nguyên vẹn các câu đã có)!',
    });
  };

  // Khởi tạo lại 13 đoạn hội thoại chuẩn Part 3 (39 câu) (bảo toàn các câu đã có)
  const handleResetPart3To13 = () => {
    markDirty();
    setFormParts((prev) =>
      prev.map((p, pIdx) => {
        if (pIdx !== activePartIndex) return p;
        const existing = p.contextQuestions || [];
        if (existing.length >= 13) return p;
        const remainingCount = 13 - existing.length;
        const newContexts = Array.from({ length: remainingCount }, () => createFreshContextQuestion(3));
        return {
          ...p,
          contextQuestions: [...existing, ...newContexts],
        };
      })
    );
    setToast({
      type: 'info',
      message: 'Đã bổ sung đủ 13 đoạn hội thoại chuẩn Part 3 (bảo toàn nguyên vẹn các câu đã có)!',
    });
  };

  // Khởi tạo lại 10 bài nói ngắn chuẩn Part 4 (30 câu) (bảo toàn các câu đã có)
  const handleResetPart4To10 = () => {
    markDirty();
    setFormParts((prev) =>
      prev.map((p, pIdx) => {
        if (pIdx !== activePartIndex) return p;
        const existing = p.contextQuestions || [];
        if (existing.length >= 10) return p;
        const remainingCount = 10 - existing.length;
        const newContexts = Array.from({ length: remainingCount }, () => createFreshContextQuestion(4));
        return {
          ...p,
          contextQuestions: [...existing, ...newContexts],
        };
      })
    );
    setToast({
      type: 'info',
      message: 'Đã bổ sung đủ 10 bài nói ngắn chuẩn Part 4 (bảo toàn nguyên vẹn các câu đã có)!',
    });
  };

  // Khởi tạo lại 30 câu hỏi độc lập chuẩn Part 5 (Câu 101 -> 130) (bảo toàn các câu đã có)
  const handleResetPart5To30 = () => {
    markDirty();
    setFormParts((prev) =>
      prev.map((p, pIdx) => {
        if (pIdx !== activePartIndex) return p;
        const existing = p.contextQuestions || [];
        if (existing.length >= 30) return p;
        const remainingCount = 30 - existing.length;
        const newContexts = Array.from({ length: remainingCount }, () => createFreshContextQuestion(5));
        return {
          ...p,
          contextQuestions: [...existing, ...newContexts],
        };
      })
    );
    setToast({
      type: 'info',
      message: 'Đã bổ sung đủ 30 câu hỏi điền từ chuẩn Part 5 (Câu 101 - 130)!',
    });
  };

  // Khởi tạo lại 4 bài đọc điền khuyết chuẩn Part 6 (Câu 131 -> 146) (bảo toàn các bài đã có)
  const handleResetPart6To4 = () => {
    markDirty();
    setFormParts((prev) =>
      prev.map((p, pIdx) => {
        if (pIdx !== activePartIndex) return p;
        const existing = p.contextQuestions || [];
        if (existing.length >= 4) return p;
        const remainingCount = 4 - existing.length;
        const newContexts = Array.from({ length: remainingCount }, () => createFreshContextQuestion(6));
        return {
          ...p,
          contextQuestions: [...existing, ...newContexts],
        };
      })
    );
    setToast({
      type: 'info',
      message: 'Đã bổ sung đủ 4 bài đọc điền khuyết chuẩn Part 6 (Câu 131 - 146, 16 câu)!',
    });
  };

  // Khởi tạo lại 15 bài đọc hiểu chuẩn Part 7 (Câu 147 -> 200, 54 câu) (bảo toàn các bài và câu đã có)
  const handleResetPart7To54 = () => {
    markDirty();
    setFormParts((prev) =>
      prev.map((p, pIdx) => {
        if (pIdx !== activePartIndex) return p;
        const freshPart7 = createFreshPart7Blank();
        const existing = p.contextQuestions || [];

        // Hợp nhất dữ liệu: Đảm bảo đủ 15 bài và mỗi bài có đúng số lượng câu hỏi chuẩn ETS
        const mergedContexts = freshPart7.contextQuestions.map((freshCq, idx) => {
          const currentCq = existing[idx];
          if (!currentCq) return freshCq;
          const targetQCount = ETS_PART7_STRUCTURE[idx]?.qCount || freshCq.questions.length;
          let questions = [...(currentCq.questions || [])];
          if (questions.length < targetQCount) {
            const needed = targetQCount - questions.length;
            const extra = Array.from({ length: needed }, () => ({
              questionContent: '',
              optionA: '',
              optionB: '',
              optionC: '',
              optionD: '',
              correctAnswer: 'A',
              explanation: '',
            }));
            questions = [...questions, ...extra];
          }
          return {
            ...currentCq,
            questions,
          };
        });

        // Nếu người dùng đã tự thêm bài thứ 16 trở đi thì vẫn bảo toàn
        if (existing.length > freshPart7.contextQuestions.length) {
          mergedContexts.push(...existing.slice(freshPart7.contextQuestions.length));
        }

        return {
          ...p,
          contextQuestions: mergedContexts,
        };
      })
    );
    setToast({
      type: 'info',
      message: 'Đã chuẩn hóa đủ 15 bài đọc hiểu Part 7 (Câu 147 - 200, 54 câu chuẩn ETS 2026)!',
    });
  };

  // Chuẩn hóa Part đang chọn về đúng cấu trúc chuẩn ETS
  const handleResetActivePartToBlank = () => {
    const activeP = formParts[activePartIndex];
    if (!activeP) return;
    const pNum = activeP.partNumber;
    if (pNum === 1) handleResetPart1To6();
    else if (pNum === 2) handleResetPart2To25();
    else if (pNum === 3) handleResetPart3To13();
    else if (pNum === 4) handleResetPart4To10();
    else if (pNum === 5) handleResetPart5To30();
    else if (pNum === 6) handleResetPart6To4();
    else if (pNum === 7) handleResetPart7To54();
    else handleAddFullETSPart(pNum);
  };

  // Khởi tạo trọn bộ 100 câu Listening (Part 1 -> Part 4) trống
  const handleResetToListening100Blank = () => {
    markDirty();
    setFormParts(createFreshListening100Blank());
    setActivePartIndex(0);
    setToast({
      type: 'success',
      message: 'Đã khởi tạo trọn bộ 100 câu Listening TOEIC (Part 1, 2, 3, 4) sẵn sàng tải Audio, Ảnh và nhập đáp án!',
    });
  };

  // Khởi tạo trọn bộ 100 câu Reading (Part 5 -> Part 7) trống
  const handleResetToReading100Blank = () => {
    markDirty();
    setFormParts(createFreshReading100Blank());
    setActivePartIndex(0);
    setToast({
      type: 'success',
      message: 'Đã khởi tạo trọn bộ 100 câu Reading TOEIC (Part 5: 30 câu, Part 6: 4 bài, Part 7: 15 bài) sẵn sàng nhập nội dung!',
    });
  };

  // Auto-dismiss toast
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  // Debounce search
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedKeyword(searchInput);
      setCurrentPage(1);
    }, 350);
    return () => clearTimeout(handler);
  }, [searchInput]);

  // Fetch tests with status filter
  const fetchTests = useCallback(
    async (showLoading = true) => {
      try {
        if (showLoading) setLoading(true);
        const res = classroomId
          ? await examService.getClassroomTests(classroomId, currentPage, pageSize)
          : await examService.getAdminTests(
            currentPage,
            pageSize,
            debouncedKeyword,
            sortBy,
            direction,
            statusTab
          );
        if (res.code === 1000 && res.data) {
          setTests(res.data.content || []);
          setTotalPages(res.data.totalPages || 1);
          setTotalElements(res.data.totalElements || 0);
        }
      } catch (err) {
        setToast({
          type: 'error',
          message: err.response?.data?.message || 'Không thể tải danh sách đề thi.',
        });
      } finally {
        if (showLoading) setLoading(false);
      }
    },
    [classroomId, currentPage, pageSize, debouncedKeyword, sortBy, direction, statusTab]
  );


  useEffect(() => {
    fetchTests(true);
  }, [fetchTests]);

  // Open Create Builder
  const handleOpenCreateModal = useCallback(() => {
    editLoadRequestRef.current += 1;
    setActionLoading(false);
    setIsLoadingTestDetail(false);
    setCloseConfirmOpen(false);
    setIncompletePublishInfo(null);
    isDirtyRef.current = false;
    setAutoSaveState({ status: 'idle', savedAt: null });
    setBuilderMode('create');
    setSelectedTest(null);
    editPartsBaselineRef.current = { testId: null, serialized: null };
    setFormTitle('');
    setFormCoverImageUrl('');
    setCoverImagePreviewUrl('');
    setFormClearCoverImage(false);
    setFormStatus('PUBLISHED');
    setFormIsVip(false);
    setFormVipPriceVnd('');
    setClassroomId(classroomScope);
    setFormParts([createFreshPart(1), createFreshPart(5)]);
    setActivePartIndex(0);
    setBuilderOpen(true);

    try {
      const storageKey = getAutosaveStorageKey('create', null);
      const saved = localStorage.getItem(storageKey) || localStorage.getItem(AUTOSAVE_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && (!parsed.testId || parsed.testId === null) && parsed.savedAt && parsed.formParts?.length > 0) {
          setRecoverableDraft(parsed);
          setFormParts(parsed.formParts);
          if (parsed.formTitle) setFormTitle(parsed.formTitle);
          if (parsed.formCoverImageUrl !== undefined) setFormCoverImageUrl(parsed.formCoverImageUrl || '');
          if (parsed.formClearCoverImage !== undefined) setFormClearCoverImage(Boolean(parsed.formClearCoverImage));
          if (parsed.formStatus) setFormStatus(parsed.formStatus);
          if (parsed.formIsVip !== undefined) setFormIsVip(Boolean(parsed.formIsVip));
          if (parsed.formVipPriceVnd !== undefined) setFormVipPriceVnd(parsed.formVipPriceVnd);
          setAutoSaveState({
            status: 'saved',
            savedAt: new Date(parsed.savedAt),
          });
          setToast({
            type: 'info',
            message: `Đã khôi phục bản nháp lưu lúc ${new Date(parsed.savedAt).toLocaleTimeString('vi-VN')}.`,
          });
        } else {
          setRecoverableDraft(null);
        }
      } else {
        setRecoverableDraft(null);
      }
    } catch {
      setRecoverableDraft(null);
    }
  }, [AUTOSAVE_STORAGE_KEY, classroomScope, getAutosaveStorageKey]);

  // Mở editor ở chế độ Sửa: gọi API lấy chi tiết câu hỏi từ server (Single Source of Truth),
  // gom contextQuestions theo partNumber (1..7), lưu baseline để phân biệt PATCH/PUT và kiểm tra xem có nháp localStorage khác bản server không.
  const handleOpenEditModal = useCallback(async (test, targetClassroomId = classroomScope) => {
    const requestId = ++editLoadRequestRef.current;
    setBuilderMode('edit');
    setCloseConfirmOpen(false);
    setIncompletePublishInfo(null);
    isDirtyRef.current = false;
    setIsLoadingTestDetail(true);
    setAutoSaveState({ status: 'idle', savedAt: null });
    setSelectedTest(test);
    editPartsBaselineRef.current = { testId: test.id, serialized: null };
    setFormTitle(test.titleTest || '');
    setFormCoverImageUrl(test.coverImageUrl || '');
    setCoverImagePreviewUrl('');
    setFormClearCoverImage(false);
    setFormStatus(test.status || 'PUBLISHED');
    setFormIsVip(Boolean(test.isVip));
    setFormVipPriceVnd(test.vipPriceVnd == null ? '' : String(test.vipPriceVnd));
    setClassroomId(targetClassroomId);
    setActivePartIndex(0);
    setBuilderOpen(true);

    let localDraft = null;
    try {
      const storageKey = getAutosaveStorageKey('edit', test.id);
      const saved = localStorage.getItem(storageKey) || localStorage.getItem(AUTOSAVE_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.testId === test.id && parsed.savedAt && parsed.formParts) {
          localDraft = parsed;
        }
      }
    } catch {
      localDraft = null;
    }
    setRecoverableDraft(null);

    try {
      setActionLoading(true);
      const res = targetClassroomId
        ? await examService.getClassroomTestDetail(targetClassroomId, test.id)
        : await examService.getAdminTestDetail(test.id);
      if (requestId !== editLoadRequestRef.current) return false;
      if (res.code === 1000 && res.data) {
        const fullTest = res.data;
        setSelectedTest(fullTest);
        setFormTitle(fullTest.titleTest || test.titleTest || '');
        setFormCoverImageUrl(fullTest.coverImageUrl || test.coverImageUrl || '');
        setCoverImagePreviewUrl('');
        setFormClearCoverImage(false);
        if (fullTest.status) {
          setFormStatus(fullTest.status);
        }
        setFormIsVip(Boolean(fullTest.isVip));
        setFormVipPriceVnd(fullTest.vipPriceVnd == null ? '' : String(fullTest.vipPriceVnd));

        // Group contextQuestions by partNumber
        const partMap = {};
        (fullTest.contextQuestions || []).forEach((cq, rawIdx) => {
          // Trích xuất Part Number và Thứ tự câu hỏi (Sequence Index / orderIndex)
          let seqIndex = null;
          let parsedPartNumber = null;

          // Ưu tiên 1: Trực tiếp lấy orderIndex đã lưu trong database
          if (cq.orderIndex !== undefined && cq.orderIndex !== null && cq.orderIndex > 0) {
            seqIndex = cq.orderIndex;
          }

          const tagMatch = cq.paragraph?.match(/<!--CQ_SEQ:(?:P(\d+):I)?(\d+)-->/);
          if (tagMatch) {
            if (tagMatch[1]) parsedPartNumber = parseInt(tagMatch[1], 10);
            if (seqIndex === null) seqIndex = parseInt(tagMatch[2], 10);
          }

          let pNum = parsedPartNumber || cq.partNumber || null;
          if (!pNum && cq.part?.namePart) {
            pNum = parseInt(cq.part.namePart.replace(/\D/g, '')) || null;
          }

          // Ưu tiên 2: Xác định Part chuẩn xác 100% qua orderIndex hoặc questionNumber (chuẩn ETS 2026)
          if (!pNum) {
            const firstQNum = cq.questions?.[0]?.questionNumber;
            const refNum = (seqIndex && seqIndex > 0) ? seqIndex : (firstQNum && firstQNum > 0 ? firstQNum : null);
            if (refNum && refNum > 0) {
              if (refNum >= 1 && refNum <= 6) pNum = 1;
              else if (refNum >= 7 && refNum <= 31) pNum = 2;
              else if (refNum >= 32 && refNum <= 70) pNum = 3;
              else if (refNum >= 71 && refNum <= 100) pNum = 4;
              else if (refNum >= 101 && refNum <= 130) pNum = 5;
              else if (refNum >= 131 && refNum <= 146) pNum = 6;
              else if (refNum >= 147) pNum = 7;
            }
          }

          if (!pNum) {
            // Heuristic dự phòng cho dữ liệu cũ không có thứ tự
            const q0 = cq.questions?.[0];
            const qCount = cq.questions?.length || 0;
            if (cq.imageUrl && (!cq.paragraph || cq.paragraph.trim() === '') && qCount === 1) {
              pNum = 1;
            } else if (qCount === 1 && (!q0?.optionD || q0?.optionD.trim() === '')) {
              pNum = 2;
            } else if (qCount === 3) {
              pNum = cq.transcript?.toLowerCase().includes('talk') || cq.transcript?.toLowerCase().includes('announcement') ? 4 : 3;
            } else if (qCount === 4 && cq.paragraph) {
              pNum = 6;
            } else if (cq.paragraph && !cq.audioUrl) {
              pNum = 7;
            } else {
              pNum = 5;
            }
          }

          if (!partMap[pNum]) {
            partMap[pNum] = {
              partNumber: pNum,
              contextQuestions: [],
            };
          }

          if (seqIndex === null) {
            // Phục hồi thứ tự thông minh cho các câu hỏi đã lưu trước đây:
            if (pNum === 1) {
              if (cq.imageUrl?.includes('jr8avpv1t07h5onbd1lg') || cq.transcript?.includes('tray of food') || cq.transcript?.includes('wearing a jacket')) {
                seqIndex = 0;
              } else if (cq.imageUrl?.includes('ni7cfw4nrybfiyw7jbno') || cq.transcript?.includes('filing cabinet') || cq.transcript?.includes('looking at a book')) {
                seqIndex = 1;
              } else if (cq.imageUrl?.includes('punzfz0kyesbdmqcmeyp') || cq.transcript?.includes('phone up to her ear') || cq.transcript?.includes('pouring a beverage')) {
                seqIndex = 2;
              } else if (cq.imageUrl?.includes('dzrumhmqeboueoetml2a') || cq.transcript?.includes('wooden crate') || cq.transcript?.includes('vegetables')) {
                seqIndex = 3;
              } else if (cq.imageUrl?.includes('k8za9txlmfok3pxwlfe6') || cq.transcript?.includes('Painting supplies') || cq.transcript?.includes('can of paint')) {
                seqIndex = 4;
              } else if (cq.imageUrl?.includes('rnfufvsgmvyoy7lk1qz7') || cq.transcript?.includes('fallen branches') || cq.transcript?.includes('pooled on a path')) {
                seqIndex = 5;
              }
            } else if (pNum === 2) {
              const qMatch = cq.transcript?.match(/Question #(\d+)/i);
              if (qMatch) seqIndex = parseInt(qMatch[1], 10);
            } else if (pNum === 3) {
              const qMatch = cq.transcript?.match(/Questions? (\d+)/i);
              if (qMatch) seqIndex = parseInt(qMatch[1], 10);
            } else if (pNum === 4) {
              const qMatch = cq.transcript?.match(/Questions? (\d+)/i);
              if (qMatch) seqIndex = parseInt(qMatch[1], 10);
            }
            if (seqIndex === null && cq.questions?.[0]?.questionNumber > 0) {
              seqIndex = cq.questions[0].questionNumber;
            }
            if (seqIndex === null || isNaN(seqIndex)) {
              seqIndex = rawIdx;
            }
          }

          const cleanParagraph = (cq.paragraph || '').replace(/<!--CQ_SEQ:[^>]+-->\n?/, '');

          const rawTranscript = cq.transcript || '';
          let parsedTranscript = rawTranscript;
          let parsedTranslation = cq.translation || cq.transcriptTranslation || '';
          if (rawTranscript.includes('--- BẢN DỊCH TIẾNG VIỆT ---')) {
            const parts = rawTranscript.split(/---\s*BẢN DỊCH TIẾNG VIỆT\s*---/i);
            parsedTranscript = parts[0]?.trim() || '';
            if (!parsedTranslation) {
              parsedTranslation = parts[1]?.trim() || '';
            }
          } else if (rawTranscript.includes('<!--TRANSLATION-->')) {
            const parts = rawTranscript.split(/<!--TRANSLATION-->/i);
            parsedTranscript = parts[0]?.trim() || '';
            if (!parsedTranslation) {
              parsedTranslation = parts[1]?.trim() || '';
            }
          }

          partMap[pNum].contextQuestions.push({
            _seqIndex: seqIndex,
            audioUrl: cq.audioUrl || '',
            imageUrl: cq.imageUrl || '',
            audioPublicId: cq.audioPublicId || '',
            imagePublicId: cq.imagePublicId || '',
            audioFormat: cq.audioFormat || '',
            imageFormat: cq.imageFormat || '',
            audioDeliveryType: cq.audioDeliveryType || '',
            imageDeliveryType: cq.imageDeliveryType || '',
            paragraph: cleanParagraph,
            transcript: parsedTranscript,
            translation: parsedTranslation,
            questions:
              cq.questions && cq.questions.length > 0
                ? cq.questions.map((q) => ({
                  questionContent:
                    q.questionContent ||
                    (pNum === 1
                      ? 'Select the statement that best describes what you see in the picture.'
                      : ''),
                  optionA: pNum === 1 ? '(A)' : q.optionA || '',
                  optionB: pNum === 1 ? '(B)' : q.optionB || '',
                  optionC: pNum === 1 ? '(C)' : q.optionC || '',
                  optionD: pNum === 1 ? '(D)' : q.optionD || '',
                  correctAnswer: q.correctAnswer
                    ? String(q.correctAnswer).toUpperCase()
                    : 'A',
                  explanation: q.explanation || '',
                }))
                : [createFreshQuestion(1, pNum)],
          });
        });

        const partsArr = Object.values(partMap);
        if (partsArr.length > 0) {
          // Sort parts in ascending order (Part 1, Part 2, ... Part 7)
          partsArr.sort((a, b) => a.partNumber - b.partNumber);
          // Sắp xếp contextQuestions trong từng Part theo đúng thứ tự câu (_seqIndex)
          partsArr.forEach((p) => {
            p.contextQuestions.sort((a, b) => (a._seqIndex ?? 0) - (b._seqIndex ?? 0));
          });

          // LUÔN LUÔN ƯU TIÊN NẠP DỮ LIỆU GỐC MỚI NHẤT TỪ MÁY CHỦ CSDL (Server Database Single Source of Truth)
          const serverSerialized = JSON.stringify(partsArr);
          setFormParts(partsArr);
          editPartsBaselineRef.current = { testId: test.id, serialized: serverSerialized };
          isDirtyRef.current = false;

          // Chỉ hiển thị khôi phục bản nháp trình duyệt nếu dữ liệu thực sự khác bản máy chủ
          const serverTitle = fullTest.titleTest || test.titleTest || '';
          const hasDraftChanges =
            localDraft &&
            localDraft.formParts &&
            localDraft.formParts.length > 0 &&
            (JSON.stringify(localDraft.formParts) !== serverSerialized ||
              (localDraft.formTitle || '') !== serverTitle);

          if (hasDraftChanges) {
            setRecoverableDraft(localDraft);
            setToast({
              type: 'info',
              message: `Đã nạp dữ liệu từ máy chủ. Phát hiện có bản nháp trình duyệt chưa lưu lúc ${new Date(localDraft.savedAt).toLocaleTimeString('vi-VN')} nếu bạn muốn khôi phục.`,
            });
          } else {
            if (localDraft) {
              localStorage.removeItem(getAutosaveStorageKey('edit', test.id));
              localStorage.removeItem(AUTOSAVE_STORAGE_KEY);
            }
            setRecoverableDraft(null);
          }
        } else {
          const emptyParts = [createFreshPart(1), createFreshPart(5)];
          setFormParts(emptyParts);
          editPartsBaselineRef.current = { testId: null, serialized: null };
        }
        return true;
      }
      setToast({ type: 'error', message: res.message || 'Không thể tải chi tiết đề thi từ máy chủ.' });
      return false;
    } catch (err) {
      if (requestId === editLoadRequestRef.current) {
        setToast({ type: 'error', message: err.response?.data?.message || 'Không thể nạp chi tiết câu hỏi của đề thi.' });
      }
      return false;
    } finally {
      if (requestId === editLoadRequestRef.current) {
        setActionLoading(false);
        setIsLoadingTestDetail(false);
      }
    }
  }, [AUTOSAVE_STORAGE_KEY, classroomScope, getAutosaveStorageKey]);

  useEffect(() => {
    if (initialTest?.id && classroomScope) {
      handleOpenEditModal(initialTest, classroomScope);
    }
  }, [classroomScope, initialTest, handleOpenEditModal]);

  // Tải lại dữ liệu tươi mới từ máy chủ CSDL và xóa sạch bản nháp cache trình duyệt
  const handleReloadFromServer = async () => {
    if (!selectedTest?.id) return;
    try {
      const reloaded = await handleOpenEditModal(selectedTest);
      if (!reloaded) return;
      clearAutosaveDraft();
      setRecoverableDraft(null);
      setToast({
        type: 'success',
        message: '✓ Đã làm mới 100% dữ liệu từ máy chủ CSDL thành công!',
      });
    } catch {
      setToast({
        type: 'error',
        message: 'Không thể tải lại dữ liệu từ máy chủ.',
      });
    }
  };

  // Toggle Publish / Draft status
  const handleTogglePublish = async (test) => {
    try {
      setActionLoading(true);
      if (classroomId) {
        if (test.status !== 'PUBLISHED') {
          const res = await examService.publishClassroomTest(classroomId, test.id);
          if (res.code !== 1000) throw new Error(res.message || 'Không thể phát hành đề cho lớp.');
          setToast({ type: 'success', message: 'Đã phát hành đề riêng trong lớp.' });
        }
      } else if (test.status === 'PUBLISHED') {
        const res = await examService.draftTest(test.id);
        if (res.code === 1000) {
          setToast({
            type: 'info',
            message: `Đã thu hồi đề thi "${test.titleTest}" về Bản nháp!`,
          });
          fetchTests(false);
        } else {
          setToast({ type: 'error', message: res.message || 'Không thể chuyển về bản nháp.' });
        }
      } else {
        const res = classroomId
          ? await examService.publishClassroomTest(classroomId, test.id)
          : await examService.publishTest(test.id);
        if (res.code === 1000) {
          setToast({
            type: 'success',
            message: `Đã xuất bản đề thi "${test.titleTest}" thành công!`,
          });
          fetchTests(false);
        } else {
          setToast({ type: 'error', message: res.message || 'Không thể xuất bản đề thi.' });
        }
      }
    } catch (err) {
      setToast({
        type: 'error',
        message: err.response?.data?.message || 'Lỗi khi cập nhật trạng thái đề thi.',
      });
    } finally {
      setActionLoading(false);
    }
  };

  // URL Query Trigger (e.g. from /courses?action=create or ?editId=...)
  useEffect(() => {
    const action = searchParams.get('action');
    const editId = searchParams.get('editId');
    if (action === 'create') {
      handleOpenCreateModal();
      setSearchParams({});
    } else if (editId) {
      const match = tests.find((t) => t.id === editId) || { id: editId, titleTest: 'Đang nạp...' };
      handleOpenEditModal(match, classroomId);
      setSearchParams({});
    }
  }, [searchParams, tests, setSearchParams, classroomId, handleOpenCreateModal, handleOpenEditModal]);

  // Open Delete Modal
  const handleOpenDeleteModal = (test) => {
    setSelectedTest(test);
    setDeleteModalOpen(true);
  };

  // Tự động lưu bản nháp vào localStorage sau 2.5s ngừng nhập liệu (tránh ghi JSON lớn liên tục mỗi lần gõ phím)
  useEffect(() => {
    if (!builderOpen || !isDirtyRef.current || isLoadingTestDetail) return;
    if (!formTitle && (!formParts || formParts.length === 0)) return;

    const timer = setTimeout(() => {
      if (!isDirtyRef.current) return;
      try {
        setAutoSaveState((prev) => ({ ...prev, status: 'saving' }));
        const storageKey = getAutosaveStorageKey(builderMode, selectedTest?.id);
        const draftData = {
          testId: selectedTest?.id || null,
          builderMode,
          formTitle,
          formCoverImageUrl,
          formClearCoverImage,
          formStatus,
          formIsVip,
          formVipPriceVnd,
          formParts,
          savedAt: new Date().toISOString(),
        };
        localStorage.setItem(storageKey, JSON.stringify(draftData));
        setAutoSaveState((prev) => ({
          status: prev.status === 'synced_server' ? 'synced_server' : 'saved',
          savedAt: new Date(),
        }));
      } catch {
        console.warn('Autosave could not be written to browser storage.');
        setAutoSaveState((prev) => ({ ...prev, status: 'unsaved' }));
      }
    }, 2500);

    return () => clearTimeout(timer);
  }, [builderMode, builderOpen, formClearCoverImage, formCoverImageUrl, formIsVip, formParts, formStatus, formTitle, formVipPriceVnd, getAutosaveStorageKey, isLoadingTestDetail, selectedTest?.id]);

  // Khóa cuộn trang nền khi mở trình soạn thảo toàn màn hình (Fullscreen Exam Studio Workspace)
  useEffect(() => {
    if (!builderOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [builderOpen]);

  // Bảo vệ khi người dùng lỡ bấm F5 / đóng tab lúc đang có thay đổi chưa lưu lên máy chủ
  useEffect(() => {
    if (!builderOpen) return undefined;
    const handleBeforeUnload = (e) => {
      if (isDirtyRef.current) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [builderOpen]);

  const closeBuilderImmediately = useCallback(() => {
    editLoadRequestRef.current += 1;
    setActionLoading(false);
    setIsLoadingTestDetail(false);
    setCloseConfirmOpen(false);
    isDirtyRef.current = false;
    setAutoSaveState({ status: 'idle', savedAt: null });
    setBuilderOpen(false);
  }, []);

  // Đóng trình soạn thảo an toàn: mở hộp thoại xác nhận 3 lựa chọn nếu còn thay đổi chưa lưu lên máy chủ
  const handleCloseBuilder = () => {
    if (actionLoading) return;
    if (isDirtyRef.current) {
      setCloseConfirmOpen(true);
      return;
    }
    closeBuilderImmediately();
  };

  const handleSaveDraftAndClose = async () => {
    setCloseConfirmOpen(false);
    await handleSaveExam(null, 'DRAFT', false, false);
  };

  const handleDiscardAndClose = () => {
    try {
      localStorage.removeItem(getAutosaveStorageKey(builderMode, selectedTest?.id));
      localStorage.removeItem(AUTOSAVE_STORAGE_KEY);
    } catch {
      // Ignore storage removal errors
    }
    setRecoverableDraft(null);
    closeBuilderImmediately();
  };

  // Lưu đề thi (Tạo mới hoặc Cập nhật):
  // - Kiểm tra điều kiện đủ câu/đoạn văn nếu xuất bản (PUBLISHED); nếu thiếu và lưu chủ động thì mở modal gợi ý lưu Bản nháp.
  // - Đánh số lại orderIndex và questionNumber liên tục theo từng Part trước khi gửi lên backend.
  // - Ở chế độ sửa đề hệ thống: nếu câu hỏi (formParts) y hệt baseline lúc tải thì gọi PATCH metadata (nhẹ và sửa được cả đề đã có lượt thi),
  //   ngược lại mới gọi PUT cập nhật toàn bộ câu hỏi/cụm.
  const handleSaveExam = useCallback(async (e, forcedStatus = null, keepOpen = false, isSilent = false) => {
    if (e && e.preventDefault) e.preventDefault();

    if (saveInFlightRef.current) return;
    if (uploadingKey) {
      if (!isSilent) setToast({ type: 'info', message: 'Vui lòng đợi tải tệp lên hoàn tất rồi lưu đề.' });
      return;
    }
    if (builderMode === 'edit' && !selectedTest?.id) {
      if (!isSilent) setToast({ type: 'error', message: 'Chưa nạp được mã đề thi. Vui lòng mở lại đề thi.' });
      return;
    }

    let targetStatus = forcedStatus || formStatus;
    let effectiveTitle = (formTitle || '').trim();

    if (!effectiveTitle) {
      if (targetStatus === 'DRAFT') {
        effectiveTitle = classroomId ? 'Đề lớp chưa đặt tên' : 'Đề thi chưa đặt tên';
        setFormTitle(effectiveTitle);
      } else {
        if (!isSilent) setToast({ type: 'error', message: 'Vui lòng nhập tên đề thi trước khi xuất bản.' });
        return;
      }
    }

    if (!classroomId && formIsVip && (!/^\d+$/.test(String(formVipPriceVnd))
      || Number(formVipPriceVnd) < 1 || Number(formVipPriceVnd) > 99999999)) {
      if (!isSilent) setToast({ type: 'error', message: 'Đề VIP cần có mức giá hợp lệ từ 1 đến 99.999.999 VNĐ.' });
      return;
    }

    if (!formParts || formParts.length === 0) {
      if (!isSilent) setToast({ type: 'error', message: 'Đề thi cần có ít nhất 1 phần (Part).' });
      return;
    }

    // Nếu người dùng chọn Xuất bản (PUBLISHED), kiểm tra đầy đủ điều kiện giống hệt Backend validatePublishableTest
    if (targetStatus === 'PUBLISHED') {
      let emptyQuestionsCount = 0;
      let missingPassagesCount = 0;
      let invalidPart7Passages = 0;
      let invalidClusterCount = 0;
      const exceededParts = [];

      for (const part of formParts) {
        const pNum = part.partNumber;
        const maxPartQuestions = ETS_STRUCTURE_SPECS[pNum]?.standardQuestions || 200;
        let partQTotal = 0;

        for (const cq of part.contextQuestions || []) {
          const qList = cq.questions || [];
          const qCount = qList.length;
          partQTotal += qCount;

          if ((pNum === 1 || pNum === 2) && qCount !== 1) {
            invalidClusterCount++;
          } else if ((pNum === 3 || pNum === 4) && qCount !== 3) {
            invalidClusterCount++;
          } else if (pNum === 7 && (qCount < 1 || qCount > 5)) {
            invalidClusterCount++;
          }

          if (pNum !== 1 && pNum !== 2) {
            if ((pNum === 6 || pNum === 7) && !cq.paragraph?.trim()) {
              missingPassagesCount++;
            } else if (pNum === 7 && cq.paragraph?.trim()) {
              const segments = cq.paragraph.split(/^[ \t]*---[ \t]*(?:BÀI ĐỌC|VĂN BẢN|PASSAGE)[ \t]*[0-9]+[ \t]*---[ \t]*$/im);
              if (segments.some((seg) => !seg.trim())) {
                invalidPart7Passages++;
              }
            }
            for (const q of qList) {
              if (
                (pNum !== 6 && !q.questionContent?.trim()) ||
                !q.optionA?.trim() ||
                !q.optionB?.trim() ||
                !q.optionC?.trim() ||
                !q.optionD?.trim()
              ) {
                emptyQuestionsCount++;
              }
            }
          }
        }

        if (partQTotal > maxPartQuestions) {
          exceededParts.push(`Part ${pNum} (${partQTotal}/${maxPartQuestions} câu)`);
        }
      }

      if (exceededParts.length > 0 || invalidClusterCount > 0) {
        const errReasons = [];
        if (exceededParts.length > 0) {
          errReasons.push(`vượt quá số câu tối đa ở ${exceededParts.join(', ')}`);
        }
        if (invalidClusterCount > 0) {
          errReasons.push('có cụm câu hỏi chưa đúng quy cách (Part 1–2: 1 câu/cụm, Part 3–4: 3 câu/đoạn, Part 7: 1–5 câu/bài)');
        }
        if (!isSilent) {
          setToast({
            type: 'error',
            message: `Chưa thể xuất bản do ${errReasons.join('; ')}. Bạn có thể lưu thành Bản nháp trước.`,
          });
        }
        return;
      }

      if (emptyQuestionsCount > 0 || missingPassagesCount > 0 || invalidPart7Passages > 0) {
        if (isSilent) {
          if (builderMode === 'create' || selectedTest?.status === 'DRAFT') {
            targetStatus = 'DRAFT';
          } else {
            return;
          }
        } else {
          const reasons = [
            emptyQuestionsCount > 0 ? `${emptyQuestionsCount} câu hỏi chưa điền đủ nội dung hoặc 4 đáp án A, B, C, D` : null,
            missingPassagesCount > 0 ? `${missingPassagesCount} bài đọc (Part 6/7) chưa có nội dung đoạn văn` : null,
            invalidPart7Passages > 0 ? `${invalidPart7Passages} bài đọc ghép (Part 7) còn để trống một trong các văn bản` : null,
          ].filter(Boolean);
          setIncompletePublishInfo({
            reasons,
            keepOpen,
          });
          return;
        }
      }
    }

    saveInFlightRef.current = true;
    try {
      setActionLoading(true);
      const getPartStartNumber = (pNum) => {
        switch (pNum) {
          case 1: return 1;
          case 2: return 7;
          case 3: return 32;
          case 4: return 71;
          case 5: return 101;
          case 6: return 131;
          case 7: return 147;
          default: return 1;
        }
      };

      const cleanedParts = formParts.map((part) => {
        let runningQNum = getPartStartNumber(part.partNumber);

        const processedContextQuestions = (part.contextQuestions || []).map((cq) => {
          const { _seqIndex, ...cleanCq } = cq;
          let cleanParagraph = (cleanCq.paragraph || '').replace(/<!--CQ_SEQ:[^>]+-->\n?/, '');
          if (part.partNumber === 7 && cleanParagraph) {
            const cleanedSegments = cleanParagraph
              .split(/^[ \t]*---[ \t]*(?:BÀI ĐỌC|VĂN BẢN|PASSAGE)[ \t]*[0-9]+[ \t]*---[ \t]*$/im)
              .map((s) => s.trim())
              .filter(Boolean);
            cleanParagraph = cleanedSegments
              .map((seg, idx) => (idx === 0 ? seg : `--- BÀI ĐỌC ${idx + 1} ---\n\n${seg}`))
              .join('\n\n');
          } else {
            cleanParagraph = cleanParagraph.trim();
          }
          const startQOfContext = runningQNum;

          const rawTranscriptText = (cleanCq.transcript || '').trim();
          const cleanTranscript = rawTranscriptText
            .split(/---\s*BẢN DỊCH TIẾNG VIỆT\s*---/i)[0]
            .split(/<!--TRANSLATION-->/i)[0]
            .trim();
          const cleanTranslation = (cleanCq.translation || cleanCq.transcriptTranslation || '').trim();

          const questionsWithNumbers = (cleanCq.questions || []).map((q) => {
            const currentQNum = runningQNum++;
            let qContent = (q.questionContent || '').trim();
            let optA = (q.optionA || '').trim();
            let optB = (q.optionB || '').trim();
            let optC = (q.optionC || '').trim();
            let optD = part.partNumber === 2 ? '' : (q.optionD || '').trim();
            let corrAns = q.correctAnswer || 'A';

            if (part.partNumber === 1) {
              if (!qContent) {
                qContent = 'Select the statement that best describes what you see in the picture.';
              }
              optA = '(A)';
              optB = '(B)';
              optC = '(C)';
              optD = '(D)';
            } else if (part.partNumber === 2) {
              if (!qContent) {
                qContent = 'Mark your answer on your answer sheet.';
              }
              optA = '(A)';
              optB = '(B)';
              optC = '(C)';
              optD = '';
              if (corrAns === 'D') {
                corrAns = 'A';
              }
            } else if (part.partNumber === 6 && !qContent) {
              qContent = `Select the best answer to complete blank [${currentQNum}].`;
            }

            return {
              ...q,
              questionNumber: currentQNum,
              questionContent: qContent,
              optionA: optA,
              optionB: optB,
              optionC: optC,
              optionD: optD,
              correctAnswer: corrAns,
              explanation: (q.explanation || '').trim(),
            };
          });

          return {
            ...cleanCq,
            orderIndex: startQOfContext,
            paragraph: cleanParagraph,
            transcript: cleanTranscript,
            translation: cleanTranslation,
            questions: questionsWithNumbers,
          };
        });

        return {
          ...part,
          contextQuestions: processedContextQuestions,
        };
      });

      const payload = {
        titleTest: effectiveTitle,
        coverImageUrl: formCoverImageUrl.trim() || null,
        clearCoverImage: formClearCoverImage,
        status: targetStatus,
        isVip: formIsVip,
        vipPriceVnd: formIsVip && !classroomId ? Number(formVipPriceVnd) : null,
        parts: cleanedParts,
      };

      if (builderMode === 'create') {
        const res = classroomId
          ? await examService.createClassroomTest(classroomId, payload)
          : await examService.createTest(payload);
        if (res.code === 1000) {
          clearAutosaveDraft();
          setRecoverableDraft(null);
          isDirtyRef.current = false;
          if (!isSilent) {
            setToast({
              type: 'success',
              message: `Đã lưu đề thi "${effectiveTitle}" (${targetStatus === 'PUBLISHED' ? 'Xuất bản' : 'Bản nháp'}).`,
            });
          }
          setAutoSaveState({
            status: 'synced_server',
            savedAt: new Date(),
          });
          setFormStatus(targetStatus);
          if (keepOpen) {
            const createdId = typeof res.data === 'string' ? res.data : res.data?.id;
            await fetchTests(false);
            if (createdId) {
              setSelectedTest({
                id: createdId,
                titleTest: effectiveTitle,
                coverImageUrl: formCoverImageUrl.trim() || null,
                status: targetStatus,
                isVip: formIsVip,
                vipPriceVnd: formIsVip && !classroomId ? Number(formVipPriceVnd) : null,
              });
              setBuilderMode('edit');
              editPartsBaselineRef.current = { testId: createdId, serialized: JSON.stringify(formParts) };
            } else {
              const updatedRes = classroomId
                ? await examService.getClassroomTests(classroomId, 1, 100)
                : await examService.getAdminTests(1, 10, effectiveTitle, 'createdAt', 'DESC', targetStatus);
              if (updatedRes?.code === 1000 && updatedRes?.data?.content?.length > 0) {
                const matchedTest = updatedRes.data.content.find((t) => t.titleTest === effectiveTitle) || updatedRes.data.content[0];
                setSelectedTest(matchedTest);
                setBuilderMode('edit');
                editPartsBaselineRef.current = { testId: matchedTest.id, serialized: JSON.stringify(formParts) };
              }
            }
          } else {
            setBuilderOpen(false);
            fetchTests(false);
          }
        } else {
          if (!isSilent) setToast({ type: 'error', message: res.message || 'Không thể lưu đề thi.' });
        }
      } else {
        // So sánh nội dung câu hỏi hiện tại với snapshot lúc mở đề để chọn API PATCH metadata nhẹ hay PUT toàn bộ đề
        const baseline = editPartsBaselineRef.current;
        const contentUnchanged = !classroomId && baseline.testId === selectedTest.id
          && baseline.serialized === JSON.stringify(formParts);
        const metadataOnly = contentUnchanged;
        const res = classroomId
          ? await examService.updateClassroomTest(classroomId, selectedTest.id, payload)
          : metadataOnly
            ? await examService.updateTestMetadata(selectedTest.id, {
              titleTest: effectiveTitle,
              coverImageUrl: formCoverImageUrl.trim() || null,
              clearCoverImage: formClearCoverImage,
              status: targetStatus,
              isVip: formIsVip,
              vipPriceVnd: formIsVip ? Number(formVipPriceVnd) : null,
            })
            : await examService.updateTest(selectedTest.id, payload);
        if (res.code === 1000) {
          clearAutosaveDraft();
          setRecoverableDraft(null);
          isDirtyRef.current = false;
          if (!isSilent) {
            setToast({
              type: 'success',
              message: `Đã cập nhật đề thi "${effectiveTitle}" (${targetStatus === 'PUBLISHED' ? 'Xuất bản' : 'Bản nháp'}).`,
            });
          }
          setAutoSaveState({
            status: 'synced_server',
            savedAt: new Date(),
          });
          setSelectedTest((current) => current ? {
            ...current,
            titleTest: effectiveTitle,
            coverImageUrl: formClearCoverImage ? null : (formCoverImageUrl.trim() || current.coverImageUrl),
            status: targetStatus,
            isVip: formIsVip,
            vipPriceVnd: formIsVip ? Number(formVipPriceVnd) : null,
          } : current);
          if (!metadataOnly) {
            editPartsBaselineRef.current = { testId: selectedTest.id, serialized: JSON.stringify(formParts) };
          }
          setFormClearCoverImage(false);
          setFormStatus(targetStatus);
          if (!keepOpen) {
            setBuilderOpen(false);
          }
          fetchTests(false);
        } else {
          if (!isSilent) setToast({ type: 'error', message: res.message || 'Không thể cập nhật đề thi.' });
        }
      }
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        (Number(err.response?.data?.code) === 3010
          ? 'Đề đã có lịch sử làm bài nên không thể đổi câu hỏi hoặc giá VIP; bạn vẫn có thể đổi tên, ảnh bìa và trạng thái.'
          : 'Không thể lưu đề thi lúc này. Vui lòng kiểm tra lại nội dung và thử lại.');
      if (!isSilent) setToast({ type: 'error', message: msg });
    } finally {
      saveInFlightRef.current = false;
      setActionLoading(false);
    }
  }, [builderMode, classroomId, clearAutosaveDraft, fetchTests, formClearCoverImage, formCoverImageUrl, formIsVip,
    formParts, formStatus, formTitle, formVipPriceVnd, selectedTest, uploadingKey]);

  // Phím tắt Ctrl + S để lưu nhanh bản nháp
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'S') && builderOpen) {
        e.preventDefault();
        handleSaveExam(null, 'DRAFT', true, false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [builderOpen, handleSaveExam]);

  // Confirm Delete Test
  const handleConfirmDelete = async () => {
    if (!selectedTest || deleteInFlightRef.current) return;
    deleteInFlightRef.current = true;
    try {
      setActionLoading(true);
      const res = classroomId
        ? await examService.deleteClassroomTest(classroomId, selectedTest.id)
        : await examService.deleteTest(selectedTest.id);
      if (res.code === 1000) {
        const archived = res.data === 'ARCHIVED';
        setToast({
          type: 'success',
          message: archived
            ? `Đề "${selectedTest.titleTest}" đã có lượt làm hoặc giao dịch nên được chuyển về Bản nháp để giữ lịch sử.`
            : `Đã xóa đề thi "${selectedTest.titleTest}".`,
        });
        setDeleteModalOpen(false);
        fetchTests(false);
      } else {
        setToast({ type: 'error', message: res.message || 'Không thể xóa đề thi.' });
      }
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        'Không thể xóa đề thi do đang có dữ liệu bài làm hoặc bài tập liên quan.';
      setToast({ type: 'error', message: msg });
    } finally {
      deleteInFlightRef.current = false;
      setActionLoading(false);
    }
  };

  // --- Builder Sub-actions ---
  const handleRemovePart = (partIndex) => {
    if (formParts.length <= 1) {
      setToast({ type: 'warning', message: 'Đề thi phải có ít nhất 1 phần (Part).' });
      return;
    }
    markDirty();
    setFormParts((prev) => {
      const next = prev.filter((_, idx) => idx !== partIndex);
      setActivePartIndex((currentIdx) => {
        if (partIndex < currentIdx) return Math.max(0, currentIdx - 1);
        if (currentIdx >= next.length) return Math.max(0, next.length - 1);
        return currentIdx;
      });
      return next;
    });
  };

  const handleAddContextQuestion = (pIdx) => {
    const targetPart = formParts[pIdx];
    if (!targetPart) return;
    const pNum = targetPart.partNumber;
    const maxQuestions = ETS_STRUCTURE_SPECS[pNum]?.standardQuestions || 200;
    const currentQuestions = (targetPart.contextQuestions || []).reduce(
      (sum, cq) => sum + (cq.questions?.length || 0),
      0
    );
    const addedQuestionsCount = pNum === 3 || pNum === 4 ? 3 : pNum === 6 ? 4 : 1;
    if (currentQuestions + addedQuestionsCount > maxQuestions) {
      setToast({
        type: 'info',
        message: `Part ${pNum} đã đủ tối đa ${maxQuestions} câu theo cấu trúc đề TOEIC.`,
      });
      return;
    }
    markDirty();
    setFormParts((prev) => {
      const copy = [...prev];
      const part = { ...copy[pIdx] };
      part.contextQuestions = [
        ...part.contextQuestions,
        createFreshContextQuestion(part.partNumber),
      ];
      copy[pIdx] = part;
      return copy;
    });
  };

  const handleRemoveContextQuestion = (pIdx, cqIdx) => {
    const targetPart = formParts[pIdx];
    if (targetPart && targetPart.contextQuestions.length <= 1) {
      setToast({ type: 'warning', message: 'Mỗi phần cần có ít nhất 1 câu hoặc bài đọc.' });
      return;
    }
    markDirty();
    setFormParts((prev) => {
      const copy = [...prev];
      const part = { ...copy[pIdx] };
      part.contextQuestions = part.contextQuestions.filter((_, idx) => idx !== cqIdx);
      copy[pIdx] = part;
      return copy;
    });
  };

  const handleAddQuestion = (pIdx, cqIdx) => {
    const targetPart = formParts[pIdx];
    if (!targetPart) return;
    const pNum = targetPart.partNumber;
    const maxPartQuestions = ETS_STRUCTURE_SPECS[pNum]?.standardQuestions || 200;
    const currentPartQuestions = (targetPart.contextQuestions || []).reduce(
      (sum, cq) => sum + (cq.questions?.length || 0),
      0
    );
    if (currentPartQuestions >= maxPartQuestions) {
      setToast({
        type: 'info',
        message: `Part ${pNum} đã đạt tối đa ${maxPartQuestions} câu.`,
      });
      return;
    }
    const targetCq = targetPart.contextQuestions?.[cqIdx];
    const currentCqLen = targetCq?.questions?.length || 0;
    if ((pNum === 3 || pNum === 4) && currentCqLen >= 3) {
      setToast({ type: 'info', message: `Mỗi bài nghe Part ${pNum} gồm cố định 3 câu hỏi.` });
      return;
    }
    if (pNum === 7 && currentCqLen >= 5) {
      setToast({ type: 'info', message: 'Mỗi bài đọc Part 7 có tối đa 5 câu hỏi.' });
      return;
    }
    markDirty();
    setFormParts((prev) => {
      const copy = [...prev];
      const part = { ...copy[pIdx] };
      const cqList = [...part.contextQuestions];
      const cq = { ...cqList[cqIdx] };
      cq.questions = [
        ...cq.questions,
        createFreshQuestion(cq.questions.length + 1, part.partNumber),
      ];
      cqList[cqIdx] = cq;
      part.contextQuestions = cqList;
      copy[pIdx] = part;
      return copy;
    });
  };

  const handleRemoveQuestion = (pIdx, cqIdx, qIdx) => {
    const targetCq = formParts[pIdx]?.contextQuestions?.[cqIdx];
    if (targetCq && targetCq.questions.length <= 1) {
      setToast({ type: 'warning', message: 'Mỗi bài cần có ít nhất 1 câu hỏi.' });
      return;
    }
    markDirty();
    setFormParts((prev) => {
      const copy = [...prev];
      const part = { ...copy[pIdx] };
      const cqList = [...part.contextQuestions];
      const cq = { ...cqList[cqIdx] };
      cq.questions = cq.questions.filter((_, idx) => idx !== qIdx);
      cqList[cqIdx] = cq;
      part.contextQuestions = cqList;
      copy[pIdx] = part;
      return copy;
    });
  };

  const handleUpdateQuestionField = (pIdx, cqIdx, qIdx, field, value) => {
    markDirty();
    setFormParts((prev) => {
      const copy = [...prev];
      const part = { ...copy[pIdx] };
      const cqList = [...part.contextQuestions];
      const cq = { ...cqList[cqIdx] };
      const qList = [...(cq.questions || [])];
      const baseQ = qList[qIdx] || createFreshQuestion(qIdx + 1, part.partNumber);
      const patch = typeof field === 'object' && field !== null ? field : { [field]: value };
      qList[qIdx] = { ...baseQ, ...patch };
      cq.questions = qList;
      cqList[cqIdx] = cq;
      part.contextQuestions = cqList;
      copy[pIdx] = part;
      return copy;
    });
  };

  // Cập nhật trường của cụm contextQuestion; nếu admin tự dán URL ngoài thì xóa thông tin Cloudinary private cũ để tránh lệch metadata
  const handleUpdateContextField = (pIdx, cqIdx, field, value) => {
    markDirty();
    setFormParts((prev) => {
      const copy = [...prev];
      const part = { ...copy[pIdx] };
      const cqList = [...part.contextQuestions];
      let patch;
      if (typeof field === 'object' && field !== null) {
        patch = field;
      } else if (field === 'audioUrl') {
        // Clear private asset bindings when user manually sets or deletes audioUrl
        patch = {
          audioUrl: value,
          audioPublicId: '',
          audioFormat: '',
          audioDeliveryType: '',
        };
      } else if (field === 'imageUrl') {
        // Clear private asset bindings when user manually sets or deletes imageUrl
        patch = {
          imageUrl: value,
          imagePublicId: '',
          imageFormat: '',
          imageDeliveryType: '',
        };
      } else {
        patch = { [field]: value };
      }
      cqList[cqIdx] = { ...cqList[cqIdx], ...patch };
      part.contextQuestions = cqList;
      copy[pIdx] = part;
      return copy;
    });
  };

  // Upload file âm thanh hoặc ảnh câu hỏi lên Cloudinary qua backend (truyền kèm formIsVip để backend chọn chế độ lưu public/authenticated)
  const handleFileUpload = async (e, pIdx, cqIdx, fieldType) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const currentKey = `${pIdx}-${cqIdx}-${fieldType}`;
    setUploadingKey(currentKey);

    try {
      const uploaded = await uploadMediaFile(file, formTitle || 'TOEIC Test', fieldType, formIsVip);
      const prefix = fieldType === 'audio' ? 'audio' : 'image';
      handleUpdateContextField(pIdx, cqIdx, {
        [`${prefix}Url`]: uploaded.url,
        [`${prefix}PublicId`]: uploaded.publicId || '',
        [`${prefix}Format`]: uploaded.format || '',
        [`${prefix}DeliveryType`]: uploaded.deliveryType || '',
      });
      setToast({
        type: 'success',
        message: `Đã tải lên ${fieldType === 'audio' ? 'file âm thanh' : 'hình ảnh'}.`,
      });
    } catch (err) {
      setToast({
        type: 'error',
        message:
          err.response?.data?.message ||
          err.message ||
          'Không thể tải tệp lên máy chủ. Vui lòng kiểm tra định dạng hoặc dung lượng tệp.',
      });
    } finally {
      setUploadingKey(null);
      e.target.value = '';
    }
  };

  // Upload ảnh bìa đề thi (JPEG/PNG ≤ 5 MB): tạo Blob URL xem trước tức thì rồi thu hồi ngay sau khi upload xong/lỗi
  const handleCoverImageUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      setToast({ type: 'error', message: 'Ảnh bìa cần là tệp JPEG hoặc PNG.' });
      event.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setToast({ type: 'error', message: 'Ảnh bìa không được vượt quá 5 MB.' });
      event.target.value = '';
      return;
    }
    const localPreviewUrl = URL.createObjectURL(file);
    setCoverImagePreviewUrl(localPreviewUrl);
    setUploadingKey('test-cover');
    try {
      const uploaded = await uploadMediaFile(file, formTitle || 'TOEIC Test', 'cover');
      setFormCoverImageUrl(uploaded.url);
      URL.revokeObjectURL(localPreviewUrl);
      setCoverImagePreviewUrl('');
      setFormClearCoverImage(false);
      markDirty();
      setToast({ type: 'success', message: 'Đã tải ảnh bìa đề thi lên.' });
    } catch (error) {
      URL.revokeObjectURL(localPreviewUrl);
      setCoverImagePreviewUrl('');
      setToast({
        type: 'error',
        message: error.response?.data?.message || error.message || 'Không thể tải ảnh bìa lên.',
      });
    } finally {
      setUploadingKey(null);
      event.target.value = '';
    }
  };

  const activePart = formParts[activePartIndex] || formParts[0];

  // GIAO DIỆN CHUYÊN BIỆT CHO PART 1: 6 CÂU HỎI TRANH CHUẨN EDITORIAL
  const renderPart1QuestionsBuilder = () => {
    return (
      <div className="space-y-5">
        {/* Quick Nav Jump Pills (Câu 1 đến Câu 6) */}
        <div className="part-studio-banner rounded-[2px] p-3.5 flex items-center justify-between flex-wrap gap-2">
          <span className="text-xs font-semibold text-[#374151]">
            Chuyển nhanh đến câu hỏi Part 1 (6 câu tranh):
          </span>
          <div className="flex items-center gap-1.5 flex-wrap">
            {activePart.contextQuestions.map((cq, idx) => {
              const q = cq.questions?.[0];
              const isComplete = Boolean(cq.imageUrl && cq.audioUrl && q?.correctAnswer);
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    const el = document.getElementById(`p1-card-${idx}`);
                    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  }}
                  className={`px-3 py-1 rounded-[2px] text-xs font-semibold transition-all inline-flex items-center gap-1.5 border ${isComplete
                    ? 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE] hover:bg-[#DBEAFE]'
                    : 'bg-white text-[#374151] border-[#D1D5DB] hover:bg-[#F8FAFC]'
                    }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${isComplete ? 'bg-[#1D4ED8]' : 'bg-[#9CA3AF]'
                      }`}
                  />
                  <span>Câu {idx + 1}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Danh sách 6 Cards Câu Hỏi Tranh */}
        <div className="space-y-5">
          {activePart.contextQuestions.map((cq, cqIdx) => {
            const q = cq.questions?.[0] || {
              questionContent: 'Select the statement that best describes what you see in the picture.',
              optionA: '(A)',
              optionB: '(B)',
              optionC: '(C)',
              optionD: '(D)',
              correctAnswer: 'A',
              explanation: '',
            };

            const hasImage = Boolean(cq.imageUrl);
            const hasAudio = Boolean(cq.audioUrl);
            const hasTranscript = Boolean(cq.transcript?.trim());
            const imageKey = `p1-${cqIdx}-image`;
            const audioKey = `p1-${cqIdx}-audio`;
            const showImageInput = showUrlInputs[imageKey];
            const showAudioInput = showUrlInputs[audioKey];

            return (
              <div
                key={cqIdx}
                id={`p1-card-${cqIdx}`}
                className="bg-white rounded-[2px] border border-[#D1D5DB] p-5 space-y-5 relative"
              >
                {/* Header Card */}
                <div className="flex items-center justify-between pb-3.5 border-b border-[#E5E7EB] flex-wrap gap-3">
                  <div className="flex items-center gap-3">
                    <div className="bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE] font-semibold text-xs px-3 py-1 rounded-[2px] flex items-center gap-1.5">
                      <span>Câu {String(cqIdx + 1).padStart(2, '0')}</span>
                    </div>
                    <div>
                      <span className="text-sm font-semibold text-[#111111] block">
                        Câu hỏi mô tả tranh #{cqIdx + 1}
                      </span>
                      <span className="text-xs text-[#6B7280]">
                        1 Audio MP3 · 1 Bức ảnh · 4 lựa chọn (A, B, C, D)
                      </span>
                    </div>
                  </div>

                  {/* Status Badges & Quick Action */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`text-xs font-semibold px-2.5 py-0.5 rounded-[2px] border transition-all ${hasImage && hasAudio
                        ? 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]'
                        : 'bg-[#F8FAFC] text-[#6B7280] border-[#D1D5DB]'
                        }`}
                    >
                      {hasImage && hasAudio
                        ? (hasTranscript ? 'Đủ ảnh, audio và lời thoại' : 'Đủ ảnh và audio')
                        : !hasImage && !hasAudio
                          ? 'Thiếu ảnh và audio'
                          : !hasImage
                            ? 'Thiếu ảnh'
                            : 'Thiếu audio'}
                    </span>
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-[2px] bg-[#111827] text-white border border-[#111827]">
                      Đáp án: {q.correctAnswer || 'A'}
                    </span>

                    {activePart.contextQuestions.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveContextQuestion(activePartIndex, cqIdx)}
                        className="text-[#6B7280] hover:text-[#B91C1C] p-1.5 rounded-[2px] hover:bg-[#FEF2F2] transition-all ml-1"
                        title="Xóa câu hỏi tranh này"
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                </div>

                {/* Body 2 Cột (Media vs Đáp án & Transcript) */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* CỘT TRÁI: ĐA PHƯƠNG TIỆN (5/12) */}
                  <div className="lg:col-span-5 space-y-4">
                    {/* 1. Bức Ảnh Minh Họa (Photograph) */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-semibold text-[#111827] flex items-center gap-1.5">
                          <ImageIcon size={14} className="text-[#1D4ED8]" />
                          <span>Bức ảnh Câu #{cqIdx + 1}</span>
                          <span className="text-[11px] text-[#1D4ED8] font-semibold bg-[#EFF6FF] border border-[#BFDBFE] px-1.5 py-0.5 rounded-[2px]">
                            Bắt buộc
                          </span>
                        </label>

                        <button
                          type="button"
                          onClick={() => toggleShowUrl(imageKey)}
                          className="text-xs font-semibold text-[#4B5563] hover:text-[#1D4ED8] inline-flex items-center gap-1"
                        >
                          <Link2 size={12} />
                          {showImageInput ? 'Ẩn ô dán URL' : 'Dán URL ảnh'}
                        </button>
                      </div>

                      {showImageInput && (
                        <div>
                          <input
                            type="text"
                            placeholder="https://... dán đường dẫn ảnh trực tiếp vào đây..."
                            value={cq.imageUrl || ''}
                            onChange={(e) =>
                              handleUpdateContextField(activePartIndex, cqIdx, 'imageUrl', e.target.value)
                            }
                            className="w-full px-3 py-1.5 rounded-[2px] border border-[#D1D5DB] text-xs bg-white outline-none focus:border-[#1D4ED8] text-[#111827] font-mono"
                          />
                        </div>
                      )}

                      {hasImage ? (
                        <div className="rounded-[2px] border border-[#D1D5DB] bg-[#F8FAFC] overflow-hidden">
                          <div className="h-52 w-full flex items-center justify-center p-2 bg-white">
                            <img
                              src={cq.imageUrl}
                              alt={`Bức ảnh câu ${cqIdx + 1}`}
                              className="max-h-full max-w-full object-contain"
                              onError={(e) => (e.target.style.display = 'none')}
                            />
                          </div>

                          <div className="p-2.5 bg-[#F8FAFC] flex items-center justify-between gap-2 border-t border-[#D1D5DB]">
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setPreviewImageModalUrl(cq.imageUrl)}
                                className="px-2.5 py-1 rounded-[2px] bg-white hover:bg-[#F1F1F1] text-[#111827] border border-[#D1D5DB] text-xs font-semibold inline-flex items-center gap-1 transition-all"
                                title="Phóng to xem chi tiết ảnh gốc"
                              >
                                <ZoomIn size={13} /> Phóng to
                              </button>

                              <label className="px-2.5 py-1 rounded-[2px] bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer transition-all">
                                <UploadCloud size={13} />
                                {uploadingKey === `${activePartIndex}-${cqIdx}-image`
                                  ? 'Đang tải...'
                                  : 'Đổi ảnh'}
                                <input
                                  type="file"
                                  accept="image/jpeg,image/png,.jpg,.jpeg,.png"
                                  className="hidden"
                                  disabled={uploadingKey === `${activePartIndex}-${cqIdx}-image`}
                                  onChange={(e) =>
                                    handleFileUpload(e, activePartIndex, cqIdx, 'image')
                                  }
                                />
                              </label>
                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateContextField(activePartIndex, cqIdx, 'imageUrl', '')
                              }
                              className="p-1.5 rounded-[2px] text-[#6B7280] hover:text-[#B91C1C] hover:bg-[#FEF2F2] transition-all"
                              title="Xóa ảnh này"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <label
                          className={`rounded-[2px] border border-dashed p-5 text-center flex flex-col items-center justify-center gap-2 cursor-pointer transition-all ${uploadingKey === `${activePartIndex}-${cqIdx}-image`
                            ? 'border-[#1D4ED8] bg-[#EFF6FF]'
                            : 'border-[#D1D5DB] hover:border-[#1D4ED8] bg-[#F8FAFC]'
                            }`}
                        >
                          <div className="w-10 h-10 rounded-[2px] bg-white border border-[#D1D5DB] text-[#1D4ED8] flex items-center justify-center">
                            <UploadCloud size={20} />
                          </div>
                          <div>
                            <span className="text-xs font-semibold text-[#111827] block">
                              {uploadingKey === `${activePartIndex}-${cqIdx}-image`
                                ? 'Đang tải ảnh lên...'
                                : `Tải bức ảnh cho Câu #${cqIdx + 1}`}
                            </span>
                            <span className="text-[11px] text-[#6B7280] mt-0.5 block">
                              Chọn tệp JPEG hoặc PNG từ máy tính
                            </span>
                          </div>
                          <input
                            type="file"
                            accept="image/jpeg,image/png,.jpg,.jpeg,.png"
                            className="hidden"
                            disabled={uploadingKey === `${activePartIndex}-${cqIdx}-image`}
                            onChange={(e) => handleFileUpload(e, activePartIndex, cqIdx, 'image')}
                          />
                        </label>
                      )}
                    </div>

                    {/* 2. File Âm Thanh Riêng Lẻ (Audio MP3) */}
                    <div className="space-y-2 pt-3 border-t border-[#E5E7EB]">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-semibold text-[#111827] flex items-center gap-1.5">
                          <Volume2 size={14} className="text-[#1D4ED8]" />
                          <span>File nghe MP3 Câu #{cqIdx + 1}</span>
                          <span className="text-[11px] text-[#374151] font-semibold bg-[#F8FAFC] border border-[#D1D5DB] px-1.5 py-0.5 rounded-[2px]">
                            Audio lẻ
                          </span>
                        </label>

                        <button
                          type="button"
                          onClick={() => toggleShowUrl(audioKey)}
                          className="text-xs font-semibold text-[#4B5563] hover:text-[#1D4ED8] inline-flex items-center gap-1"
                        >
                          <Link2 size={12} />
                          {showAudioInput ? 'Ẩn ô dán URL' : 'Dán URL MP3'}
                        </button>
                      </div>

                      {showAudioInput && (
                        <input
                          type="text"
                          placeholder="https://... dán link MP3 vào đây..."
                          value={cq.audioUrl || ''}
                          onChange={(e) =>
                            handleUpdateContextField(activePartIndex, cqIdx, 'audioUrl', e.target.value)
                          }
                          className="w-full px-3 py-1.5 rounded-[2px] border border-[#D1D5DB] text-xs bg-white outline-none focus:border-[#1D4ED8] text-[#111827] font-mono"
                        />
                      )}

                      {hasAudio ? (
                        <div className="p-3 rounded-[2px] bg-[#F8FAFC] border border-[#D1D5DB] space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-[#111827] flex items-center gap-1.5">
                              <Headphones size={13} className="text-[#1D4ED8]" /> Audio câu #{cqIdx + 1} sẵn sàng
                            </span>
                            <div className="flex items-center gap-2">
                              <label className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer">
                                {uploadingKey === `${activePartIndex}-${cqIdx}-audio`
                                  ? 'Đang tải...'
                                  : 'Đổi file MP3'}
                                <input
                                  type="file"
                                  accept="audio/mpeg,audio/wav,audio/x-wav,audio/mp4,.mp3,.wav,.m4a"
                                  className="hidden"
                                  disabled={uploadingKey === `${activePartIndex}-${cqIdx}-audio`}
                                  onChange={(e) =>
                                    handleFileUpload(e, activePartIndex, cqIdx, 'audio')
                                  }
                                />
                              </label>
                              <span className="text-[#D1D5DB]">·</span>
                              <button
                                type="button"
                                onClick={() =>
                                  handleUpdateContextField(activePartIndex, cqIdx, 'audioUrl', '')
                                }
                                className="text-xs font-semibold text-[#B91C1C] hover:underline"
                              >
                                Xóa
                              </button>
                            </div>
                          </div>
                          <audio src={cq.audioUrl} controls className="w-full h-8 rounded-[2px]" />
                        </div>
                      ) : (
                        <label
                          className={`rounded-[2px] border border-dashed p-3.5 text-center flex items-center justify-center gap-3 cursor-pointer transition-all ${uploadingKey === `${activePartIndex}-${cqIdx}-audio`
                            ? 'border-[#1D4ED8] bg-[#EFF6FF]'
                            : 'border-[#D1D5DB] hover:border-[#1D4ED8] bg-[#F8FAFC]'
                            }`}
                        >
                          <div className="w-8 h-8 rounded-[2px] bg-white border border-[#D1D5DB] text-[#1D4ED8] flex items-center justify-center shrink-0">
                            <Volume2 size={16} />
                          </div>
                          <div className="text-left">
                            <span className="text-xs font-semibold text-[#111827] block">
                              {uploadingKey === `${activePartIndex}-${cqIdx}-audio`
                                ? 'Đang tải audio lên...'
                                : `Tải file nghe MP3 Câu #${cqIdx + 1}`}
                            </span>
                            <span className="text-[11px] text-[#6B7280] block">
                              Chọn file âm thanh phát 4 câu mô tả A, B, C, D
                            </span>
                          </div>
                          <input
                            type="file"
                            accept="audio/mpeg,audio/wav,audio/x-wav,audio/mp4,.mp3,.wav,.m4a"
                            className="hidden"
                            disabled={uploadingKey === `${activePartIndex}-${cqIdx}-audio`}
                            onChange={(e) => handleFileUpload(e, activePartIndex, cqIdx, 'audio')}
                          />
                        </label>
                      )}
                    </div>
                  </div>

                  {/* CỘT PHẢI: TRẮC NGHIỆM & TRANSCRIPT & GIẢI THÍCH (7/12) */}
                  <div className="lg:col-span-7 space-y-4 bg-[#F8FAFC] p-4 rounded-[2px] border border-[#D1D5DB]">
                    {/* 1. KHU VỰC CHỌN ĐÁP ÁN ĐÚNG */}
                    <div className="flex items-center justify-between flex-wrap gap-2 pb-3 border-b border-[#D1D5DB]">
                      <div>
                        <label className="text-xs font-semibold text-[#111827] flex items-center gap-1.5">
                          <CheckCircle2 size={15} className="text-[#1D4ED8]" />
                          <span>Đáp án đúng câu #{cqIdx + 1}:</span>
                        </label>
                        <span className="text-[11px] text-[#6B7280] block mt-0.5">
                          Chọn 1 trong 4 phương án cố định (A, B, C, D)
                        </span>
                      </div>

                      <div className="inline-flex p-1 rounded-[2px] bg-white border border-[#D1D5DB] gap-1">
                        {['A', 'B', 'C', 'D'].map((opt) => {
                          const isSelected = (q.correctAnswer || 'A') === opt;
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => {
                                handleUpdateQuestionField(activePartIndex, cqIdx, 0, {
                                  correctAnswer: opt,
                                  optionA: '(A)',
                                  optionB: '(B)',
                                  optionC: '(C)',
                                  optionD: '(D)',
                                });
                              }}
                              className={`w-10 h-8 rounded-[2px] font-semibold text-xs transition-all flex items-center justify-center gap-1 cursor-pointer border ${isSelected
                                ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                                : 'bg-white text-[#374151] hover:bg-[#F8FAFC] border-transparent'
                                }`}
                              title={`Chọn (${opt}) làm đáp án đúng`}
                            >
                              <span>{opt}</span>
                              {isSelected && <Check size={12} strokeWidth={2.5} />}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* 2. KHU VỰC LỜI THOẠI ÂM THANH (AUDIO TRANSCRIPT) */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-semibold text-[#111827] flex items-center gap-1.5">
                          <FileText size={14} className="text-[#1D4ED8]" />
                          <span>Lời thoại âm thanh (Audio Transcript)</span>
                        </label>

                        <button
                          type="button"
                          onClick={() => {
                            const template = `(A) \n(B) \n(C) \n(D) `;
                            handleUpdateContextField(
                              activePartIndex,
                              cqIdx,
                              'transcript',
                              cq.transcript ? `${cq.transcript}\n${template}` : template
                            );
                          }}
                          className="text-xs font-semibold text-[#111827] hover:text-[#1D4ED8] bg-white hover:bg-[#EFF6FF] px-2.5 py-1 rounded-[2px] border border-[#D1D5DB] transition-all inline-flex items-center gap-1"
                          title="Chèn mẫu 4 dòng (A), (B), (C), (D) vào ô lời thoại"
                        >
                          Chèn mẫu
                        </button>
                      </div>

                      <textarea
                        rows={4}
                        placeholder={`Nhập transcript 4 câu mô tả nghe được trong audio của câu này theo mẫu ví dụ dưới đây:\n(A) The woman is carrying a tray of food.\n(B) The woman is wearing a jacket.\n(C) The woman is tying up her hair.\n(D) The woman is removing her hat.`}
                        value={cq.transcript || ''}
                        onChange={(e) =>
                          handleUpdateContextField(activePartIndex, cqIdx, 'transcript', e.target.value)
                        }
                        className="w-full p-3 rounded-[2px] border border-[#D1D5DB] text-xs bg-white outline-none focus:border-[#1D4ED8] leading-relaxed text-[#111827]"
                      />
                    </div>

                    {/* 3. KHU VỰC GIẢI THÍCH CHI TIẾT & DỊCH NGHĨA TIẾNG VIỆT */}
                    <div className="space-y-2 pt-2 border-t border-[#D1D5DB]">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-semibold text-[#111827] flex items-center gap-1.5">
                          <BookOpen size={14} className="text-[#1D4ED8]" />
                          <span>Giải thích chi tiết và Dịch nghĩa tiếng Việt</span>
                        </label>

                        <button
                          type="button"
                          onClick={() => {
                            const template = `Dịch nghĩa các phương án:\n(A) \n(B) \n(C) \n(D) \n-> Giải thích: `;
                            handleUpdateQuestionField(
                              activePartIndex,
                              cqIdx,
                              0,
                              'explanation',
                              q.explanation ? `${q.explanation}\n${template}` : template
                            );
                          }}
                          className="text-xs font-semibold text-[#111827] hover:text-[#1D4ED8] bg-white hover:bg-[#EFF6FF] px-2.5 py-1 rounded-[2px] border border-[#D1D5DB] transition-all inline-flex items-center gap-1"
                        >
                          Chèn mẫu dịch
                        </button>
                      </div>

                      <textarea
                        rows={3}
                        placeholder="Dịch nghĩa tiếng Việt, phân tích vì sao chọn đáp án này, các từ vựng trọng tâm trong bức tranh..."
                        value={q.explanation || ''}
                        onChange={(e) =>
                          handleUpdateQuestionField(
                            activePartIndex,
                            cqIdx,
                            0,
                            'explanation',
                            e.target.value
                          )
                        }
                        className="w-full p-3 rounded-[2px] border border-[#D1D5DB] text-xs bg-white outline-none focus:border-[#1D4ED8] leading-relaxed text-[#111827]"
                      />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Nút thêm câu nếu chưa đủ 6 câu */}
        {activePart.contextQuestions.length < 6 && (
          <div className="p-4 rounded-[2px] border border-[#D1D5DB] bg-[#F8FAFC] flex items-center justify-between flex-wrap gap-3">
            <span className="text-xs font-semibold text-[#111827]">
              Part 1 hiện có {activePart.contextQuestions.length} / 6 câu.
            </span>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => handleAddContextQuestion(activePartIndex)}
                className="btn btn-primary btn-sm text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Plus size={14} /> Thêm câu #{activePart.contextQuestions.length + 1}
              </button>
              <button
                type="button"
                onClick={handleResetPart1To6}
                className="btn btn-outline btn-sm text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <RotateCcw size={14} /> Tạo đủ 6 câu Part 1
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  // ==============================================================================
  // GIAO DIỆN CHUYÊN BIỆT CHO PART 2: 25 CÂU HỎI PHẢN HỒI (CÂU 7 - 31) CHUẨN ETS
  // ==============================================================================
  const renderPart2QuestionsBuilder = () => {
    return (
      <div className="space-y-5">
        {/* Quick Nav Jump Pills (Câu 7 đến Câu 31) */}
        <div className="part-studio-banner rounded-[2px] p-3.5 space-y-2">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <span className="text-xs font-semibold text-[#374151]">
              Chuyển nhanh đến câu hỏi Part 2 (Câu 07 – 31 · 3 lựa chọn A, B, C):
            </span>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {activePart.contextQuestions.map((cq, idx) => {
              const q = cq.questions?.[0];
              const qNum = idx + 7;
              const isComplete = Boolean(cq.audioUrl && q?.correctAnswer);
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    const el = document.getElementById(`p2-card-${idx}`);
                    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  }}
                  className={`px-2.5 py-1 rounded-[2px] text-xs font-semibold transition-all inline-flex items-center gap-1 border ${isComplete
                    ? 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE] hover:bg-[#DBEAFE]'
                    : 'bg-white text-[#374151] border-[#D1D5DB] hover:bg-[#F8FAFC]'
                    }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${isComplete ? 'bg-[#1D4ED8]' : 'bg-[#9CA3AF]'
                      }`}
                  />
                  <span>Câu {qNum}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Danh sách 25 Cards Câu Hỏi Part 2 */}
        <div className="space-y-4">
          {activePart.contextQuestions.map((cq, cqIdx) => {
            const q = cq.questions?.[0] || {
              questionContent: 'Mark your answer on your answer sheet.',
              optionA: '(A)',
              optionB: '(B)',
              optionC: '(C)',
              optionD: '',
              correctAnswer: 'A',
              explanation: '',
            };

            const qNum = cqIdx + 7;
            const hasAudio = Boolean(cq.audioUrl);
            const hasTranscript = Boolean(cq.transcript?.trim());
            const audioKey = `p2-${cqIdx}-audio`;
            const showAudioInput = showUrlInputs[audioKey];

            return (
              <div
                key={cqIdx}
                id={`p2-card-${cqIdx}`}
                className="bg-white rounded-[2px] border border-[#D1D5DB] p-5 space-y-4 relative"
              >
                {/* Header Card */}
                <div className="flex items-center justify-between pb-3 border-b border-[#E5E7EB] flex-wrap gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE] font-semibold text-xs px-3 py-1 rounded-[2px] flex items-center gap-1">
                      <span>Câu {String(qNum).padStart(2, '0')}</span>
                    </div>
                    <div>
                      <span className="text-sm font-semibold text-[#111111] block">
                        Hỏi và Đáp (Question - Response) #{qNum}
                      </span>
                      <span className="text-xs text-[#6B7280]">
                        1 Audio MP3 riêng lẻ · 3 lựa chọn (A, B, C)
                      </span>
                    </div>
                  </div>

                  {/* Status Badges */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`text-xs font-semibold px-2.5 py-0.5 rounded-[2px] border transition-all ${hasAudio
                        ? 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]'
                        : 'bg-[#F8FAFC] text-[#6B7280] border-[#D1D5DB]'
                        }`}
                    >
                      {hasAudio
                        ? (hasTranscript ? 'Đủ audio và lời thoại' : 'Đã có audio')
                        : 'Chưa có audio'}
                    </span>
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-[2px] bg-[#111827] text-white border border-[#111827]">
                      Đáp án: {q.correctAnswer || 'A'}
                    </span>

                    {activePart.contextQuestions.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveContextQuestion(activePartIndex, cqIdx)}
                        className="text-[#6B7280] hover:text-[#B91C1C] p-1 rounded-[2px] hover:bg-[#FEF2F2] transition-all ml-1"
                        title="Xóa câu hỏi này"
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                </div>

                {/* Hàng 1: Audio & Bộ Chọn Đáp Án Đúng (A, B, C) */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center bg-[#F8FAFC] p-4 rounded-[2px] border border-[#D1D5DB]">
                  {/* Cột Trái: Trình Tải & Phát Audio (7/12) */}
                  <div className="lg:col-span-7 space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-[#111827] flex items-center gap-1.5">
                        <Volume2 size={14} className="text-[#1D4ED8]" />
                        <span>File Audio Câu #{qNum} (MP3 riêng lẻ)</span>
                        <span className="text-[11px] text-[#1D4ED8] font-semibold bg-[#EFF6FF] border border-[#BFDBFE] px-1.5 py-0.5 rounded-[2px]">
                          Bắt buộc
                        </span>
                      </label>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => toggleShowUrl(audioKey)}
                          className="text-xs font-semibold text-[#4B5563] hover:text-[#1D4ED8] inline-flex items-center gap-1"
                        >
                          <Link2 size={12} />
                          {showAudioInput ? 'Ẩn URL' : 'Dán URL MP3'}
                        </button>

                        <label
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-[2px] text-xs font-semibold cursor-pointer transition-all border ${uploadingKey === `${activePartIndex}-${cqIdx}-audio`
                            ? 'bg-[#E5E7EB] text-[#6B7280] border-[#D1D5DB]'
                            : 'bg-[#1D4ED8] hover:bg-[#1E40AF] text-white border-[#1D4ED8]'
                            }`}
                        >
                          <UploadCloud size={13} />
                          <span>{uploadingKey === `${activePartIndex}-${cqIdx}-audio` ? 'Đang tải...' : 'Tải MP3 từ máy'}</span>
                          <input
                            type="file"
                            accept="audio/mpeg,audio/wav,audio/x-wav,audio/mp4,.mp3,.wav,.m4a"
                            className="hidden"
                            disabled={uploadingKey === `${activePartIndex}-${cqIdx}-audio`}
                            onChange={(e) => handleFileUpload(e, activePartIndex, cqIdx, 'audio')}
                          />
                        </label>
                      </div>
                    </div>

                    {showAudioInput && (
                      <div>
                        <input
                          type="text"
                          placeholder="https://... dán link mp3 trực tiếp vào đây..."
                          value={cq.audioUrl || ''}
                          onChange={(e) =>
                            handleUpdateContextField(activePartIndex, cqIdx, 'audioUrl', e.target.value)
                          }
                          className="w-full px-3 py-1.5 rounded-[2px] border border-[#D1D5DB] text-xs bg-white outline-none focus:border-[#1D4ED8] text-[#111827] font-mono"
                        />
                      </div>
                    )}

                    {cq.audioUrl ? (
                      <div className="flex items-center gap-2 pt-1">
                        <audio src={cq.audioUrl} controls className="w-full h-8 rounded-[2px]" />
                        <button
                          type="button"
                          onClick={() => handleUpdateContextField(activePartIndex, cqIdx, 'audioUrl', '')}
                          className="text-[#6B7280] hover:text-[#B91C1C] p-1"
                          title="Xóa audio"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs text-[#6B7280] block">
                        Chưa có file nghe MP3 cho câu #{qNum}. Hãy tải file từ máy hoặc dán URL.
                      </span>
                    )}
                  </div>

                  {/* Cột Phải: Bộ Chọn Đáp Án Đúng Chuẩn 3 Lựa Chọn (5/12) */}
                  <div className="lg:col-span-5 flex flex-col justify-center items-start lg:items-end border-t lg:border-t-0 lg:border-l border-[#D1D5DB] pt-3 lg:pt-0 lg:pl-5 space-y-1.5">
                    <label className="text-xs font-semibold text-[#111827] flex items-center gap-1.5">
                      <CheckCircle2 size={14} className="text-[#1D4ED8]" />
                      <span>Đáp án đúng:</span>
                    </label>
                    <span className="text-[11px] text-[#6B7280] block mb-1">
                      Part 2 chỉ có 3 phương án (A, B, C)
                    </span>

                    <div className="inline-flex p-1 rounded-[2px] bg-white border border-[#D1D5DB] gap-1">
                      {['A', 'B', 'C'].map((opt) => {
                        const isSelected = (q.correctAnswer || 'A') === opt;
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => {
                              handleUpdateQuestionField(activePartIndex, cqIdx, 0, {
                                correctAnswer: opt,
                                optionA: '(A)',
                                optionB: '(B)',
                                optionC: '(C)',
                                optionD: '',
                              });
                            }}
                            className={`w-11 h-8 rounded-[2px] font-semibold text-xs transition-all flex items-center justify-center gap-1 cursor-pointer border ${isSelected
                              ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                              : 'bg-white text-[#374151] hover:bg-[#F8FAFC] border-transparent'
                              }`}
                            title={`Chọn (${opt}) làm đáp án đúng cho câu #${qNum}`}
                          >
                            <span>{opt}</span>
                            {isSelected && <Check size={12} strokeWidth={2.5} />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Hàng 2: Transcript Âm Thanh & Giải Thích Chi Tiết (2 Cột) */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-1">
                  {/* Transcript Âm Thanh (6/12) */}
                  <div className="lg:col-span-6 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-[#111827] flex items-center gap-1.5">
                        <FileText size={13} className="text-[#1D4ED8]" />
                        <span>Lời thoại âm thanh (Transcript)</span>
                      </label>

                      <button
                        type="button"
                        onClick={() => {
                          const template = `Question: Where is the meeting room located?\n(A) At 10:00 A.M.\n(B) On the second floor, down the hall.\n(C) Yes, I attended it yesterday.`;
                          handleUpdateContextField(
                            activePartIndex,
                            cqIdx,
                            'transcript',
                            cq.transcript ? `${cq.transcript}\n${template}` : template
                          );
                        }}
                        className="text-xs font-semibold text-[#111827] hover:text-[#1D4ED8] bg-[#F8FAFC] hover:bg-[#EFF6FF] px-2.5 py-0.5 rounded-[2px] border border-[#D1D5DB] transition-all inline-flex items-center gap-1"
                      >
                        Chèn mẫu
                      </button>
                    </div>

                    <textarea
                      rows={3}
                      placeholder="Dán nội dung câu hỏi và các lựa chọn phản hồi trong audio (tùy chọn)..."
                      value={cq.transcript || ''}
                      onChange={(e) =>
                        handleUpdateContextField(activePartIndex, cqIdx, 'transcript', e.target.value)
                      }
                      className="w-full p-2.5 rounded-[2px] border border-[#D1D5DB] text-xs bg-white outline-none focus:border-[#1D4ED8] leading-relaxed text-[#111827]"
                    />
                  </div>

                  {/* Giải Thích & Dịch Nghĩa (6/12) */}
                  <div className="lg:col-span-6 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-[#111827] flex items-center gap-1.5">
                        <BookOpen size={13} className="text-[#1D4ED8]" />
                        <span>Giải thích chi tiết và Bẫy cần tránh</span>
                      </label>

                      <button
                        type="button"
                        onClick={() => {
                          const template = `Dịch nghĩa: \n-> Phân tích: Đáp án đúng là (${q.correctAnswer || 'A'}) vì...\n-> Bẫy: `;
                          handleUpdateQuestionField(
                            activePartIndex,
                            cqIdx,
                            0,
                            'explanation',
                            q.explanation ? `${q.explanation}\n${template}` : template
                          );
                        }}
                        className="text-xs font-semibold text-[#111827] hover:text-[#1D4ED8] bg-[#F8FAFC] hover:bg-[#EFF6FF] px-2.5 py-0.5 rounded-[2px] border border-[#D1D5DB] transition-all inline-flex items-center gap-1"
                      >
                        Chèn mẫu giải thích
                      </button>
                    </div>

                    <textarea
                      rows={3}
                      placeholder="Dịch nghĩa câu hỏi, phân tích vì sao chọn đáp án này, giải thích bẫy đồng âm / lặp từ..."
                      value={q.explanation || ''}
                      onChange={(e) =>
                        handleUpdateQuestionField(
                          activePartIndex,
                          cqIdx,
                          0,
                          'explanation',
                          e.target.value
                        )
                      }
                      className="w-full p-2.5 rounded-[2px] border border-[#D1D5DB] text-xs bg-white outline-none focus:border-[#1D4ED8] leading-relaxed text-[#111827]"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Nút thêm câu nếu chưa đủ 25 câu */}
        {activePart.contextQuestions.length < 25 && (
          <div className="p-4 rounded-[2px] border border-[#D1D5DB] bg-[#F8FAFC] flex items-center justify-between flex-wrap gap-3">
            <span className="text-xs font-semibold text-[#111827]">
              Part 2 hiện có {activePart.contextQuestions.length} / 25 câu.
            </span>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => handleAddContextQuestion(activePartIndex)}
                className="btn btn-primary btn-sm text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Plus size={14} /> Thêm câu #{activePart.contextQuestions.length + 7}
              </button>
              <button
                type="button"
                onClick={handleResetPart2To25}
                className="btn btn-outline btn-sm text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <RotateCcw size={14} /> Tạo đủ 25 câu Part 2
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  // ==============================================================================
  // GIAO DIỆN CHUYÊN BIỆT CHO PART 3: 13 ĐOẠN HỘI THOẠI (CÂU 32 - 70) CHUẨN ETS
  // ==============================================================================
  const renderPart3QuestionsBuilder = () => {
    return (
      <div className="space-y-5">
        {/* Quick Nav Jump Pills (Đoạn 1 đến Đoạn 13) */}
        <div className="part-studio-banner rounded-[2px] p-3.5 space-y-2">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <span className="text-xs font-semibold text-[#374151]">
              Chuyển nhanh đến đoạn hội thoại Part 3 (13 đoạn · Câu 32 – 70):
            </span>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {activePart.contextQuestions.map((cq, idx) => {
              const startQ = 32 + idx * 3;
              const endQ = startQ + 2;
              const isComplete = Boolean(
                cq.audioUrl &&
                cq.questions?.length >= 3 &&
                cq.questions.every((q) => q.questionContent && q.correctAnswer)
              );
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    const el = document.getElementById(`p3-card-${idx}`);
                    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  }}
                  className={`px-2.5 py-1 rounded-[2px] text-xs font-semibold transition-all inline-flex items-center gap-1 border ${isComplete
                    ? 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE] hover:bg-[#DBEAFE]'
                    : 'bg-white text-[#374151] border-[#D1D5DB] hover:bg-[#F8FAFC]'
                    }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${isComplete ? 'bg-[#1D4ED8]' : 'bg-[#9CA3AF]'
                      }`}
                  />
                  <span>Đoạn {idx + 1} ({startQ}-{endQ})</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Danh sách 13 Đoạn Hội Thoại Part 3 */}
        <div className="space-y-5">
          {activePart.contextQuestions.map((cq, cqIdx) => {
            const startQ = 32 + cqIdx * 3;
            const endQ = startQ + 2;
            const hasAudio = Boolean(cq.audioUrl);
            const hasImage = Boolean(cq.imageUrl);
            const hasTranscript = Boolean(cq.transcript?.trim());
            const hasTranslation = Boolean((cq.translation || cq.transcriptTranslation)?.trim());

            const audioKey = `p3-${cqIdx}-audio`;
            const imageKey = `p3-${cqIdx}-image`;
            const showAudioInput = showUrlInputs[audioKey];
            const showImageInput = showUrlInputs[imageKey];

            return (
              <div
                key={cqIdx}
                id={`p3-card-${cqIdx}`}
                className="bg-white rounded-[2px] border border-[#D1D5DB] p-5 space-y-5 relative"
              >
                {/* Header Đoạn Hội Thoại */}
                <div className="flex items-center justify-between pb-3.5 border-b border-[#E5E7EB] flex-wrap gap-2">
                  <div className="flex items-center gap-3">
                    <div className="bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE] font-semibold text-xs px-3 py-1 rounded-[2px] flex items-center gap-1.5">
                      <span>Đoạn {String(cqIdx + 1).padStart(2, '0')}</span>
                    </div>
                    <div>
                      <span className="text-sm font-semibold text-[#111111] block">
                        Đoạn hội thoại ngắn #{cqIdx + 1} · Câu {startQ} – {endQ}
                      </span>
                      <span className="text-xs text-[#6B7280]">
                        1 File Audio chung cho cả 3 câu · Có thể đính kèm ảnh biểu đồ/lịch trình
                      </span>
                    </div>
                  </div>

                  {/* Status Badges */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`text-xs font-semibold px-2.5 py-0.5 rounded-[2px] border transition-all ${hasAudio
                        ? 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]'
                        : 'bg-[#F8FAFC] text-[#6B7280] border-[#D1D5DB]'
                        }`}
                    >
                      {hasAudio
                        ? (hasTranscript ? 'Đủ audio và lời thoại' : 'Đã có audio')
                        : 'Chưa có audio'}
                    </span>
                    {hasImage && (
                      <span className="text-xs font-semibold px-2.5 py-0.5 rounded-[2px] border bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]">
                        Kèm biểu đồ
                      </span>
                    )}
                    {hasTranslation && (
                      <span className="text-xs font-semibold px-2.5 py-0.5 rounded-[2px] border bg-[#F8FAFC] text-[#374151] border-[#D1D5DB]">
                        Có bản dịch
                      </span>
                    )}

                    {activePart.contextQuestions.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveContextQuestion(activePartIndex, cqIdx)}
                        className="text-[#6B7280] hover:text-[#B91C1C] p-1.5 rounded-[2px] hover:bg-[#FEF2F2] transition-all ml-1"
                        title="Xóa bài nghe này"
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                </div>

                {/* KHỐI 1: NGỮ CẢNH BÀI NGHE (AUDIO + ẢNH GRAPHIC TÙY CHỌN + TRANSCRIPT) */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 bg-[#F8FAFC] p-4 rounded-[2px] border border-[#D1D5DB]">
                  {/* Media (Audio & Graphic Image) (6/12) */}
                  <div className="lg:col-span-6 space-y-4">
                    {/* File Audio Chung */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-semibold text-[#111827] flex items-center gap-1.5">
                          <Volume2 size={14} className="text-[#1D4ED8]" />
                          <span>Audio phát chung cho 3 câu ({startQ} – {endQ})</span>
                          <span className="text-[11px] text-[#1D4ED8] font-semibold bg-[#EFF6FF] border border-[#BFDBFE] px-1.5 py-0.5 rounded-[2px]">
                            Bắt buộc
                          </span>
                        </label>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => toggleShowUrl(audioKey)}
                            className="text-xs font-semibold text-[#4B5563] hover:text-[#1D4ED8] inline-flex items-center gap-1"
                          >
                            <Link2 size={12} />
                            {showAudioInput ? 'Ẩn URL' : 'Dán URL MP3'}
                          </button>

                          <label
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-[2px] text-xs font-semibold cursor-pointer transition-all border ${uploadingKey === `${activePartIndex}-${cqIdx}-audio`
                              ? 'bg-[#E5E7EB] text-[#6B7280] border-[#D1D5DB]'
                              : 'bg-[#1D4ED8] hover:bg-[#1E40AF] text-white border-[#1D4ED8]'
                              }`}
                          >
                            <UploadCloud size={13} />
                            <span>{uploadingKey === `${activePartIndex}-${cqIdx}-audio` ? 'Đang tải...' : 'Tải MP3 từ máy'}</span>
                            <input
                              type="file"
                              accept="audio/mpeg,audio/wav,audio/x-wav,audio/mp4,.mp3,.wav,.m4a"
                              className="hidden"
                              disabled={uploadingKey === `${activePartIndex}-${cqIdx}-audio`}
                              onChange={(e) => handleFileUpload(e, activePartIndex, cqIdx, 'audio')}
                            />
                          </label>
                        </div>
                      </div>

                      {showAudioInput && (
                        <input
                          type="text"
                          placeholder="https://... dán link mp3 của đoạn hội thoại vào đây..."
                          value={cq.audioUrl || ''}
                          onChange={(e) =>
                            handleUpdateContextField(activePartIndex, cqIdx, 'audioUrl', e.target.value)
                          }
                          className="w-full px-3 py-1.5 rounded-[2px] border border-[#D1D5DB] text-xs bg-white outline-none focus:border-[#1D4ED8] font-mono"
                        />
                      )}

                      {cq.audioUrl ? (
                        <div className="flex items-center gap-2">
                          <audio src={cq.audioUrl} controls className="w-full h-8 rounded-[2px]" />
                          <button
                            type="button"
                            onClick={() => handleUpdateContextField(activePartIndex, cqIdx, 'audioUrl', '')}
                            className="text-[#6B7280] hover:text-[#B91C1C] p-1"
                            title="Xóa audio"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-[#6B7280] block">
                          Chưa có audio. Cụm 3 câu hỏi này dùng chung 1 file audio hội thoại.
                        </span>
                      )}
                    </div>

                    {/* Hình Ảnh Graphic (Tùy Chọn) */}
                    <div className="space-y-2 pt-2 border-t border-[#D1D5DB]">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-semibold text-[#111827] flex items-center gap-1.5">
                          <ImageIcon size={14} className="text-[#1D4ED8]" />
                          <span>Hình ảnh biểu đồ / Lịch trình (Graphic · Tùy chọn)</span>
                        </label>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => toggleShowUrl(imageKey)}
                            className="text-xs font-semibold text-[#4B5563] hover:text-[#1D4ED8] inline-flex items-center gap-1"
                          >
                            <Link2 size={12} />
                            {showImageInput ? 'Ẩn URL' : 'Dán URL ảnh'}
                          </button>

                          <label
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[2px] text-xs font-semibold cursor-pointer transition-all border ${uploadingKey === `${activePartIndex}-${cqIdx}-image`
                              ? 'bg-[#E5E7EB] text-[#6B7280] border-[#D1D5DB]'
                              : 'bg-white hover:bg-[#F8FAFC] text-[#111827] border-[#D1D5DB] hover:border-[#1D4ED8]'
                              }`}
                          >
                            <UploadCloud size={13} className="text-[#1D4ED8]" />
                            <span>{uploadingKey === `${activePartIndex}-${cqIdx}-image` ? 'Đang tải...' : 'Tải ảnh graphic'}</span>
                            <input
                              type="file"
                              accept="image/jpeg,image/png,.jpg,.jpeg,.png"
                              className="hidden"
                              disabled={uploadingKey === `${activePartIndex}-${cqIdx}-image`}
                              onChange={(e) => handleFileUpload(e, activePartIndex, cqIdx, 'image')}
                            />
                          </label>
                        </div>
                      </div>

                      {showImageInput && (
                        <input
                          type="text"
                          placeholder="https://... dán link ảnh graphic nếu có..."
                          value={cq.imageUrl || ''}
                          onChange={(e) =>
                            handleUpdateContextField(activePartIndex, cqIdx, 'imageUrl', e.target.value)
                          }
                          className="w-full px-3 py-1.5 rounded-[2px] border border-[#D1D5DB] text-xs bg-white outline-none focus:border-[#1D4ED8] font-mono"
                        />
                      )}

                      {cq.imageUrl ? (
                        <div className="relative rounded-[2px] border border-[#D1D5DB] bg-white p-2 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <img
                              src={cq.imageUrl}
                              alt="Graphic"
                              className="w-16 h-16 object-contain rounded-[2px] border border-[#D1D5DB] bg-[#F8FAFC] cursor-pointer"
                              onClick={() => setPreviewImageModalUrl(cq.imageUrl)}
                            />
                            <div>
                              <span className="text-xs font-semibold text-[#111827] block">
                                Đã đính kèm ảnh Graphic
                              </span>
                              <button
                                type="button"
                                onClick={() => setPreviewImageModalUrl(cq.imageUrl)}
                                className="text-xs text-[#1D4ED8] hover:underline inline-flex items-center gap-1 font-semibold mt-0.5"
                              >
                                <ZoomIn size={12} /> Xem phóng to ảnh gốc
                              </button>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleUpdateContextField(activePartIndex, cqIdx, 'imageUrl', '')}
                            className="p-1.5 rounded-[2px] text-[#6B7280] hover:text-[#B91C1C] hover:bg-[#FEF2F2]"
                            title="Xóa ảnh này (nếu đoạn thoại không có biểu đồ)"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-[#6B7280] block">
                          Đoạn thoại này chưa đính kèm ảnh biểu đồ ("Look at the graphic").
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Transcript Âm Thanh Của Toàn Bộ Đoạn Hội Thoại (6/12) */}
                  <div className="lg:col-span-6 space-y-4">
                    {/* 1. Transcript Tiếng Anh */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-semibold text-[#111827] flex items-center gap-1.5">
                          <FileText size={14} className="text-[#1D4ED8]" />
                          <span>Lời thoại tiếng Anh (Audio Transcript)</span>
                        </label>

                        <button
                          type="button"
                          onClick={() => {
                            const template = `Man: Good morning, Sarah. Did you get a chance to look at the budget proposal for next quarter?\nWoman: Yes, Mark. I reviewed it, but I noticed that travel expenses are much higher than usual.\nMan: That's because our sales team needs to visit clients in Europe next month.\nWoman: I see. In that case, let's schedule a meeting with the department director to approve it.`;
                            handleUpdateContextField(
                              activePartIndex,
                              cqIdx,
                              'transcript',
                              cq.transcript ? `${cq.transcript}\n\n${template}` : template
                            );
                          }}
                          className="text-xs font-semibold text-[#111827] hover:text-[#1D4ED8] bg-white hover:bg-[#EFF6FF] px-2.5 py-0.5 rounded-[2px] border border-[#D1D5DB] transition-all inline-flex items-center gap-1"
                        >
                          Chèn mẫu hội thoại
                        </button>
                      </div>

                      <textarea
                        rows={4}
                        placeholder="Dán toàn bộ lời thoại đối thoại tiếng Anh trong audio này..."
                        value={cq.transcript || ''}
                        onChange={(e) =>
                          handleUpdateContextField(activePartIndex, cqIdx, 'transcript', e.target.value)
                        }
                        className="w-full p-2.5 rounded-[2px] border border-[#D1D5DB] text-xs bg-white outline-none focus:border-[#1D4ED8] leading-relaxed text-[#111827]"
                      />
                    </div>

                    {/* 2. Bản dịch tiếng Việt */}
                    <div className="space-y-1.5 pt-2 border-t border-[#D1D5DB]">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-semibold text-[#111827] flex items-center gap-1.5">
                          <Languages size={14} className="text-[#1D4ED8]" />
                          <span>Bản dịch tiếng Việt (Vietnamese Translation)</span>
                        </label>

                        <button
                          type="button"
                          onClick={() => {
                            const transTemplate = `Nam: Chào buổi sáng, Sarah. Cô đã có dịp xem qua bản dự thảo ngân sách cho quý tới chưa?\nNữ: Vâng, Mark. Tôi đã xem rồi, nhưng tôi nhận thấy chi phí công tác cao hơn nhiều so với bình thường.\nNam: Đó là vì đội ngũ bán hàng của chúng ta cần đi gặp khách hàng ở Châu Âu vào tháng tới.\nNữ: Tôi hiểu rồi. Trong trường hợp đó, chúng ta hãy sắp xếp một cuộc họp với giám đốc bộ phận để phê duyệt nó nhé.`;
                            const curTrans = cq.translation || cq.transcriptTranslation || '';
                            const newTrans = curTrans ? `${curTrans}\n\n${transTemplate}` : transTemplate;
                            handleUpdateContextField(activePartIndex, cqIdx, 'translation', newTrans);
                          }}
                          className="text-xs font-semibold text-[#111827] hover:text-[#1D4ED8] bg-white hover:bg-[#EFF6FF] px-2.5 py-0.5 rounded-[2px] border border-[#D1D5DB] transition-all inline-flex items-center gap-1"
                        >
                          Chèn mẫu dịch
                        </button>
                      </div>

                      <textarea
                        rows={4}
                        placeholder="Dán bản dịch tiếng Việt của đoạn hội thoại vào đây (học viên sẽ xem được sau khi nộp bài)..."
                        value={cq.translation || cq.transcriptTranslation || ''}
                        onChange={(e) =>
                          handleUpdateContextField(activePartIndex, cqIdx, 'translation', e.target.value)
                        }
                        className="w-full p-2.5 rounded-[2px] border border-[#D1D5DB] text-xs bg-white outline-none focus:border-[#1D4ED8] leading-relaxed text-[#111827]"
                      />
                    </div>
                  </div>
                </div>

                {/* KHỐI 2: CỤM ĐÚNG 3 CÂU HỎI TRẮC NGHIỆM */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-2">
                    <span className="text-xs font-semibold text-[#111111] flex items-center gap-2">
                      <Layers size={14} className="text-[#1D4ED8]" />
                      <span>3 câu hỏi trắc nghiệm của Đoạn #{cqIdx + 1} (Câu {startQ} – {endQ})</span>
                    </span>

                    {cq.questions.length < 3 && (
                      <button
                        type="button"
                        onClick={() => handleAddQuestion(activePartIndex, cqIdx)}
                        className="text-xs font-semibold text-[#1D4ED8] hover:underline inline-flex items-center gap-1"
                      >
                        <Plus size={13} /> Thêm câu hỏi
                      </button>
                    )}
                  </div>

                  <div className="space-y-4">
                    {cq.questions.map((q, qIdx) => {
                      const itemQNum = startQ + qIdx;
                      return (
                        <div
                          key={qIdx}
                          className="bg-[#F8FAFC] rounded-[2px] border border-[#D1D5DB] p-4 space-y-3"
                        >
                          {/* Dòng 1: Tiêu đề câu hỏi & Nội dung câu hỏi */}
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-semibold text-[#1D4ED8] bg-[#EFF6FF] px-2.5 py-0.5 rounded-[2px] border border-[#BFDBFE]">
                                Câu #{itemQNum}
                              </span>

                              {cq.questions.length > 3 && (
                                <button
                                  type="button"
                                  onClick={() => handleRemoveQuestion(activePartIndex, cqIdx, qIdx)}
                                  className="text-xs text-[#B91C1C] hover:text-[#991B1B]"
                                  title="Xóa câu này"
                                >
                                  <Trash2 size={13} />
                                </button>
                              )}
                            </div>

                            <input
                              type="text"
                              placeholder={`Nhập nội dung câu hỏi #${itemQNum} (ví dụ: Where does the conversation take place?)...`}
                              value={q.questionContent || ''}
                              onChange={(e) =>
                                handleUpdateQuestionField(
                                  activePartIndex,
                                  cqIdx,
                                  qIdx,
                                  'questionContent',
                                  e.target.value
                                )
                              }
                              className="w-full px-3 py-2 rounded-[2px] border border-[#D1D5DB] text-xs font-semibold text-[#111111] bg-white outline-none focus:border-[#1D4ED8]"
                            />
                          </div>

                          {/* Dòng 2: 4 Đáp án A, B, C, D (Grid 2 cột) */}
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                            {['A', 'B', 'C', 'D'].map((optKey) => (
                              <div key={optKey} className="flex items-center gap-2">
                                <span className="w-5 font-semibold text-[#374151] text-center">
                                  ({optKey})
                                </span>
                                <input
                                  type="text"
                                  placeholder={`Nội dung lựa chọn (${optKey})`}
                                  value={q[`option${optKey}`] || ''}
                                  onChange={(e) =>
                                    handleUpdateQuestionField(
                                      activePartIndex,
                                      cqIdx,
                                      qIdx,
                                      `option${optKey}`,
                                      e.target.value
                                    )
                                  }
                                  className="flex-1 px-3 py-1.5 rounded-[2px] border border-[#D1D5DB] bg-white text-xs outline-none focus:border-[#1D4ED8]"
                                />
                              </div>
                            ))}
                          </div>

                          {/* Dòng 3: Chọn Đáp Án Đúng & Giải Thích Cho Câu Này */}
                          <div className="flex items-center justify-between flex-wrap gap-3 pt-2 border-t border-[#D1D5DB]">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-semibold text-[#374151]">Đáp án đúng:</span>
                              <div className="inline-flex p-0.5 rounded-[2px] bg-white border border-[#D1D5DB] gap-1">
                                {['A', 'B', 'C', 'D'].map((opt) => {
                                  const isSelected = (q.correctAnswer || 'A') === opt;
                                  return (
                                    <button
                                      key={opt}
                                      type="button"
                                      onClick={() =>
                                        handleUpdateQuestionField(
                                          activePartIndex,
                                          cqIdx,
                                          qIdx,
                                          'correctAnswer',
                                          opt
                                        )
                                      }
                                      className={`w-8 h-7 rounded-[2px] font-semibold text-xs transition-all flex items-center justify-center cursor-pointer ${isSelected
                                        ? 'bg-[#1D4ED8] text-white'
                                        : 'bg-white text-[#374151] hover:bg-[#F8FAFC]'
                                        }`}
                                    >
                                      {opt}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            <div className="flex-1 min-w-[260px]">
                              <input
                                type="text"
                                placeholder={`Giải thích / Dịch nghĩa vì sao chọn (${q.correctAnswer || 'A'})...`}
                                value={q.explanation || ''}
                                onChange={(e) =>
                                  handleUpdateQuestionField(
                                    activePartIndex,
                                    cqIdx,
                                    qIdx,
                                    'explanation',
                                    e.target.value
                                  )
                                }
                                className="w-full px-3 py-1.5 rounded-[2px] border border-[#D1D5DB] bg-white text-xs outline-none focus:border-[#1D4ED8]"
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Nút thêm bài nghe nếu chưa đủ 13 bài */}
        {activePart.contextQuestions.length < 13 && (
          <div className="p-4 rounded-[2px] border border-[#D1D5DB] bg-[#F8FAFC] flex items-center justify-between flex-wrap gap-3">
            <span className="text-xs font-semibold text-[#111827]">
              Part 3 hiện có {activePart.contextQuestions.length} / 13 đoạn hội thoại (39 câu).
            </span>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => handleAddContextQuestion(activePartIndex)}
                className="btn btn-primary btn-sm text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Plus size={14} /> Thêm đoạn #{activePart.contextQuestions.length + 1}
              </button>
              <button
                type="button"
                onClick={handleResetPart3To13}
                className="btn btn-outline btn-sm text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <RotateCcw size={14} /> Tạo đủ 13 đoạn Part 3
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  // ==============================================================================
  // GIAO DIỆN CHUYÊN BIỆT CHO PART 4: 10 BÀI NÓI CHUYỆN (CÂU 71 - 100) CHUẨN ETS
  // ==============================================================================
  const renderPart4QuestionsBuilder = () => {
    return (
      <div className="space-y-5">
        {/* Quick Nav Jump Pills (Bài 1 đến Bài 10) */}
        <div className="part-studio-banner rounded-[2px] p-3.5 space-y-2">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <span className="text-xs font-semibold text-[#374151]">
              Chuyển nhanh đến bài nói Part 4 (10 bài nói · Câu 71 – 100):
            </span>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {activePart.contextQuestions.map((cq, idx) => {
              const startQ = 71 + idx * 3;
              const endQ = startQ + 2;
              const isComplete = Boolean(
                cq.audioUrl &&
                cq.questions?.length >= 3 &&
                cq.questions.every((q) => q.questionContent && q.correctAnswer)
              );
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    const el = document.getElementById(`p4-card-${idx}`);
                    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  }}
                  className={`px-2.5 py-1 rounded-[2px] text-xs font-semibold transition-all inline-flex items-center gap-1 border ${isComplete
                    ? 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE] hover:bg-[#DBEAFE]'
                    : 'bg-white text-[#374151] border-[#D1D5DB] hover:bg-[#F8FAFC]'
                    }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${isComplete ? 'bg-[#1D4ED8]' : 'bg-[#9CA3AF]'
                      }`}
                  />
                  <span>Bài {idx + 1} ({startQ}-{endQ})</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Danh sách 10 Bài Nói Chuyện Part 4 */}
        <div className="space-y-5">
          {activePart.contextQuestions.map((cq, cqIdx) => {
            const startQ = 71 + cqIdx * 3;
            const endQ = startQ + 2;
            const hasAudio = Boolean(cq.audioUrl);
            const hasImage = Boolean(cq.imageUrl);
            const hasTranscript = Boolean(cq.transcript?.trim());
            const hasTranslation = Boolean((cq.translation || cq.transcriptTranslation)?.trim());

            const audioKey = `p4-${cqIdx}-audio`;
            const imageKey = `p4-${cqIdx}-image`;
            const showAudioInput = showUrlInputs[audioKey];
            const showImageInput = showUrlInputs[imageKey];

            return (
              <div
                key={cqIdx}
                id={`p4-card-${cqIdx}`}
                className="bg-white rounded-[2px] border border-[#D1D5DB] p-5 space-y-5 relative"
              >
                {/* Header Bài Nói Chuyện */}
                <div className="flex items-center justify-between pb-3.5 border-b border-[#E5E7EB] flex-wrap gap-2">
                  <div className="flex items-center gap-3">
                    <div className="bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE] font-semibold text-xs px-3 py-1 rounded-[2px] flex items-center gap-1.5">
                      <span>Bài {String(cqIdx + 1).padStart(2, '0')}</span>
                    </div>
                    <div>
                      <span className="text-sm font-semibold text-[#111111] block">
                        Bài nói chuyện ngắn #{cqIdx + 1} · Câu {startQ} – {endQ}
                      </span>
                      <span className="text-xs text-[#6B7280]">
                        1 File Audio độc thoại chung cho cả 3 câu · Có thể đính kèm ảnh sơ đồ/hóa đơn
                      </span>
                    </div>
                  </div>

                  {/* Status Badges */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`text-xs font-semibold px-2.5 py-0.5 rounded-[2px] border transition-all ${hasAudio
                        ? 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]'
                        : 'bg-[#F8FAFC] text-[#6B7280] border-[#D1D5DB]'
                        }`}
                    >
                      {hasAudio
                        ? (hasTranscript ? 'Đủ audio và lời thoại' : 'Đã có audio')
                        : 'Chưa có audio'}
                    </span>
                    {hasImage && (
                      <span className="text-xs font-semibold px-2.5 py-0.5 rounded-[2px] border bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]">
                        Kèm biểu đồ
                      </span>
                    )}
                    {hasTranslation && (
                      <span className="text-xs font-semibold px-2.5 py-0.5 rounded-[2px] border bg-[#F8FAFC] text-[#374151] border-[#D1D5DB]">
                        Có bản dịch
                      </span>
                    )}

                    {activePart.contextQuestions.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveContextQuestion(activePartIndex, cqIdx)}
                        className="text-[#6B7280] hover:text-[#B91C1C] p-1.5 rounded-[2px] hover:bg-[#FEF2F2] transition-all ml-1"
                        title="Xóa bài nói này"
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                </div>

                {/* KHỐI 1: NGỮ CẢNH BÀI NÓI (AUDIO + ẢNH GRAPHIC TÙY CHỌN + TRANSCRIPT) */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 bg-[#F8FAFC] p-4 rounded-[2px] border border-[#D1D5DB]">
                  {/* Media (Audio & Graphic Image) (6/12) */}
                  <div className="lg:col-span-6 space-y-4">
                    {/* File Audio Chung */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-semibold text-[#111827] flex items-center gap-1.5">
                          <Volume2 size={14} className="text-[#1D4ED8]" />
                          <span>Audio độc thoại cho 3 câu ({startQ} – {endQ})</span>
                          <span className="text-[11px] text-[#1D4ED8] font-semibold bg-[#EFF6FF] border border-[#BFDBFE] px-1.5 py-0.5 rounded-[2px]">
                            Bắt buộc
                          </span>
                        </label>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => toggleShowUrl(audioKey)}
                            className="text-xs font-semibold text-[#4B5563] hover:text-[#1D4ED8] inline-flex items-center gap-1"
                          >
                            <Link2 size={12} />
                            {showAudioInput ? 'Ẩn URL' : 'Dán URL MP3'}
                          </button>

                          <label
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-[2px] text-xs font-semibold cursor-pointer transition-all border ${uploadingKey === `${activePartIndex}-${cqIdx}-audio`
                              ? 'bg-[#E5E7EB] text-[#6B7280] border-[#D1D5DB]'
                              : 'bg-[#1D4ED8] hover:bg-[#1E40AF] text-white border-[#1D4ED8]'
                              }`}
                          >
                            <UploadCloud size={13} />
                            <span>{uploadingKey === `${activePartIndex}-${cqIdx}-audio` ? 'Đang tải...' : 'Tải MP3 từ máy'}</span>
                            <input
                              type="file"
                              accept="audio/mpeg,audio/wav,audio/x-wav,audio/mp4,.mp3,.wav,.m4a"
                              className="hidden"
                              disabled={uploadingKey === `${activePartIndex}-${cqIdx}-audio`}
                              onChange={(e) => handleFileUpload(e, activePartIndex, cqIdx, 'audio')}
                            />
                          </label>
                        </div>
                      </div>

                      {showAudioInput && (
                        <input
                          type="text"
                          placeholder="https://... dán link mp3 của bài nói chuyện vào đây..."
                          value={cq.audioUrl || ''}
                          onChange={(e) =>
                            handleUpdateContextField(activePartIndex, cqIdx, 'audioUrl', e.target.value)
                          }
                          className="w-full px-3 py-1.5 rounded-[2px] border border-[#D1D5DB] text-xs bg-white outline-none focus:border-[#1D4ED8] font-mono"
                        />
                      )}

                      {cq.audioUrl ? (
                        <div className="flex items-center gap-2">
                          <audio src={cq.audioUrl} controls className="w-full h-8 rounded-[2px]" />
                          <button
                            type="button"
                            onClick={() => handleUpdateContextField(activePartIndex, cqIdx, 'audioUrl', '')}
                            className="text-[#6B7280] hover:text-[#B91C1C] p-1"
                            title="Xóa audio"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-[#6B7280] block">
                          Chưa có audio. Cụm 3 câu hỏi này dùng chung 1 file audio bài nói.
                        </span>
                      )}
                    </div>

                    {/* Hình Ảnh Graphic (Tùy Chọn) */}
                    <div className="space-y-2 pt-2 border-t border-[#D1D5DB]">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-semibold text-[#111827] flex items-center gap-1.5">
                          <ImageIcon size={14} className="text-[#1D4ED8]" />
                          <span>Hình ảnh sơ đồ / Hóa đơn (Graphic · Tùy chọn)</span>
                        </label>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => toggleShowUrl(imageKey)}
                            className="text-xs font-semibold text-[#4B5563] hover:text-[#1D4ED8] inline-flex items-center gap-1"
                          >
                            <Link2 size={12} />
                            {showImageInput ? 'Ẩn URL' : 'Dán URL ảnh'}
                          </button>

                          <label
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[2px] text-xs font-semibold cursor-pointer transition-all border ${uploadingKey === `${activePartIndex}-${cqIdx}-image`
                              ? 'bg-[#E5E7EB] text-[#6B7280] border-[#D1D5DB]'
                              : 'bg-white hover:bg-[#F8FAFC] text-[#111827] border-[#D1D5DB] hover:border-[#1D4ED8]'
                              }`}
                          >
                            <UploadCloud size={13} className="text-[#1D4ED8]" />
                            <span>{uploadingKey === `${activePartIndex}-${cqIdx}-image` ? 'Đang tải...' : 'Tải ảnh graphic'}</span>
                            <input
                              type="file"
                              accept="image/jpeg,image/png,.jpg,.jpeg,.png"
                              className="hidden"
                              disabled={uploadingKey === `${activePartIndex}-${cqIdx}-image`}
                              onChange={(e) => handleFileUpload(e, activePartIndex, cqIdx, 'image')}
                            />
                          </label>
                        </div>
                      </div>

                      {showImageInput && (
                        <input
                          type="text"
                          placeholder="https://... dán link ảnh graphic nếu có..."
                          value={cq.imageUrl || ''}
                          onChange={(e) =>
                            handleUpdateContextField(activePartIndex, cqIdx, 'imageUrl', e.target.value)
                          }
                          className="w-full px-3 py-1.5 rounded-[2px] border border-[#D1D5DB] text-xs bg-white outline-none focus:border-[#1D4ED8] font-mono"
                        />
                      )}

                      {cq.imageUrl ? (
                        <div className="relative rounded-[2px] border border-[#D1D5DB] bg-white p-2 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <img
                              src={cq.imageUrl}
                              alt="Graphic"
                              className="w-16 h-16 object-contain rounded-[2px] border border-[#D1D5DB] bg-[#F8FAFC] cursor-pointer"
                              onClick={() => setPreviewImageModalUrl(cq.imageUrl)}
                            />
                            <div>
                              <span className="text-xs font-semibold text-[#111827] block">
                                Đã đính kèm ảnh Graphic
                              </span>
                              <button
                                type="button"
                                onClick={() => setPreviewImageModalUrl(cq.imageUrl)}
                                className="text-xs text-[#1D4ED8] hover:underline inline-flex items-center gap-1 font-semibold mt-0.5"
                              >
                                <ZoomIn size={12} /> Xem phóng to ảnh gốc
                              </button>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleUpdateContextField(activePartIndex, cqIdx, 'imageUrl', '')}
                            className="p-1.5 rounded-[2px] text-[#6B7280] hover:text-[#B91C1C] hover:bg-[#FEF2F2]"
                            title="Xóa ảnh này"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-[#6B7280] block">
                          Bài nói này chưa đính kèm ảnh bảng biểu ("Look at the graphic").
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Transcript Âm Thanh Của Toàn Bộ Bài Nói (6/12) */}
                  <div className="lg:col-span-6 space-y-4">
                    {/* 1. Transcript Tiếng Anh */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-semibold text-[#111827] flex items-center gap-1.5">
                          <FileText size={14} className="text-[#1D4ED8]" />
                          <span>Lời thoại tiếng Anh (Audio Transcript)</span>
                        </label>

                        <button
                          type="button"
                          onClick={() => {
                            const template = `Attention, all airline passengers on Flight 402 to Chicago. Due to severe thunderstorms in the Midwest, our departure has been delayed by approximately 45 minutes. We will begin boarding at Gate B12 as soon as the weather clears. Please check the monitor screens for further gate updates.`;
                            handleUpdateContextField(
                              activePartIndex,
                              cqIdx,
                              'transcript',
                              cq.transcript ? `${cq.transcript}\n\n${template}` : template
                            );
                          }}
                          className="text-xs font-semibold text-[#111827] hover:text-[#1D4ED8] bg-white hover:bg-[#EFF6FF] px-2.5 py-0.5 rounded-[2px] border border-[#D1D5DB] transition-all inline-flex items-center gap-1"
                        >
                          Chèn mẫu bài nói
                        </button>
                      </div>

                      <textarea
                        rows={4}
                        placeholder="Dán toàn bộ lời phát thanh, bài phát biểu hoặc tin nhắn thoại trong audio này..."
                        value={cq.transcript || ''}
                        onChange={(e) =>
                          handleUpdateContextField(activePartIndex, cqIdx, 'transcript', e.target.value)
                        }
                        className="w-full p-2.5 rounded-[2px] border border-[#D1D5DB] text-xs bg-white outline-none focus:border-[#1D4ED8] leading-relaxed text-[#111827]"
                      />
                    </div>

                    {/* 2. Bản dịch tiếng Việt */}
                    <div className="space-y-1.5 pt-2 border-t border-[#D1D5DB]">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-semibold text-[#111827] flex items-center gap-1.5">
                          <Languages size={14} className="text-[#1D4ED8]" />
                          <span>Bản dịch tiếng Việt (Vietnamese Translation)</span>
                        </label>

                        <button
                          type="button"
                          onClick={() => {
                            const transTemplate = `Xin toàn thể hành khách trên Chuyến bay 402 đến Chicago chú ý. Do bão sấm sét nghiêm trọng ở vùng Trung Tây, giờ khởi hành của chúng ta đã bị hoãn lại khoảng 45 phút. Chúng tôi sẽ bắt đầu cho hành khách lên máy bay tại Cửa B12 ngay khi thời tiết quang đãng. Xin vui lòng theo dõi màn hình hiển thị để cập nhật thông tin cửa ra máy bay mới nhất.`;
                            const curTrans = cq.translation || cq.transcriptTranslation || '';
                            const newTrans = curTrans ? `${curTrans}\n\n${transTemplate}` : transTemplate;
                            handleUpdateContextField(activePartIndex, cqIdx, 'translation', newTrans);
                          }}
                          className="text-xs font-semibold text-[#111827] hover:text-[#1D4ED8] bg-white hover:bg-[#EFF6FF] px-2.5 py-0.5 rounded-[2px] border border-[#D1D5DB] transition-all inline-flex items-center gap-1"
                        >
                          Chèn mẫu dịch
                        </button>
                      </div>

                      <textarea
                        rows={4}
                        placeholder="Dán bản dịch tiếng Việt của bài nói chuyện vào đây (học viên sẽ xem được sau khi nộp bài)..."
                        value={cq.translation || cq.transcriptTranslation || ''}
                        onChange={(e) =>
                          handleUpdateContextField(activePartIndex, cqIdx, 'translation', e.target.value)
                        }
                        className="w-full p-2.5 rounded-[2px] border border-[#D1D5DB] text-xs bg-white outline-none focus:border-[#1D4ED8] leading-relaxed text-[#111827]"
                      />
                    </div>
                  </div>
                </div>

                {/* KHỐI 2: CỤM ĐÚNG 3 CÂU HỎI TRẮC NGHIỆM */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-2">
                    <span className="text-xs font-semibold text-[#111111] flex items-center gap-2">
                      <Layers size={14} className="text-[#1D4ED8]" />
                      <span>3 câu hỏi trắc nghiệm của Bài nói #{cqIdx + 1} (Câu {startQ} – {endQ})</span>
                    </span>

                    {cq.questions.length < 3 && (
                      <button
                        type="button"
                        onClick={() => handleAddQuestion(activePartIndex, cqIdx)}
                        className="text-xs font-semibold text-[#1D4ED8] hover:underline inline-flex items-center gap-1"
                      >
                        <Plus size={13} /> Thêm câu hỏi
                      </button>
                    )}
                  </div>

                  <div className="space-y-4">
                    {cq.questions.map((q, qIdx) => {
                      const itemQNum = startQ + qIdx;
                      return (
                        <div
                          key={qIdx}
                          className="bg-[#F8FAFC] rounded-[2px] border border-[#D1D5DB] p-4 space-y-3"
                        >
                          {/* Dòng 1: Tiêu đề câu hỏi & Nội dung câu hỏi */}
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-semibold text-[#1D4ED8] bg-[#EFF6FF] px-2.5 py-0.5 rounded-[2px] border border-[#BFDBFE]">
                                Câu #{itemQNum}
                              </span>

                              {cq.questions.length > 3 && (
                                <button
                                  type="button"
                                  onClick={() => handleRemoveQuestion(activePartIndex, cqIdx, qIdx)}
                                  className="text-xs text-[#B91C1C] hover:text-[#991B1B]"
                                  title="Xóa câu này"
                                >
                                  <Trash2 size={13} />
                                </button>
                              )}
                            </div>

                            <input
                              type="text"
                              placeholder={`Nhập nội dung câu hỏi #${itemQNum} (ví dụ: Who most likely is the speaker?)...`}
                              value={q.questionContent || ''}
                              onChange={(e) =>
                                handleUpdateQuestionField(
                                  activePartIndex,
                                  cqIdx,
                                  qIdx,
                                  'questionContent',
                                  e.target.value
                                )
                              }
                              className="w-full px-3 py-2 rounded-[2px] border border-[#D1D5DB] text-xs font-semibold text-[#111111] bg-white outline-none focus:border-[#1D4ED8]"
                            />
                          </div>

                          {/* Dòng 2: 4 Đáp án A, B, C, D (Grid 2 cột) */}
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                            {['A', 'B', 'C', 'D'].map((optKey) => (
                              <div key={optKey} className="flex items-center gap-2">
                                <span className="w-5 font-semibold text-[#374151] text-center">
                                  ({optKey})
                                </span>
                                <input
                                  type="text"
                                  placeholder={`Nội dung lựa chọn (${optKey})`}
                                  value={q[`option${optKey}`] || ''}
                                  onChange={(e) =>
                                    handleUpdateQuestionField(
                                      activePartIndex,
                                      cqIdx,
                                      qIdx,
                                      `option${optKey}`,
                                      e.target.value
                                    )
                                  }
                                  className="flex-1 px-3 py-1.5 rounded-[2px] border border-[#D1D5DB] bg-white text-xs outline-none focus:border-[#1D4ED8]"
                                />
                              </div>
                            ))}
                          </div>

                          {/* Dòng 3: Chọn Đáp Án Đúng & Giải Thích Cho Câu Này */}
                          <div className="flex items-center justify-between flex-wrap gap-3 pt-2 border-t border-[#D1D5DB]">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-semibold text-[#374151]">Đáp án đúng:</span>
                              <div className="inline-flex p-0.5 rounded-[2px] bg-white border border-[#D1D5DB] gap-1">
                                {['A', 'B', 'C', 'D'].map((opt) => {
                                  const isSelected = (q.correctAnswer || 'A') === opt;
                                  return (
                                    <button
                                      key={opt}
                                      type="button"
                                      onClick={() =>
                                        handleUpdateQuestionField(
                                          activePartIndex,
                                          cqIdx,
                                          qIdx,
                                          'correctAnswer',
                                          opt
                                        )
                                      }
                                      className={`w-8 h-7 rounded-[2px] font-semibold text-xs transition-all flex items-center justify-center cursor-pointer ${isSelected
                                        ? 'bg-[#1D4ED8] text-white'
                                        : 'bg-white text-[#374151] hover:bg-[#F8FAFC]'
                                        }`}
                                    >
                                      {opt}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            <div className="flex-1 min-w-[260px]">
                              <input
                                type="text"
                                placeholder={`Giải thích / Dịch nghĩa vì sao chọn (${q.correctAnswer || 'A'})...`}
                                value={q.explanation || ''}
                                onChange={(e) =>
                                  handleUpdateQuestionField(
                                    activePartIndex,
                                    cqIdx,
                                    qIdx,
                                    'explanation',
                                    e.target.value
                                  )
                                }
                                className="w-full px-3 py-1.5 rounded-[2px] border border-[#D1D5DB] bg-white text-xs outline-none focus:border-[#1D4ED8]"
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Nút thêm bài nói nếu chưa đủ 10 bài */}
        {activePart.contextQuestions.length < 10 && (
          <div className="p-4 rounded-[2px] border border-[#D1D5DB] bg-[#F8FAFC] flex items-center justify-between flex-wrap gap-3">
            <span className="text-xs font-semibold text-[#111827]">
              Part 4 hiện có {activePart.contextQuestions.length} / 10 bài nói (30 câu).
            </span>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => handleAddContextQuestion(activePartIndex)}
                className="btn btn-primary btn-sm text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Plus size={14} /> Thêm bài nói #{activePart.contextQuestions.length + 1}
              </button>
              <button
                type="button"
                onClick={handleResetPart4To10}
                className="btn btn-outline btn-sm text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <RotateCcw size={14} /> Tạo đủ 10 bài Part 4
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  // =========================================================================
  // STUDIO BUILDER DÀNH RIÊNG CHO PART 5: HOÀN CHỈNH CÂU (INCOMPLETE SENTENCES)
  // Quy chuẩn ETS: 30 câu độc lập (Câu 101 -> 130), mỗi câu 4 lựa chọn A, B, C, D
  // =========================================================================
  const renderPart5QuestionsBuilder = () => {
    return (
      <div className="space-y-5">
        {/* Quick Nav Jump Pills (Câu 101 đến Câu 130) */}
        <div className="part-studio-banner rounded-[2px] p-3.5 space-y-2">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <span className="text-xs font-semibold text-[#374151]">
              Chuyển nhanh đến câu hỏi Part 5 (30 câu độc lập · Câu 101 – 130):
            </span>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {activePart.contextQuestions.map((cq, idx) => {
              const qNum = 101 + idx;
              const q = cq.questions?.[0] || {};
              const isFilled = Boolean(q.questionContent?.trim() && q.optionA?.trim() && q.optionB?.trim());
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    const el = document.getElementById(`p5-card-${idx}`);
                    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  }}
                  className={`px-2 py-1 rounded-[2px] text-xs font-semibold transition-all inline-flex items-center gap-1 border ${isFilled
                    ? 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE] hover:bg-[#DBEAFE]'
                    : 'bg-white text-[#374151] border-[#D1D5DB] hover:bg-[#F8FAFC]'
                    }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${isFilled ? 'bg-[#1D4ED8]' : 'bg-[#9CA3AF]'
                      }`}
                  />
                  <span>Câu {qNum}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Danh sách 30 câu hỏi Part 5 */}
        <div className="space-y-4">
          {activePart.contextQuestions.map((cq, cqIdx) => {
            const qNum = 101 + cqIdx;
            const q = cq.questions?.[0] || {};
            const isFilled = Boolean(q.questionContent?.trim() && q.optionA?.trim());

            return (
              <div
                key={cqIdx}
                id={`p5-card-${cqIdx}`}
                className="bg-white rounded-[2px] border border-[#D1D5DB] p-5 space-y-4 relative"
              >
                {/* Header Câu Hỏi */}
                <div className="flex items-center justify-between pb-3 border-b border-[#E5E7EB] flex-wrap gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE] font-semibold text-xs px-3 py-1 rounded-[2px]">
                      <span>Câu {qNum}</span>
                    </div>
                    <div>
                      <span className="text-sm font-semibold text-[#111111] block">
                        Câu hỏi điền từ độc lập #{qNum}
                      </span>
                      <span className="text-xs text-[#6B7280]">
                        Ngữ pháp và Từ vựng độc lập · 4 lựa chọn A, B, C, D
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`text-xs font-semibold px-2.5 py-0.5 rounded-[2px] border transition-all ${isFilled
                        ? 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]'
                        : 'bg-[#F8FAFC] text-[#6B7280] border-[#D1D5DB]'
                        }`}
                    >
                      {isFilled ? 'Đã nhập câu hỏi' : 'Chưa nhập nội dung'}
                    </span>
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-[2px] bg-[#111827] text-white border border-[#111827]">
                      Đáp án: ({q.correctAnswer || 'A'})
                    </span>

                    {activePart.contextQuestions.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveContextQuestion(activePartIndex, cqIdx)}
                        className="text-[#6B7280] hover:text-[#B91C1C] p-1.5 rounded-[2px] hover:bg-[#FEF2F2] transition-all ml-1"
                        title="Xóa câu hỏi này"
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                </div>

                {/* Câu hỏi có chỗ trống */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#374151]">
                    Nội dung câu hỏi (chứa chỗ trống _______):
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ví dụ: Ms. Tanaka will _______ the keynote presentation at the annual conference."
                    value={q.questionContent || ''}
                    onChange={(e) =>
                      handleUpdateQuestionField(
                        activePartIndex,
                        cqIdx,
                        0,
                        'questionContent',
                        e.target.value
                      )
                    }
                    className="w-full px-3.5 py-2.5 rounded-[2px] border border-[#D1D5DB] text-xs font-semibold text-[#111111] outline-none focus:border-[#1D4ED8] transition-all"
                  />
                </div>

                {/* 4 Lựa chọn A, B, C, D */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#374151]">
                    4 lựa chọn trắc nghiệm:
                  </label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {[
                      { key: 'optionA', label: 'A', val: q.optionA || '', placeholder: 'Nội dung lựa chọn (A)' },
                      { key: 'optionB', label: 'B', val: q.optionB || '', placeholder: 'Nội dung lựa chọn (B)' },
                      { key: 'optionC', label: 'C', val: q.optionC || '', placeholder: 'Nội dung lựa chọn (C)' },
                      { key: 'optionD', label: 'D', val: q.optionD || '', placeholder: 'Nội dung lựa chọn (D)' },
                    ].map((opt) => (
                      <div
                        key={opt.key}
                        className="flex items-center gap-2 bg-[#F8FAFC] p-1.5 rounded-[2px] border border-[#D1D5DB] focus-within:border-[#1D4ED8] focus-within:bg-white transition-all"
                      >
                        <span
                          className={`w-6 h-6 rounded-[2px] font-semibold text-xs flex items-center justify-center shrink-0 border ${q.correctAnswer === opt.label
                            ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                            : 'bg-white text-[#374151] border-[#D1D5DB]'
                            }`}
                        >
                          {opt.label}.
                        </span>
                        <input
                          type="text"
                          required
                          placeholder={opt.placeholder}
                          value={opt.val}
                          onChange={(e) =>
                            handleUpdateQuestionField(
                              activePartIndex,
                              cqIdx,
                              0,
                              opt.key,
                              e.target.value
                            )
                          }
                          className="flex-1 px-2 py-1 bg-transparent text-xs text-[#111111] outline-none"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Chọn Đáp Án Đúng & Lời Giải Thích */}
                <div className="flex items-center justify-between flex-wrap gap-3 pt-3 border-t border-[#E5E7EB]">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-[#374151]">Chọn đáp án đúng:</span>
                    <div className="flex items-center bg-[#F8FAFC] p-0.5 rounded-[2px] border border-[#D1D5DB] gap-1">
                      {['A', 'B', 'C', 'D'].map((opt) => {
                        const isSelected = (q.correctAnswer || 'A') === opt;
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() =>
                              handleUpdateQuestionField(
                                activePartIndex,
                                cqIdx,
                                0,
                                'correctAnswer',
                                opt
                              )
                            }
                            className={`w-8 h-7 rounded-[2px] font-semibold text-xs transition-all flex items-center justify-center cursor-pointer ${isSelected
                              ? 'bg-[#1D4ED8] text-white'
                              : 'bg-white text-[#374151] hover:bg-[#EFF6FF]'
                              }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex-1 min-w-[260px]">
                    <input
                      type="text"
                      placeholder={`Giải thích ngữ pháp / từ vựng cho câu #${qNum}...`}
                      value={q.explanation || ''}
                      onChange={(e) =>
                        handleUpdateQuestionField(
                          activePartIndex,
                          cqIdx,
                          0,
                          'explanation',
                          e.target.value
                        )
                      }
                      className="w-full px-3 py-1.5 rounded-[2px] border border-[#D1D5DB] bg-[#F8FAFC] text-xs outline-none focus:border-[#1D4ED8] focus:bg-white"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Thanh công cụ dưới cùng Part 5 */}
        {activePart.contextQuestions.length < 30 && (
          <div className="p-4 rounded-[2px] border border-[#D1D5DB] bg-[#F8FAFC] flex items-center justify-between flex-wrap gap-3">
            <span className="text-xs font-semibold text-[#111827]">
              Part 5 hiện có {activePart.contextQuestions.length} / 30 câu (Câu 101 – 130).
            </span>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => handleAddContextQuestion(activePartIndex)}
                className="btn btn-primary btn-sm text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Plus size={14} /> Thêm câu #{101 + activePart.contextQuestions.length}
              </button>
              <button
                type="button"
                onClick={handleResetPart5To30}
                className="btn btn-outline btn-sm text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <RotateCcw size={14} /> Tạo đủ 30 câu Part 5
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  // =========================================================================
  // STUDIO BUILDER DÀNH RIÊNG CHO PART 6: HOÀN CHỈNH ĐOẠN VĂN (TEXT COMPLETION)
  // Quy chuẩn ETS: 4 bài đọc (Câu 131 -> 146), mỗi bài gồm 1 đoạn văn có 4 chỗ trống x 4 câu hỏi
  // =========================================================================
  const renderPart6QuestionsBuilder = () => {
    return (
      <div className="space-y-5">
        {/* Quick Nav Jump Pills (Đoạn 1 đến Đoạn 4) */}
        <div className="part-studio-banner rounded-[2px] p-3.5 flex items-center justify-between flex-wrap gap-2">
          <span className="text-xs font-semibold text-[#374151]">
            Chuyển nhanh đến bài đọc Part 6 (4 đoạn văn điền khuyết · Câu 131 – 146):
          </span>
          <div className="flex items-center gap-1.5 flex-wrap">
            {activePart.contextQuestions.map((cq, idx) => {
              let startQ = 131;
              for (let i = 0; i < idx; i++) {
                startQ += activePart.contextQuestions[i]?.questions?.length || 4;
              }
              const qCount = cq.questions?.length || 4;
              const endQ = startQ + qCount - 1;
              const isComplete = Boolean(cq.paragraph?.trim() && qCount >= 4);

              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    const el = document.getElementById(`p6-card-${idx}`);
                    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  }}
                  className={`px-2.5 py-1 rounded-[2px] text-xs font-semibold transition-all inline-flex items-center gap-1 border ${isComplete
                    ? 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE] hover:bg-[#DBEAFE]'
                    : 'bg-white text-[#374151] border-[#D1D5DB] hover:bg-[#F8FAFC]'
                    }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${isComplete ? 'bg-[#1D4ED8]' : 'bg-[#9CA3AF]'
                      }`}
                  />
                  <span>Đoạn {idx + 1} ({startQ}-{endQ})</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Danh sách 4 Bài Đọc Part 6 */}
        <div className="space-y-5">
          {activePart.contextQuestions.map((cq, cqIdx) => {
            let startQ = 131;
            for (let i = 0; i < cqIdx; i++) {
              startQ += activePart.contextQuestions[i]?.questions?.length || 4;
            }
            const qCount = cq.questions?.length || 4;
            const endQ = startQ + qCount - 1;
            const hasParagraph = Boolean(cq.paragraph?.trim());

            return (
              <div
                key={cqIdx}
                id={`p6-card-${cqIdx}`}
                className="bg-white rounded-[2px] border border-[#D1D5DB] p-5 space-y-5 relative"
              >
                {/* Header Bài Đọc */}
                <div className="flex items-center justify-between pb-3.5 border-b border-[#E5E7EB] flex-wrap gap-2">
                  <div className="flex items-center gap-3">
                    <div className="bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE] font-semibold text-xs px-3 py-1 rounded-[2px]">
                      <span>Đoạn {String(cqIdx + 1).padStart(2, '0')}</span>
                    </div>
                    <div>
                      <span className="text-sm font-semibold text-[#111111] block">
                        Bài đọc điền khuyết #{cqIdx + 1} · Câu {startQ} – {endQ}
                      </span>
                      <span className="text-xs text-[#6B7280]">
                        Đoạn văn đọc hiểu gồm {qCount} chỗ trống (Chuẩn ETS: đúng 4 câu hỏi)
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`text-xs font-semibold px-2.5 py-0.5 rounded-[2px] border transition-all ${hasParagraph
                        ? 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]'
                        : 'bg-[#F8FAFC] text-[#6B7280] border-[#D1D5DB]'
                        }`}
                    >
                      {hasParagraph ? 'Đã có đoạn văn' : 'Chưa có đoạn văn'}
                    </span>
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-[2px] bg-[#F8FAFC] text-[#374151] border border-[#D1D5DB]">
                      {qCount} câu hỏi con
                    </span>

                    {activePart.contextQuestions.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveContextQuestion(activePartIndex, cqIdx)}
                        className="text-[#6B7280] hover:text-[#B91C1C] p-1.5 rounded-[2px] hover:bg-[#FEF2F2] transition-all ml-1"
                        title="Xóa bài đọc này"
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                </div>

                {/* Đoạn văn đọc hiểu (Paragraph) */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold text-[#374151]">
                      Nội dung đoạn văn hoàn chỉnh (Đánh dấu 4 vị trí điền khuyết [{startQ}], [{startQ + 1}], [{startQ + 2}], [{startQ + 3}]):
                    </label>
                  </div>
                  <textarea
                    rows={6}
                    placeholder={`Nhập nội dung email, thông báo, thư tín... Chèn các ký hiệu [${startQ}], [${startQ + 1}], [${startQ + 2}], [${startQ + 3}] vào các vị trí cần điền từ...`}
                    value={cq.paragraph || ''}
                    onChange={(e) =>
                      handleUpdateContextField(
                        activePartIndex,
                        cqIdx,
                        'paragraph',
                        e.target.value
                      )
                    }
                    className="w-full p-3.5 rounded-[2px] border border-[#D1D5DB] text-xs leading-relaxed outline-none focus:border-[#1D4ED8] transition-all"
                  />
                </div>

                {/* Danh sách các câu hỏi con của bài đọc này */}
                <div className="space-y-4 pt-1">
                  <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-2">
                    <span className="text-xs font-semibold text-[#111111] flex items-center gap-2">
                      <Layers size={14} className="text-[#1D4ED8]" />
                      <span>{qCount} câu hỏi trắc nghiệm của Đoạn #{cqIdx + 1} (Câu {startQ} – {endQ})</span>
                    </span>

                    {qCount < 4 && (
                      <button
                        type="button"
                        onClick={() => handleAddQuestion(activePartIndex, cqIdx)}
                        className="text-xs font-semibold text-[#1D4ED8] hover:underline inline-flex items-center gap-1"
                      >
                        <Plus size={13} /> Thêm câu hỏi
                      </button>
                    )}
                  </div>

                  <div className="space-y-4">
                    {(cq.questions || []).map((q, qIdx) => {
                      const itemQNum = startQ + qIdx;
                      return (
                        <div
                          key={qIdx}
                          className="bg-[#F8FAFC] rounded-[2px] border border-[#D1D5DB] p-4 space-y-3"
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-semibold text-[#1D4ED8] bg-[#EFF6FF] px-2.5 py-0.5 rounded-[2px] border border-[#BFDBFE]">
                                Câu #{itemQNum}
                              </span>
                              <span className="text-xs text-[#6B7280] font-semibold">
                                Vị trí điền khuyết [{itemQNum}]
                              </span>
                            </div>

                            {cq.questions.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleRemoveQuestion(activePartIndex, cqIdx, qIdx)}
                                className="text-xs text-[#B91C1C] hover:text-[#991B1B]"
                                title="Xóa câu này"
                              >
                                <Trash2 size={13} />
                              </button>
                            )}
                          </div>

                          {/* Nội dung câu hỏi (nếu có, hoặc gợi ý điền từ) */}
                          <input
                            type="text"
                            placeholder={`Nội dung câu hỏi #${itemQNum} (hoặc để trống nếu câu chỉ chọn từ điền vào vị trí [${itemQNum}])...`}
                            value={q.questionContent || ''}
                            onChange={(e) =>
                              handleUpdateQuestionField(
                                activePartIndex,
                                cqIdx,
                                qIdx,
                                'questionContent',
                                e.target.value
                              )
                            }
                            className="w-full px-3 py-2 rounded-[2px] border border-[#D1D5DB] bg-white text-xs font-semibold text-[#111111] outline-none focus:border-[#1D4ED8]"
                          />

                          {/* 4 Lựa chọn A, B, C, D */}
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                            {[
                              { key: 'optionA', label: 'A', val: q.optionA || '', placeholder: 'Lựa chọn A' },
                              { key: 'optionB', label: 'B', val: q.optionB || '', placeholder: 'Lựa chọn B' },
                              { key: 'optionC', label: 'C', val: q.optionC || '', placeholder: 'Lựa chọn C' },
                              { key: 'optionD', label: 'D', val: q.optionD || '', placeholder: 'Lựa chọn D' },
                            ].map((opt) => (
                              <div
                                key={opt.key}
                                className="flex items-center gap-2 bg-white px-2.5 py-1.5 rounded-[2px] border border-[#D1D5DB] focus-within:border-[#1D4ED8]"
                              >
                                <span
                                  className={`w-5 h-5 rounded-[2px] font-semibold text-[11px] flex items-center justify-center shrink-0 border ${q.correctAnswer === opt.label
                                    ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                                    : 'bg-[#F8FAFC] text-[#374151] border-[#D1D5DB]'
                                    }`}
                                >
                                  {opt.label}.
                                </span>
                                <input
                                  type="text"
                                  placeholder={opt.placeholder}
                                  value={opt.val}
                                  onChange={(e) =>
                                    handleUpdateQuestionField(
                                      activePartIndex,
                                      cqIdx,
                                      qIdx,
                                      opt.key,
                                      e.target.value
                                    )
                                  }
                                  className="flex-1 bg-transparent text-xs text-[#111111] outline-none"
                                />
                              </div>
                            ))}
                          </div>

                          {/* Đáp án đúng & Lời giải thích */}
                          <div className="flex items-center justify-between flex-wrap gap-2 pt-2 border-t border-[#D1D5DB]">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-semibold text-[#374151]">Đáp án đúng:</span>
                              <div className="flex items-center bg-white p-0.5 rounded-[2px] border border-[#D1D5DB] gap-1">
                                {['A', 'B', 'C', 'D'].map((opt) => {
                                  const isSelected = (q.correctAnswer || 'A') === opt;
                                  return (
                                    <button
                                      key={opt}
                                      type="button"
                                      onClick={() =>
                                        handleUpdateQuestionField(
                                          activePartIndex,
                                          cqIdx,
                                          qIdx,
                                          'correctAnswer',
                                          opt
                                        )
                                      }
                                      className={`w-7 h-6 rounded-[2px] font-semibold text-xs transition-all flex items-center justify-center cursor-pointer ${isSelected
                                        ? 'bg-[#1D4ED8] text-white'
                                        : 'text-[#374151] hover:bg-[#F8FAFC]'
                                        }`}
                                    >
                                      {opt}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            <div className="flex-1 min-w-[240px]">
                              <input
                                type="text"
                                placeholder={`Giải thích câu #${itemQNum}...`}
                                value={q.explanation || ''}
                                onChange={(e) =>
                                  handleUpdateQuestionField(
                                    activePartIndex,
                                    cqIdx,
                                    qIdx,
                                    'explanation',
                                    e.target.value
                                  )
                                }
                                className="w-full px-2.5 py-1 rounded-[2px] border border-[#D1D5DB] bg-white text-xs outline-none focus:border-[#1D4ED8]"
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Thanh công cụ dưới cùng Part 6 */}
        {activePart.contextQuestions.length < 4 && (
          <div className="p-4 rounded-[2px] border border-[#D1D5DB] bg-[#F8FAFC] flex items-center justify-between flex-wrap gap-3">
            <span className="text-xs font-semibold text-[#111827]">
              Part 6 hiện có {activePart.contextQuestions.length} / 4 đoạn văn (16 câu).
            </span>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => handleAddContextQuestion(activePartIndex)}
                className="btn btn-primary btn-sm text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Plus size={14} /> Thêm đoạn #{activePart.contextQuestions.length + 1}
              </button>
              <button
                type="button"
                onClick={handleResetPart6To4}
                className="btn btn-outline btn-sm text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <RotateCcw size={14} /> Tạo đủ 4 đoạn Part 6
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  // =========================================================================
  // STUDIO BUILDER DÀNH RIÊNG CHO PART 7: ĐỌC HIỂU VĂN BẢN (READING COMPREHENSION)
  // Quy chuẩn ETS 2026: 54 câu hỏi (Câu 147 -> 200) gồm đúng 15 cụm bài đọc:
  // - 10 Bài đọc đơn (Single Passages: Câu 147 - 175 = 29 câu)
  // - 2 Bài đọc kép (Double Passages: Câu 176 - 185 = 10 câu, 2 bài đọc/cụm)
  // - 3 Bài đọc ba (Triple Passages: Câu 186 - 200 = 15 câu, 3 bài đọc/cụm)
  // =========================================================================
  const renderPart7QuestionsBuilder = () => {
    const splitDoublePassage = (rawText = '') => {
      const delimiter = /\n*---\s*(?:BÀI ĐỌC|VĂN BẢN|PASSAGE)\s*2\s*---\n*/i;
      if (delimiter.test(rawText)) {
        const parts = rawText.split(delimiter);
        return [parts[0] || '', parts.slice(1).join('\n\n--- BÀI ĐỌC 2 ---\n\n') || ''];
      }
      return [rawText, ''];
    };

    const splitTriplePassage = (rawText = '') => {
      const sep2 = /\n*---\s*(?:BÀI ĐỌC|VĂN BẢN|PASSAGE)\s*2\s*---\n*/i;
      const sep3 = /\n*---\s*(?:BÀI ĐỌC|VĂN BẢN|PASSAGE)\s*3\s*---\n*/i;
      if (sep2.test(rawText)) {
        const part1 = rawText.split(sep2)[0] || '';
        const rest = rawText.split(sep2).slice(1).join('\n\n--- BÀI ĐỌC 2 ---\n\n') || '';
        if (sep3.test(rest)) {
          const part2 = rest.split(sep3)[0] || '';
          const part3 = rest.split(sep3).slice(1).join('\n\n--- BÀI ĐỌC 3 ---\n\n') || '';
          return [part1, part2, part3];
        }
        return [part1, rest, ''];
      }
      return [rawText, '', ''];
    };

    const handleUpdateDoublePart = (cqIdx, partIdx, newText) => {
      const parts = splitDoublePassage(activePart.contextQuestions[cqIdx]?.paragraph || '');
      parts[partIdx] = newText;
      const combined =
        parts[0] || parts[1] ? `${parts[0]}\n\n--- BÀI ĐỌC 2 ---\n\n${parts[1]}` : '';
      handleUpdateContextField(activePartIndex, cqIdx, 'paragraph', combined);
    };

    const handleUpdateTriplePart = (cqIdx, partIdx, newText) => {
      const parts = splitTriplePassage(activePart.contextQuestions[cqIdx]?.paragraph || '');
      parts[partIdx] = newText;
      const combined =
        parts[0] || parts[1] || parts[2]
          ? `${parts[0]}\n\n--- BÀI ĐỌC 2 ---\n\n${parts[1]}\n\n--- BÀI ĐỌC 3 ---\n\n${parts[2]}`
          : '';
      handleUpdateContextField(activePartIndex, cqIdx, 'paragraph', combined);
    };

    const p7ItemsMeta = activePart.contextQuestions.map((cq, idx) => {
      let startQ = 147;
      for (let i = 0; i < idx; i++) {
        startQ += activePart.contextQuestions[i]?.questions?.length || 0;
      }
      const qCount = cq.questions?.length || 0;
      const endQ = startQ + Math.max(0, qCount - 1);
      const spec = ETS_PART7_STRUCTURE[idx];
      const passageCount = spec?.passageCount || (idx < 10 ? 1 : idx < 12 ? 2 : 3);
      const isComplete = Boolean(cq.paragraph?.trim() && qCount > 0);
      return {
        idx,
        startQ,
        endQ,
        qCount,
        passageCount,
        spec,
        isComplete,
        hasImage: Boolean(cq.imageUrl),
      };
    });

    return (
      <div className="space-y-5">
        {/* Quick Nav Jump Pills (Phân nhóm 3 khu vực chuẩn ETS) */}
        <div className="part-studio-banner rounded-[2px] p-4 space-y-2.5">
          {/* Nhóm 1: 10 Bài đọc đơn (147 - 175) */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-semibold text-[#111827] bg-white px-2.5 py-0.5 rounded-[2px] border border-[#D1D5DB] shrink-0">
              10 bài đọc đơn (147 – 175)
            </span>
            <div className="flex items-center gap-1.5 flex-wrap">
              {p7ItemsMeta.slice(0, 10).map((item) => (
                <button
                  key={item.idx}
                  type="button"
                  onClick={() => {
                    const el = document.getElementById(`p7-card-${item.idx}`);
                    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  }}
                  className={`px-2.5 py-1 rounded-[2px] text-xs font-semibold transition-all inline-flex items-center gap-1 border cursor-pointer ${item.isComplete
                    ? 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE] hover:bg-[#DBEAFE]'
                    : 'bg-white text-[#374151] border-[#D1D5DB] hover:bg-[#F8FAFC]'
                    }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${item.isComplete ? 'bg-[#1D4ED8]' : 'bg-[#9CA3AF]'
                      }`}
                  />
                  <span>Bài {item.idx + 1} ({item.startQ}-{item.endQ})</span>
                </button>
              ))}
            </div>
          </div>

          {/* Nhóm 2: 2 Bài đọc kép (176 - 185) */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-semibold text-[#111827] bg-white px-2.5 py-0.5 rounded-[2px] border border-[#D1D5DB] shrink-0">
              2 bài đọc kép (176 – 185)
            </span>
            <div className="flex items-center gap-1.5 flex-wrap">
              {p7ItemsMeta.slice(10, 12).map((item) => (
                <button
                  key={item.idx}
                  type="button"
                  onClick={() => {
                    const el = document.getElementById(`p7-card-${item.idx}`);
                    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  }}
                  className={`px-2.5 py-1 rounded-[2px] text-xs font-semibold transition-all inline-flex items-center gap-1 border cursor-pointer ${item.isComplete
                    ? 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE] hover:bg-[#DBEAFE]'
                    : 'bg-white text-[#374151] border-[#D1D5DB] hover:bg-[#F8FAFC]'
                    }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${item.isComplete ? 'bg-[#1D4ED8]' : 'bg-[#9CA3AF]'
                      }`}
                  />
                  <span>Bài {item.idx + 1} ({item.startQ}-{item.endQ} · 2 văn bản)</span>
                </button>
              ))}
            </div>
          </div>

          {/* Nhóm 3: 3 Bài đọc ba (186 - 200) */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-semibold text-[#111827] bg-white px-2.5 py-0.5 rounded-[2px] border border-[#D1D5DB] shrink-0">
              3 bài đọc ba (186 – 200)
            </span>
            <div className="flex items-center gap-1.5 flex-wrap">
              {p7ItemsMeta.slice(12, 15).map((item) => (
                <button
                  key={item.idx}
                  type="button"
                  onClick={() => {
                    const el = document.getElementById(`p7-card-${item.idx}`);
                    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  }}
                  className={`px-2.5 py-1 rounded-[2px] text-xs font-semibold transition-all inline-flex items-center gap-1 border cursor-pointer ${item.isComplete
                    ? 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE] hover:bg-[#DBEAFE]'
                    : 'bg-white text-[#374151] border-[#D1D5DB] hover:bg-[#F8FAFC]'
                    }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${item.isComplete ? 'bg-[#1D4ED8]' : 'bg-[#9CA3AF]'
                      }`}
                  />
                  <span>Bài {item.idx + 1} ({item.startQ}-{item.endQ} · 3 văn bản)</span>
                </button>
              ))}
            </div>
          </div>

          {p7ItemsMeta.length > 15 && (
            <div className="flex items-center gap-2 flex-wrap pt-1 border-t border-[#D1D5DB]">
              <span className="text-xs font-semibold text-[#374151] shrink-0">Các bài đọc thêm:</span>
              <div className="flex items-center gap-1.5 flex-wrap">
                {p7ItemsMeta.slice(15).map((item) => (
                  <button
                    key={item.idx}
                    type="button"
                    onClick={() => {
                      const el = document.getElementById(`p7-card-${item.idx}`);
                      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }}
                    className="px-2.5 py-1 rounded-[2px] text-xs font-semibold bg-white text-[#374151] border border-[#D1D5DB] hover:bg-[#F8FAFC]"
                  >
                    <span>Bài {item.idx + 1} ({item.startQ}-{item.endQ})</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Danh sách các Bài Đọc Part 7 */}
        <div className="space-y-5">
          {activePart.contextQuestions.map((cq, cqIdx) => {
            const meta = p7ItemsMeta[cqIdx] || {
              startQ: 147,
              endQ: 147,
              qCount: cq.questions?.length || 0,
              passageCount: cqIdx < 10 ? 1 : cqIdx < 12 ? 2 : 3,
              spec: null,
            };

            const { startQ, endQ, qCount, passageCount } = meta;
            const hasParagraph = Boolean(cq.paragraph?.trim());
            const hasImage = Boolean(cq.imageUrl);
            const isRawMode = Boolean(p7RawMode[cqIdx]);

            const passageTypeBadge =
              passageCount === 1 ? (
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-[2px] bg-[#F8FAFC] text-[#374151] border border-[#D1D5DB]">
                  1 văn bản (Đoạn đơn · Single Passage)
                </span>
              ) : passageCount === 2 ? (
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-[2px] bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]">
                  2 văn bản (Đoạn kép · Double Passage)
                </span>
              ) : (
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-[2px] bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]">
                  3 văn bản (Đoạn ba · Triple Passage)
                </span>
              );

            const imageKey = `p7-${cqIdx}-image`;
            const showImageInput = showUrlInputs[imageKey];

            const doubleParts = passageCount === 2 ? splitDoublePassage(cq.paragraph) : ['', ''];
            const tripleParts = passageCount === 3 ? splitTriplePassage(cq.paragraph) : ['', '', ''];

            return (
              <div
                key={cqIdx}
                id={`p7-card-${cqIdx}`}
                className="bg-white rounded-[2px] border border-[#D1D5DB] p-5 space-y-5 relative"
              >
                {/* Header Bài Đọc */}
                <div className="flex items-center justify-between pb-3.5 border-b border-[#E5E7EB] flex-wrap gap-2">
                  <div className="flex items-center gap-3">
                    <div className="bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE] font-semibold text-xs px-3 py-1 rounded-[2px]">
                      <span>Bài {String(cqIdx + 1).padStart(2, '0')}</span>
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold text-[#111111] block">
                          Bài đọc hiểu #{cqIdx + 1} · Câu {startQ} – {endQ}
                        </span>
                        {passageTypeBadge}
                      </div>
                      <span className="text-xs text-[#6B7280]">
                        {qCount} câu hỏi trắc nghiệm đọc hiểu (Chuẩn ETS: {meta.spec?.qCount || qCount} câu · 4 lựa chọn A, B, C, D)
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`text-xs font-semibold px-2.5 py-0.5 rounded-[2px] border transition-all ${hasParagraph
                        ? 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]'
                        : 'bg-[#F8FAFC] text-[#6B7280] border-[#D1D5DB]'
                        }`}
                    >
                      {hasParagraph ? 'Đã có bài đọc' : 'Chưa có bài đọc'}
                    </span>
                    <span
                      className={`text-xs font-semibold px-2.5 py-0.5 rounded-[2px] border transition-all ${hasImage
                        ? 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]'
                        : 'bg-[#F8FAFC] text-[#6B7280] border-[#D1D5DB]'
                        }`}
                    >
                      {hasImage ? 'Có ảnh đính kèm' : 'Không ảnh'}
                    </span>

                    {passageCount > 1 && (
                      <button
                        type="button"
                        onClick={() => toggleP7RawMode(cqIdx)}
                        className="text-xs font-semibold px-2.5 py-1 rounded-[2px] border border-[#D1D5DB] bg-[#F8FAFC] text-[#374151] hover:bg-white transition-all cursor-pointer"
                        title="Chuyển đổi giữa chế độ soạn riêng từng bài đọc và 1 ô văn bản gộp"
                      >
                        {isRawMode ? 'Soạn riêng từng văn bản' : 'Xem 1 ô gộp'}
                      </button>
                    )}

                    {activePart.contextQuestions.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveContextQuestion(activePartIndex, cqIdx)}
                        className="text-[#6B7280] hover:text-[#B91C1C] p-1.5 rounded-[2px] hover:bg-[#FEF2F2] transition-all ml-1 cursor-pointer"
                        title="Xóa bài đọc này"
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                </div>

                {/* KHU VỰC SOẠN THẢO VĂN BẢN ĐỌC HIỂU (PARAGRAPH EDITOR) */}
                {passageCount === 1 || isRawMode ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-semibold text-[#374151]">
                        {isRawMode
                          ? 'Toàn bộ nội dung văn bản (Phân tách bằng --- BÀI ĐỌC 2 --- và --- BÀI ĐỌC 3 ---):'
                          : 'Nội dung văn bản đọc hiểu (Email, Memo, Article, Webpage, Notice, Text Message...):'}
                      </label>
                      {!hasParagraph && (
                        <button
                          type="button"
                          onClick={() => {
                            const sample = `MEMORANDUM\nTo: All Department Heads\nFrom: Executive Director\nDate: October 14\nSubject: Annual Budget Planning\n\nPlease submit your department's projected expenditure for the upcoming fiscal year by next Friday, October 24. Ensure that all proposed expenses for new equipment and staff training are clearly justified in the appendix.`;
                            handleUpdateContextField(activePartIndex, cqIdx, 'paragraph', sample);
                          }}
                          className="text-xs font-semibold text-[#111827] hover:text-[#1D4ED8] bg-[#F8FAFC] hover:bg-[#EFF6FF] px-2.5 py-0.5 rounded-[2px] border border-[#D1D5DB] transition-all inline-flex items-center gap-1 cursor-pointer"
                        >
                          Chèn mẫu văn bản
                        </button>
                      )}
                    </div>
                    <textarea
                      rows={isRawMode ? 10 : 7}
                      placeholder="Nhập nội dung bài đọc hiểu..."
                      value={cq.paragraph || ''}
                      onChange={(e) =>
                        handleUpdateContextField(
                          activePartIndex,
                          cqIdx,
                          'paragraph',
                          e.target.value
                        )
                      }
                      className="w-full p-3.5 rounded-[2px] border border-[#D1D5DB] text-xs leading-relaxed outline-none focus:border-[#1D4ED8] transition-all bg-white"
                    />
                  </div>
                ) : passageCount === 2 ? (
                  <div className="space-y-4">
                    <div className="bg-[#F8FAFC] border border-[#D1D5DB] p-3 rounded-[2px] flex items-center justify-between flex-wrap gap-2 text-xs text-[#111827]">
                      <span className="font-semibold flex items-center gap-1.5">
                        <FileText size={15} className="text-[#1D4ED8]" />
                        Cụm 2 bài đọc kép (Double Passage): Soạn riêng Văn bản 1 và Văn bản 2 bên dưới.
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const p1 = `ANNOUNCEMENT\nCitywide Green Tech Expo\nThe annual Green Tech Expo will take place at the Grand Convention Center from November 5 to 7. Industry leaders and entrepreneurs are invited to showcase innovative energy-saving technologies.\nRegistration deadline: October 20.`;
                          const p2 = `EMAIL CONFIRMATION\nTo: expo-registration@greentech.org\nFrom: mark.taylor@innovatech.com\nDate: October 18\nSubject: Booth Reservation for Green Tech Expo\n\nDear Organizing Committee,\nI would like to confirm our reservation for a standard demonstration booth at the upcoming expo. We have processed the payment via bank transfer today. Please find the receipt attached.`;
                          handleUpdateContextField(activePartIndex, cqIdx, 'paragraph', `${p1}\n\n--- BÀI ĐỌC 2 ---\n\n${p2}`);
                        }}
                        className="text-xs font-semibold text-[#111827] hover:text-[#1D4ED8] bg-white hover:bg-[#EFF6FF] px-2.5 py-1 rounded-[2px] border border-[#D1D5DB] transition-all inline-flex items-center gap-1 cursor-pointer"
                      >
                        Chèn mẫu 2 văn bản
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Văn bản 1 */}
                      <div className="space-y-2 p-3.5 rounded-[2px] bg-[#F8FAFC] border border-[#D1D5DB]">
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-semibold text-[#111111] flex items-center gap-1.5">
                            <span className="bg-[#1D4ED8] text-white px-1.5 py-0.5 rounded-[2px] text-[10px]">1</span>
                            <span>Văn bản 1 (Bài đọc đầu tiên)</span>
                          </label>
                          <span className="text-[11px] text-[#6B7280] font-medium">Email, Thông báo, Bài báo...</span>
                        </div>
                        <textarea
                          rows={6}
                          placeholder="Nhập nội dung Văn bản 1 (ví dụ: Email thông báo, thư mời, bản tin sự kiện)..."
                          value={doubleParts[0]}
                          onChange={(e) => handleUpdateDoublePart(cqIdx, 0, e.target.value)}
                          className="w-full p-3 rounded-[2px] border border-[#D1D5DB] text-xs leading-relaxed outline-none focus:border-[#1D4ED8] transition-all bg-white"
                        />
                      </div>

                      {/* Văn bản 2 */}
                      <div className="space-y-2 p-3.5 rounded-[2px] bg-[#F8FAFC] border border-[#D1D5DB]">
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-semibold text-[#111111] flex items-center gap-1.5">
                            <span className="bg-[#1D4ED8] text-white px-1.5 py-0.5 rounded-[2px] text-[10px]">2</span>
                            <span>Văn bản 2 (Bài đọc thứ hai)</span>
                          </label>
                          <span className="text-[11px] text-[#6B7280] font-medium">Lịch trình, Thư phản hồi, Hóa đơn...</span>
                        </div>
                        <textarea
                          rows={6}
                          placeholder="Nhập nội dung Văn bản 2 (ví dụ: Thư phản hồi, lịch trình, bảng biểu, mẫu đăng ký)..."
                          value={doubleParts[1]}
                          onChange={(e) => handleUpdateDoublePart(cqIdx, 1, e.target.value)}
                          className="w-full p-3 rounded-[2px] border border-[#D1D5DB] text-xs leading-relaxed outline-none focus:border-[#1D4ED8] transition-all bg-white"
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="bg-[#F8FAFC] border border-[#D1D5DB] p-3 rounded-[2px] flex items-center justify-between flex-wrap gap-2 text-xs text-[#111827]">
                      <span className="font-semibold flex items-center gap-1.5">
                        <BookOpen size={15} className="text-[#1D4ED8]" />
                        Cụm 3 bài đọc ba (Triple Passage): Soạn riêng Văn bản 1, Văn bản 2 và Văn bản 3 bên dưới.
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const p1 = `JOB ADVERTISEMENT\nPosition: Senior Project Architect\nCompany: Apex Design Studio\nLocation: Chicago, IL\nWe are looking for an experienced architect with at least 5 years of commercial design experience. Applicants must be proficient in AutoCAD and BIM software.\nApply by sending your resume to hr@apexdesign.com.`;
                          const p2 = `COVER LETTER AND EMAIL\nTo: hr@apexdesign.com\nFrom: sarah.jenkins@archimail.com\nDate: August 12\nSubject: Application for Senior Project Architect\n\nDear Hiring Manager,\nI am writing to express my strong interest in the Senior Project Architect role. With over 6 years leading commercial building projects in downtown Chicago, I am confident in my ability to contribute to Apex Design Studio.`;
                          const p3 = `INTERVIEW INVITATION\nTo: sarah.jenkins@archimail.com\nFrom: hr@apexdesign.com\nDate: August 15\nSubject: Interview Schedule\n\nDear Ms. Jenkins,\nWe were very impressed by your portfolio. We would like to invite you for an interview on Friday, August 22 at 10:00 AM at our downtown office. Please let us know if this time works for you.`;
                          handleUpdateContextField(activePartIndex, cqIdx, 'paragraph', `${p1}\n\n--- BÀI ĐỌC 2 ---\n\n${p2}\n\n--- BÀI ĐỌC 3 ---\n\n${p3}`);
                        }}
                        className="text-xs font-semibold text-[#111827] hover:text-[#1D4ED8] bg-white hover:bg-[#EFF6FF] px-2.5 py-1 rounded-[2px] border border-[#D1D5DB] transition-all inline-flex items-center gap-1 cursor-pointer"
                      >
                        Chèn mẫu 3 văn bản
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                      {/* Văn bản 1 */}
                      <div className="space-y-2 p-3 rounded-[2px] bg-[#F8FAFC] border border-[#D1D5DB]">
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-semibold text-[#111111] flex items-center gap-1">
                            <span className="bg-[#1D4ED8] text-white px-1.5 py-0.5 rounded-[2px] text-[10px]">1</span>
                            <span>Văn bản 1</span>
                          </label>
                          <span className="text-[11px] text-[#6B7280] font-medium">Quảng cáo / Bản tin</span>
                        </div>
                        <textarea
                          rows={6}
                          placeholder="Nội dung Văn bản 1 (Thông báo, Quảng cáo tuyển dụng, Quy định...)..."
                          value={tripleParts[0]}
                          onChange={(e) => handleUpdateTriplePart(cqIdx, 0, e.target.value)}
                          className="w-full p-2.5 rounded-[2px] border border-[#D1D5DB] text-xs leading-relaxed outline-none focus:border-[#1D4ED8] transition-all bg-white"
                        />
                      </div>

                      {/* Văn bản 2 */}
                      <div className="space-y-2 p-3 rounded-[2px] bg-[#F8FAFC] border border-[#D1D5DB]">
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-semibold text-[#111111] flex items-center gap-1">
                            <span className="bg-[#1D4ED8] text-white px-1.5 py-0.5 rounded-[2px] text-[10px]">2</span>
                            <span>Văn bản 2</span>
                          </label>
                          <span className="text-[11px] text-[#6B7280] font-medium">Email / Đơn từ</span>
                        </div>
                        <textarea
                          rows={6}
                          placeholder="Nội dung Văn bản 2 (Email gửi, đơn đăng ký, thư hỏi thăm...)..."
                          value={tripleParts[1]}
                          onChange={(e) => handleUpdateTriplePart(cqIdx, 1, e.target.value)}
                          className="w-full p-2.5 rounded-[2px] border border-[#D1D5DB] text-xs leading-relaxed outline-none focus:border-[#1D4ED8] transition-all bg-white"
                        />
                      </div>

                      {/* Văn bản 3 */}
                      <div className="space-y-2 p-3 rounded-[2px] bg-[#F8FAFC] border border-[#D1D5DB]">
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-semibold text-[#111111] flex items-center gap-1">
                            <span className="bg-[#1D4ED8] text-white px-1.5 py-0.5 rounded-[2px] text-[10px]">3</span>
                            <span>Văn bản 3</span>
                          </label>
                          <span className="text-[11px] text-[#6B7280] font-medium">Lịch trình / Đánh giá</span>
                        </div>
                        <textarea
                          rows={6}
                          placeholder="Nội dung Văn bản 3 (Lịch trình, hóa đơn, nhận xét review...)..."
                          value={tripleParts[2]}
                          onChange={(e) => handleUpdateTriplePart(cqIdx, 2, e.target.value)}
                          className="w-full p-2.5 rounded-[2px] border border-[#D1D5DB] text-xs leading-relaxed outline-none focus:border-[#1D4ED8] transition-all bg-white"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Hình ảnh đính kèm tùy chọn */}
                <div className="p-3.5 rounded-[2px] bg-[#F8FAFC] border border-[#D1D5DB] space-y-2">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <span className="text-xs font-semibold text-[#374151] flex items-center gap-1.5">
                      <ImageIcon size={14} className="text-[#1D4ED8]" />
                      Hình ảnh bài đọc (tùy chọn · nếu bài đọc là bảng biểu, hóa đơn, thông báo dạng ảnh):
                    </span>

                    <div className="flex items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[2px] text-xs font-semibold bg-white text-[#111827] hover:bg-[#EFF6FF] border border-[#D1D5DB] cursor-pointer transition-all">
                        <UploadCloud size={13} className="text-[#1D4ED8]" />
                        {uploadingKey === `${activePartIndex}-${cqIdx}-image` ? 'Đang tải lên...' : 'Tải ảnh từ máy'}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,.jpg,.jpeg,.png"
                          className="hidden"
                          disabled={uploadingKey === `${activePartIndex}-${cqIdx}-image`}
                          onChange={(e) => handleFileUpload(e, activePartIndex, cqIdx, 'image')}
                        />
                      </label>

                      <button
                        type="button"
                        onClick={() => toggleShowUrl(imageKey)}
                        className="text-xs text-[#4B5563] hover:text-[#1D4ED8] p-1 font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Link2 size={13} /> {showImageInput ? 'Ẩn URL' : 'Nhập URL'}
                      </button>
                    </div>
                  </div>

                  {showImageInput && (
                    <input
                      type="text"
                      placeholder="https://res.cloudinary.com/.../image.png"
                      value={cq.imageUrl || ''}
                      onChange={(e) =>
                        handleUpdateContextField(activePartIndex, cqIdx, 'imageUrl', e.target.value)
                      }
                      className="w-full px-3 py-1.5 rounded-[2px] border border-[#D1D5DB] bg-white text-xs outline-none focus:border-[#1D4ED8]"
                    />
                  )}

                  {cq.imageUrl && (
                    <div className="mt-2 relative inline-block">
                      <img
                        src={cq.imageUrl}
                        alt={`Minh họa bài đọc #${cqIdx + 1}`}
                        className="h-28 object-contain rounded-[2px] border border-[#D1D5DB] bg-white p-1"
                        onError={(e) => (e.target.style.display = 'none')}
                      />
                    </div>
                  )}
                </div>

                {/* Danh sách các câu hỏi con của bài đọc này */}
                <div className="space-y-4 pt-1">
                  <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-2">
                    <span className="text-xs font-semibold text-[#111111] flex items-center gap-2">
                      <Layers size={14} className="text-[#1D4ED8]" />
                      <span>{qCount} câu hỏi trắc nghiệm của Bài đọc #{cqIdx + 1} (Câu {startQ} – {endQ})</span>
                    </span>

                    {qCount < 5 && (
                      <button
                        type="button"
                        onClick={() => handleAddQuestion(activePartIndex, cqIdx)}
                        className="text-xs font-semibold text-[#1D4ED8] hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Plus size={13} /> Thêm câu hỏi
                      </button>
                    )}
                  </div>

                  <div className="space-y-4">
                    {(cq.questions || []).map((q, qIdx) => {
                      const itemQNum = startQ + qIdx;
                      return (
                        <div
                          key={qIdx}
                          className="bg-[#F8FAFC] rounded-[2px] border border-[#D1D5DB] p-4 space-y-3"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-[#1D4ED8] bg-[#EFF6FF] px-2.5 py-0.5 rounded-[2px] border border-[#BFDBFE]">
                              Câu #{itemQNum}
                            </span>

                            {cq.questions.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleRemoveQuestion(activePartIndex, cqIdx, qIdx)}
                                className="text-xs text-[#B91C1C] hover:text-[#991B1B] cursor-pointer"
                                title="Xóa câu này"
                              >
                                <Trash2 size={13} />
                              </button>
                            )}
                          </div>

                          {/* Nội dung câu hỏi trắc nghiệm */}
                          <input
                            type="text"
                            required
                            placeholder={`Nội dung câu hỏi #${itemQNum} (ví dụ: What is the main purpose of the article?)...`}
                            value={q.questionContent || ''}
                            onChange={(e) =>
                              handleUpdateQuestionField(
                                activePartIndex,
                                cqIdx,
                                qIdx,
                                'questionContent',
                                e.target.value
                              )
                            }
                            className="w-full px-3 py-2 rounded-[2px] border border-[#D1D5DB] bg-white text-xs font-semibold text-[#111111] outline-none focus:border-[#1D4ED8]"
                          />

                          {/* 4 Lựa chọn A, B, C, D */}
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                            {[
                              { key: 'optionA', label: 'A', val: q.optionA || '', placeholder: 'Lựa chọn A' },
                              { key: 'optionB', label: 'B', val: q.optionB || '', placeholder: 'Lựa chọn B' },
                              { key: 'optionC', label: 'C', val: q.optionC || '', placeholder: 'Lựa chọn C' },
                              { key: 'optionD', label: 'D', val: q.optionD || '', placeholder: 'Lựa chọn D' },
                            ].map((opt) => (
                              <div
                                key={opt.key}
                                className="flex items-center gap-2 bg-white px-2.5 py-1.5 rounded-[2px] border border-[#D1D5DB] focus-within:border-[#1D4ED8]"
                              >
                                <span
                                  className={`w-5 h-5 rounded-[2px] font-semibold text-[11px] flex items-center justify-center shrink-0 border ${q.correctAnswer === opt.label
                                    ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                                    : 'bg-[#F8FAFC] text-[#374151] border-[#D1D5DB]'
                                    }`}
                                >
                                  {opt.label}.
                                </span>
                                <input
                                  type="text"
                                  placeholder={opt.placeholder}
                                  value={opt.val}
                                  onChange={(e) =>
                                    handleUpdateQuestionField(
                                      activePartIndex,
                                      cqIdx,
                                      qIdx,
                                      opt.key,
                                      e.target.value
                                    )
                                  }
                                  className="flex-1 bg-transparent text-xs text-[#111111] outline-none"
                                />
                              </div>
                            ))}
                          </div>

                          {/* Đáp án đúng & Lời giải thích */}
                          <div className="flex items-center justify-between flex-wrap gap-2 pt-2 border-t border-[#D1D5DB]">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-semibold text-[#374151]">Đáp án đúng:</span>
                              <div className="flex items-center bg-white p-0.5 rounded-[2px] border border-[#D1D5DB] gap-1">
                                {['A', 'B', 'C', 'D'].map((opt) => {
                                  const isSelected = (q.correctAnswer || 'A') === opt;
                                  return (
                                    <button
                                      key={opt}
                                      type="button"
                                      onClick={() =>
                                        handleUpdateQuestionField(
                                          activePartIndex,
                                          cqIdx,
                                          qIdx,
                                          'correctAnswer',
                                          opt
                                        )
                                      }
                                      className={`w-7 h-6 rounded-[2px] font-semibold text-xs transition-all flex items-center justify-center cursor-pointer ${isSelected
                                        ? 'bg-[#1D4ED8] text-white'
                                        : 'text-[#374151] hover:bg-[#F8FAFC]'
                                        }`}
                                    >
                                      {opt}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            <div className="flex-1 min-w-[240px]">
                              <input
                                type="text"
                                placeholder={`Giải thích câu #${itemQNum}...`}
                                value={q.explanation || ''}
                                onChange={(e) =>
                                  handleUpdateQuestionField(
                                    activePartIndex,
                                    cqIdx,
                                    qIdx,
                                    'explanation',
                                    e.target.value
                                  )
                                }
                                className="w-full px-2.5 py-1 rounded-[2px] border border-[#D1D5DB] bg-white text-xs outline-none focus:border-[#1D4ED8]"
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Thanh công cụ dưới cùng Part 7 */}
        {p7ItemsMeta.reduce((acc, item) => acc + item.qCount, 0) < 54 && (
          <div className="p-4 rounded-[2px] border border-[#D1D5DB] bg-[#F8FAFC] flex items-center justify-between flex-wrap gap-3">
            <span className="text-xs font-semibold text-[#111827]">
              Part 7 hiện có {activePart.contextQuestions.length} bài đọc ({p7ItemsMeta.reduce((acc, item) => acc + item.qCount, 0)} / 54 câu).
            </span>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => handleAddContextQuestion(activePartIndex)}
                className="btn btn-primary btn-sm text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Plus size={14} /> Thêm bài đọc #{activePart.contextQuestions.length + 1}
              </button>
              <button
                type="button"
                onClick={handleResetPart7To54}
                className="btn btn-outline btn-sm text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <RotateCcw size={14} /> Tạo đủ 54 câu Part 7
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="admin-page test-management-page min-h-screen pb-12">
      {toast && <Toast type={toast.type} message={toast.message} onClose={() => setToast(null)} />}

      <AdminPageHeader
        eyebrow={classroomId ? 'Đề riêng lớp học' : 'Khu vực quản trị'}
        eyebrowIcon={BookOpen}
        title="Quản lý đề thi TOEIC"
        description={`Soạn thảo, khởi tạo câu hỏi và cập nhật bộ đề thi thử cho học viên (${totalElements} đề thi hiện có).`}
        showTabs={!classroomId}
        bannerImage={testStudioBanner}
        actions={
          <>
            {!classroomId && (
              <Link
                to="/courses"
                className="btn btn-outline btn-sm inline-flex items-center gap-1.5 bg-white hover:bg-[#F8FAFC] text-[#111827] border-[#D1D5DB]"
              >
                <ExternalLink size={15} /> Xem thư viện học viên
              </Link>
            )}
            <button
              type="button"
              className="test-studio-create btn btn-sm inline-flex items-center gap-1.5 font-semibold px-4 py-2"
              onClick={handleOpenCreateModal}
            >
              <Plus size={16} /> Soạn đề {classroomId ? 'riêng mới' : 'thi mới'}
            </button>
          </>
        }
      />

      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">

        {/* Filter & Search Bar */}
        <div className="test-studio-filters space-y-3 mb-6">
          {/* Status Segmented Tabs */}
          <div className="test-studio-status-tabs flex items-center gap-2.5 flex-wrap">
            <button
              type="button"
              onClick={() => {
                setStatusTab('PUBLISHED');
                setCurrentPage(1);
              }}
              className={`test-studio-status px-4 py-2 font-semibold text-sm inline-flex items-center gap-2 ${statusTab === 'PUBLISHED' ? 'is-active' : ''
                }`}
            >
              1. Đề đã xuất bản
            </button>
            <button
              type="button"
              onClick={() => {
                setStatusTab('DRAFT');
                setCurrentPage(1);
              }}
              className={`test-studio-status px-4 py-2 font-semibold text-sm inline-flex items-center gap-2 ${statusTab === 'DRAFT' ? 'is-active' : ''
                }`}
            >
              2. Đề bản nháp
            </button>
          </div>

          <div className="test-studio-filterbar p-4 flex items-center justify-between gap-4 flex-wrap">
            <div className="relative flex-1 min-w-[260px]">
              <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6B7280]" />
              <input
                type="text"
                placeholder={`Tìm kiếm đề thi ${statusTab === 'PUBLISHED' ? 'đã xuất bản' : 'bản nháp'}`}
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="test-studio-input w-full pl-10 pr-4 py-2 text-sm"
              />
            </div>

            <div className="flex items-end gap-3 flex-wrap">
              <label className="flex flex-col gap-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Sắp xếp theo
                </span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="test-studio-select px-3 py-2 text-sm font-medium min-w-[140px]"
                >
                  <option value="createdAt">Ngày tạo</option>
                  <option value="titleTest">Tên đề thi</option>
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Thứ tự
                </span>
                <select
                  value={direction}
                  onChange={(e) => setDirection(e.target.value)}
                  className="test-studio-select px-3 py-2 text-sm font-medium min-w-[155px]"
                >
                  <option value="DESC">Mới nhất trước</option>
                  <option value="ASC">Cũ nhất trước</option>
                </select>
              </label>

              <button
                type="button"
                className="btn btn-outline btn-sm self-end"
                onClick={() => fetchTests(true)}
                title="Làm mới dữ liệu"
                aria-label="Làm mới dữ liệu"
              >
                <RefreshCw size={15} />
              </button>
            </div>
          </div>
        </div>

        {/* Tests Data Table */}
        <div className="test-studio-list overflow-hidden">
          {loading ? (
            <div className="text-center py-16">
              <div className="test-studio-spinner w-10 h-10 mx-auto mb-3" />
              <p className="text-[#4B5563] text-sm">Đang nạp danh sách đề thi từ cơ sở dữ liệu...</p>
            </div>
          ) : tests.length === 0 ? (
            <div className="text-center py-16 px-4">
              <BookOpen size={48} className="text-[#9CA3AF] mx-auto mb-3" />
              <h3 className="text-base font-semibold text-[#111827] mb-1.5">
                Chưa có đề thi nào trong mục "{statusTab === 'PUBLISHED' ? 'Đã xuất bản' : 'Bản nháp'}"
              </h3>
              <p className="text-[#4B5563] text-sm mb-4">
                {searchInput
                  ? `Không tìm thấy bài thi phù hợp với từ khóa "${searchInput}".`
                  : 'Hãy bấm nút bên dưới để soạn thảo đề thi mới.'}
              </p>
              <button
                type="button"
                className="btn btn-primary btn-sm inline-flex items-center gap-1.5"
                onClick={handleOpenCreateModal}
              >
                <Plus size={15} /> Soạn đề thi đầu tiên
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="test-studio-table w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-[#D1D5DB] text-[#111827] font-semibold text-sm">
                    <th className="px-2.5 py-3.5 w-12 text-center whitespace-nowrap">STT</th>
                    <th className="px-3 py-3.5 min-w-[200px]">Tên bộ đề thi</th>
                    <th className="px-3 py-3.5 whitespace-nowrap">Trạng thái</th>
                    <th className="px-3 py-3.5 whitespace-nowrap">Thời lượng</th>
                    <th className="px-3 py-3.5 whitespace-nowrap">Ngày tạo</th>
                    <th className="px-3 py-3.5 text-right whitespace-nowrap">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {tests.map((test, index) => {
                    const stt = (currentPage - 1) * pageSize + index + 1;
                    const createdStr = test.createdAt
                      ? new Date(test.createdAt).toLocaleDateString('vi-VN')
                      : 'Hệ thống';
                    const isPublished = test.status === 'PUBLISHED';

                    return (
                      <tr
                        key={test.id}
                        className="border-b border-[#E5E7EB] hover:bg-[#F8FAFC] transition-colors"
                      >
                        <td className="px-2.5 py-4 text-center font-semibold text-[#6B7280] tabular-nums whitespace-nowrap">
                          {stt.toString().padStart(2, '0')}
                        </td>
                        <td className="px-3 py-4">
                          <div className="flex items-center gap-3">
                            {test.coverImageUrl ? (
                              <img
                                src={test.coverImageUrl}
                                alt={test.titleTest}
                                className="w-10 h-10 rounded-[2px] object-cover border border-[#D1D5DB] shrink-0"
                              />
                            ) : (
                              <div
                                className={`w-10 h-10 rounded-[2px] flex items-center justify-center shrink-0 border ${isPublished
                                  ? 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]'
                                  : 'bg-[#F8FAFC] text-[#4B5563] border-[#D1D5DB]'
                                  }`}
                              >
                                <FileText size={18} />
                              </div>
                            )}
                            <div className="min-w-0">
                              <div className="font-semibold text-[#111111] text-[15px] leading-snug">{test.titleTest}</div>
                              <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                                {test.isVip && (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-[2px] text-xs font-semibold bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE] whitespace-nowrap">
                                    VIP · {Number(test.vipPriceVnd || 0).toLocaleString('vi-VN')} ₫
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-4 whitespace-nowrap">
                          {isPublished ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[2px] text-xs font-semibold bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE] whitespace-nowrap">
                              Đã xuất bản
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[2px] text-xs font-semibold bg-[#F8FAFC] text-[#374151] border border-[#D1D5DB] whitespace-nowrap">
                              <Clock size={13} /> Bản nháp
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-4 text-[#4B5563] whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                            120 phút
                          </span>
                        </td>
                        <td className="px-3 py-4 text-[#4B5563] whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5 whitespace-nowrap tabular-nums">
                            <Calendar size={14} className="shrink-0" /> {createdStr}
                          </span>
                        </td>
                        <td className="px-3 py-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1 whitespace-nowrap">

                            {isPublished ? (
                              <button
                                type="button"
                                title="Thu hồi về bản nháp (ẩn khỏi học viên)"
                                className="btn btn-sm btn-outline px-2.5 py-1.5 text-[#374151] border-[#D1D5DB] hover:bg-[#F8FAFC] font-semibold inline-flex items-center gap-1 text-xs whitespace-nowrap"
                                onClick={() => handleTogglePublish(test)}
                                disabled={actionLoading}
                              >
                                <RotateCcw size={13} /> Chuyển về bản nháp
                              </button>
                            ) : (
                              <button
                                type="button"
                                title="Xuất bản đề thi (học viên có thể làm bài)"
                                className="btn btn-sm btn-outline px-2.5 py-1.5 text-[#1D4ED8] border-[#BFDBFE] hover:bg-[#EFF6FF] font-semibold inline-flex items-center gap-1 text-xs whitespace-nowrap"
                                onClick={() => handleTogglePublish(test)}
                                disabled={actionLoading}
                              >
                                <CheckCircle2 size={13} /> Xuất bản
                              </button>
                            )}
                            <button
                              type="button"
                              className="btn btn-sm btn-outline px-2.5 py-1.5 gap-1 font-semibold inline-flex items-center text-xs text-[#1D4ED8] border-[#BFDBFE] hover:bg-[#EFF6FF] whitespace-nowrap"
                              onClick={() => handleOpenEditModal(test)}
                            >
                              <Edit2 size={13} /> Sửa đề
                            </button>
                            {isAdmin && (
                              <button
                                type="button"
                                className="btn btn-sm btn-outline px-2.5 py-1.5 gap-1 font-semibold inline-flex items-center text-xs text-[#B91C1C] border-[#FECACA] hover:bg-[#FEF2F2] whitespace-nowrap"
                                onClick={() => handleOpenDeleteModal(test)}
                              >
                                <Trash2 size={13} /> Xóa đề
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {!loading && totalPages > 1 && (
            <div className="p-4 border-t border-[#D1D5DB] flex justify-center">
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={(page) => setCurrentPage(page)}
              />
            </div>
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* TRÌNH SOẠN THẢO ĐỀ THI TOÀN MÀN HÌNH (TẠO MỚI & CHỈNH SỬA — KHÔNG BACKDROP) */}
      {/* ========================================================================= */}
      {builderOpen && (
        <div
          className="test-builder-modal test-builder-fullscreen"
          role="region"
          aria-label={
            builderMode === 'create'
              ? (classroomId ? 'Soạn thảo đề TOEIC riêng cho lớp học' : 'Soạn thảo và Khởi tạo đề thi TOEIC mới')
              : `Chỉnh sửa và Cập nhật đề thi: ${formTitle || selectedTest?.titleTest || 'Đang tải đề…'}`
          }
        >
          {/* FIXED FULLSCREEN TOP WORKSPACE BAR */}
          <header className="test-builder-fullscreen-header">
            <div className="test-builder-fullscreen-header-inner">
              <div className="flex items-center gap-3 min-w-0 flex-wrap">
                <button
                  type="button"
                  onClick={handleCloseBuilder}
                  disabled={actionLoading}
                  className="px-3 py-1.5 text-xs font-semibold rounded-[2px] bg-white hover:bg-[#F8FAFC] text-[#111827] border border-[#D1D5DB] hover:border-[#1D4ED8] transition-all inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                  title="Quay lại danh sách đề thi"
                >
                  <ArrowLeft size={14} />
                  <span>Quay lại danh sách</span>
                </button>

                <div className="h-5 w-[1px] bg-[#D1D5DB] hidden sm:block shrink-0" />

                <span className="text-xs font-semibold px-2.5 py-1 rounded-[2px] border border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8] inline-flex items-center gap-1.5 shrink-0">
                  {builderMode === 'create' ? (
                    <>
                      <PlusCircle size={13} /> Đề mới
                    </>
                  ) : (
                    <>
                      <Edit2 size={13} /> Chỉnh sửa đề
                    </>
                  )}
                </span>

                <h2 className="m-0 text-base font-bold text-[#111111] truncate max-w-[320px]">
                  {formTitle || selectedTest?.titleTest || (classroomId ? 'Đề TOEIC riêng cho lớp học' : 'Đề thi TOEIC mới')}
                </h2>

                <span
                  className={`text-xs font-semibold px-2.5 py-1 rounded-[2px] border inline-flex items-center gap-1 shrink-0 ${formStatus === 'PUBLISHED'
                    ? 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]'
                    : 'bg-[#F8FAFC] text-[#374151] border-[#D1D5DB]'
                    }`}
                >
                  {formStatus === 'PUBLISHED' ? (
                    <>
                      <CheckCircle2 size={12} /> Xuất bản
                    </>
                  ) : (
                    <>
                      <Clock size={12} /> Bản nháp
                    </>
                  )}
                </span>

                {/* Trạng thái nạp dữ liệu & Auto-Save chính xác */}
                {isLoadingTestDetail ? (
                  <span className="text-xs text-[#1D4ED8] flex items-center gap-1.5 font-medium">
                    <RefreshCw size={12} className="animate-spin" /> Đang tải dữ liệu...
                  </span>
                ) : autoSaveState.status === 'saving' ? (
                  <span className="text-xs text-[#4B5563] flex items-center gap-1.5 font-medium">
                    <RefreshCw size={12} className="animate-spin" /> Đang lưu...
                  </span>
                ) : autoSaveState.status === 'unsaved' ? (
                  <span
                    className="text-xs text-[#B45309] flex items-center gap-1.5 font-medium"
                    title="Có thay đổi mới, trình duyệt sẽ tự lưu tạm sau vài giây"
                  >
                    <span className="inline-block h-2 w-2 rounded-full bg-[#D97706]" /> Chưa lưu
                  </span>
                ) : autoSaveState.status === 'saved' && autoSaveState.savedAt ? (
                  <span
                    className="text-xs text-[#4B5563] flex items-center gap-1 font-medium"
                    title="Đã tự lưu tạm trên trình duyệt"
                  >
                    <Check size={13} className="text-[#1D4ED8]" /> Đã lưu tạm ({autoSaveState.savedAt.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })})
                  </span>
                ) : autoSaveState.status === 'synced_server' && autoSaveState.savedAt ? (
                  <span
                    className="text-xs text-[#1D4ED8] bg-[#EFF6FF] border border-[#BFDBFE] px-2.5 py-0.5 rounded-[2px] flex items-center gap-1 font-semibold"
                    title="Đã lưu bản nháp vào hệ thống"
                  >
                    <CheckCircle2 size={12} className="text-[#1D4ED8]" /> Đã lưu ({autoSaveState.savedAt.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })})
                  </span>
                ) : null}
              </div>

              <div className="flex items-center gap-2 flex-wrap shrink-0">
                {builderMode === 'edit' && (
                  <button
                    type="button"
                    onClick={handleReloadFromServer}
                    disabled={actionLoading || isLoadingTestDetail}
                    title="Tải lại dữ liệu gốc của đề thi"
                    className="px-3 py-1.5 text-xs font-semibold rounded-[2px] bg-white hover:bg-[#F8FAFC] text-[#111827] border border-[#D1D5DB] transition-all inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw size={13} className="text-[#4B5563]" />
                    Khôi phục bản gốc
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleSaveExam(null, 'DRAFT', true)}
                  disabled={actionLoading || isLoadingTestDetail}
                  title="Lưu bản nháp (Ctrl+S) và tiếp tục soạn thảo"
                  className="px-3.5 py-1.5 text-xs font-semibold rounded-[2px] bg-white hover:bg-[#F8FAFC] text-[#111827] border border-[#D1D5DB] hover:border-[#1D4ED8] transition-all inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Clock size={13} className="text-[#4B5563]" />
                  {actionLoading ? 'Đang lưu...' : 'Lưu bản nháp'}
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveExam(null, 'PUBLISHED', false)}
                  disabled={actionLoading || isLoadingTestDetail}
                  title="Kiểm tra và xuất bản đề thi"
                  className="px-4 py-1.5 text-xs font-semibold rounded-[2px] bg-[#1D4ED8] hover:bg-[#1E40AF] text-white border border-[#1D4ED8] transition-all inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 size={13} />
                  {builderMode === 'edit' ? 'Lưu và Xuất bản' : 'Xuất bản đề thi'}
                </button>
              </div>
            </div>
          </header>

          {/* FULLSCREEN SCROLLABLE WORKSPACE BODY */}
          <div className="test-builder-fullscreen-body">
            <form
              onSubmit={handleSaveExam}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && e.target.tagName === 'INPUT') {
                  e.preventDefault();
                }
              }}
              noValidate
              className="test-builder-form test-builder-fullscreen-container flex flex-col gap-5"
            >

              {/* BANNER KHÔI PHỤC BẢN NHÁP TỰ ĐỘNG LƯU TRÌNH DUYỆT NẾU CÓ */}
              {recoverableDraft && (
                <div className="bg-[#F8FAFC] border border-[#D1D5DB] border-l-4 border-l-[#1D4ED8] text-[#111827] px-4 py-3 rounded-[2px] flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2.5">
                    <Clock size={16} className="text-[#1D4ED8] shrink-0" />
                    <div className="text-xs">
                      <span className="font-semibold">Bạn có bản nháp đang soạn dở trên trình duyệt:</span> "{recoverableDraft.formTitle || 'Chưa đặt tên'}" lúc{' '}
                      <span className="font-semibold">
                        {recoverableDraft.savedAt ? new Date(recoverableDraft.savedAt).toLocaleTimeString('vi-VN') : ''}
                      </span>{' '}
                      ngày {recoverableDraft.savedAt ? new Date(recoverableDraft.savedAt).toLocaleDateString('vi-VN') : ''}.
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleRestoreDraft}
                      className="px-3 py-1.5 bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold rounded-[2px] transition-all cursor-pointer"
                    >
                      Tiếp tục bản nháp
                    </button>
                    <button
                      type="button"
                      onClick={handleDismissDraft}
                      className="px-3 py-1.5 bg-white hover:bg-[#F8FAFC] text-[#374151] text-xs font-semibold rounded-[2px] border border-[#D1D5DB] transition-all cursor-pointer"
                    >
                      Bỏ qua
                    </button>
                  </div>
                </div>
              )}

              {/* Test Basic Info & Status */}
              <div className="test-builder-basic-info space-y-5">
                {/* Section Title */}
                <div className="flex items-center justify-between border-b border-[#D1D5DB] pb-3.5 flex-wrap gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-[2px] bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE] flex items-center justify-center shrink-0">
                      <FileText size={16} />
                    </div>
                    <div>
                      <h3 className="m-0 text-base font-semibold text-[#111111]">
                        Thông tin đề thi
                      </h3>
                      <p className="m-0 text-xs text-[#4B5563]">
                        Tên đề, ảnh bìa và cài đặt hiển thị
                      </p>
                    </div>
                  </div>
                  {builderMode === 'edit' && selectedTest?.id && (
                    <span className="text-xs font-mono text-[#4B5563] bg-[#F8FAFC] border border-[#D1D5DB] px-2.5 py-1 rounded-[2px]">
                      Mã đề: {selectedTest.id.slice(0, 8)}
                    </span>
                  )}
                </div>

                {/* Title Input */}
                <div>
                  <label className="block text-sm font-semibold text-[#111827] mb-1.5">
                    Tên đề thi <span className="text-[#DC2626]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ví dụ: ETS TOEIC 2026 - Test 11"
                    value={formTitle}
                    onChange={(e) => {
                      setFormTitle(e.target.value);
                      markDirty();
                    }}
                    className="w-full px-4 py-2.5 rounded-[2px] border border-[#D1D5DB] text-base font-semibold text-[#111111] bg-white outline-none focus:border-[#1D4ED8]"
                  />
                </div>

                {/* Two-Column Grid: Cover Image + VIP/Status Settings */}
                <div className="grid gap-5 lg:grid-cols-12">
                  {/* Left Column: Cover Image Card */}
                  <div className="lg:col-span-7 grid gap-4 rounded-[2px] border border-[#D1D5DB] bg-[#F8FAFC] p-4 sm:grid-cols-[minmax(0,1fr)_220px] items-center">
                    <div className="min-w-0 space-y-3">
                      <div>
                        <p className="mb-1 text-sm font-semibold text-[#111111] flex items-center gap-1.5">
                          <ImageIcon size={15} className="text-[#1D4ED8]" />
                          Ảnh bìa đề thi
                        </p>
                        <p className="text-xs text-[#4B5563] leading-relaxed m-0">
                          {formCoverImageUrl
                            ? 'Đã tải ảnh bìa riêng cho đề thi. Bạn có thể chọn ảnh khác hoặc gỡ để dùng ảnh mặc định.'
                            : 'Chưa có ảnh bìa riêng. Hệ thống sẽ dùng ảnh mặc định nếu để trống.'}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <label className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-[2px] border border-[#D1D5DB] bg-white px-3.5 py-2 text-xs font-semibold text-[#111827] hover:bg-[#F8FAFC] hover:border-[#1D4ED8] transition-all">
                          <UploadCloud size={15} className="mr-1.5 text-[#1D4ED8]" aria-hidden="true" />
                          {uploadingKey === 'test-cover' ? 'Đang tải ảnh…' : 'Chọn ảnh từ máy'}
                          <input
                            type="file"
                            accept="image/jpeg,image/png"
                            className="sr-only"
                            onChange={handleCoverImageUpload}
                            disabled={uploadingKey === 'test-cover'}
                          />
                        </label>
                        {formCoverImageUrl && (
                          <button
                            type="button"
                            onClick={() => {
                              setFormCoverImageUrl('');
                              setCoverImagePreviewUrl('');
                              setFormClearCoverImage(true);
                              markDirty();
                            }}
                            className="min-h-10 px-3 py-1.5 rounded-[2px] border border-[#FECACA] bg-[#FEF2F2] text-xs font-semibold text-[#B91C1C] hover:bg-[#FEE2E2] transition-all"
                          >
                            Gỡ ảnh bìa
                          </button>
                        )}
                        <span className="text-xs text-[#6B7280]">JPEG hoặc PNG · tối đa 5 MB</span>
                      </div>
                    </div>

                    <div className="relative flex h-40 max-h-40 items-center justify-center overflow-hidden rounded-[2px] border border-[#D1D5DB] bg-white p-1.5">
                      {coverImagePreviewUrl || formCoverImageUrl ? (
                        <img
                          src={coverImagePreviewUrl || formCoverImageUrl}
                          alt="Xem trước ảnh bìa đề thi"
                          className="test-cover-preview-img h-full w-full object-cover"
                        />
                      ) : (
                        <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden text-center p-3 bg-[#F8FAFC]">
                          <BookOpen size={20} className="text-[#4B5563] mb-1" />
                          <span className="text-xs font-semibold text-[#111827]">Ảnh bìa mặc định</span>
                          <span className="text-[11px] text-[#6B7280]">Chưa tải ảnh riêng</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right Column: VIP & Publish Status */}
                  <div className="lg:col-span-5 flex flex-col justify-between gap-4 rounded-[2px] border border-[#D1D5DB] bg-[#F8FAFC] p-4">
                    {!classroomId && (
                      <div className="space-y-3 border-b border-[#D1D5DB] pb-3.5">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <label className="flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-[#111111]">
                              <input
                                type="checkbox"
                                checked={formIsVip}
                                onChange={(event) => {
                                  setFormIsVip(event.target.checked);
                                  if (!event.target.checked) setFormVipPriceVnd('');
                                  markDirty();
                                }}
                                className="h-4 w-4 accent-[#1D4ED8] rounded-[2px]"
                              />
                              Đề thi VIP (Có thu phí)
                            </label>
                            <p className="text-xs text-[#4B5563] mt-0.5 mb-0 pl-6">
                              Học viên cần thanh toán qua PayOS để mở khóa đề này
                            </p>
                          </div>
                          <span
                            className={`text-xs font-semibold px-2 py-0.5 rounded-[2px] border ${formIsVip
                              ? 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]'
                              : 'bg-white text-[#4B5563] border-[#D1D5DB]'
                              }`}
                          >
                            {formIsVip ? 'Đề VIP' : 'Miễn phí'}
                          </span>
                        </div>

                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label className="text-xs font-semibold text-[#374151]">
                              Giá đề thi (VNĐ)
                            </label>
                            {formIsVip && formVipPriceVnd && Number(formVipPriceVnd) > 0 && (
                              <span className="text-xs font-mono font-semibold text-[#1D4ED8]">
                                {Number(formVipPriceVnd).toLocaleString('vi-VN')} ₫
                              </span>
                            )}
                          </div>
                          <input
                            type="number"
                            min="1"
                            max="99999999"
                            step="1"
                            required={formIsVip}
                            disabled={!formIsVip}
                            value={formVipPriceVnd}
                            onChange={(event) => {
                              setFormVipPriceVnd(event.target.value);
                              markDirty();
                            }}
                            placeholder={formIsVip ? 'Nhập giá đề thi...' : 'Chỉ nhập được giá khi tich vào đề VIP'}
                            className="w-full rounded-[2px] border border-[#D1D5DB] bg-white px-3 py-2 text-sm font-semibold text-[#111111] disabled:bg-[#F1F1F1] disabled:text-[#6B7280]"
                          />
                        </div>
                      </div>
                    )}

                    {/* Publish / Draft Toggle */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-[#111827]">
                          Trạng thái hiển thị
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5 rounded-[2px] p-1 bg-white border border-[#D1D5DB]">
                        <button
                          type="button"
                          className={`px-3 py-2 text-xs font-semibold rounded-[2px] transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer ${formStatus === 'PUBLISHED'
                            ? 'bg-[#1D4ED8] text-white'
                            : 'bg-white text-[#374151] hover:bg-[#F8FAFC]'
                            }`}
                          onClick={() => {
                            setFormStatus('PUBLISHED');
                            markDirty();
                          }}
                        >
                          <CheckCircle2 size={13} /> Xuất bản
                        </button>
                        <button
                          type="button"
                          className={`px-3 py-2 text-xs font-semibold rounded-[2px] transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer ${formStatus === 'DRAFT'
                            ? 'bg-[#111827] text-white'
                            : 'bg-white text-[#374151] hover:bg-[#F8FAFC]'
                            }`}
                          onClick={() => {
                            setFormStatus('DRAFT');
                            markDirty();
                          }}
                        >
                          <Clock size={13} /> Bản nháp
                        </button>
                      </div>
                      <p className="text-xs text-[#4B5563] m-0">
                        {formStatus === 'PUBLISHED'
                          ? 'Hiển thị trong thư viện đề thi ngay sau khi lưu.'
                          : 'Lưu ở mục Bản nháp để hoàn thiện sau.'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* ========================================================================= */}
              {/* KHUNG CẤU TRÚC & ĐIỀU HƯỚNG PHẦN THI (PART 1 – PART 7)                    */}
              {/* ========================================================================= */}
              <div className="test-builder-guide space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-3">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="test-builder-guide-label text-xs">
                      Mẫu đề nhanh
                    </span>
                    <span className="test-builder-guide-summary font-semibold text-sm text-[#111111]">
                      Tạo nhanh khung câu hỏi theo định dạng bài thi TOEIC
                    </span>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={handleApplyFullETSTest}
                      className="px-3 py-1.5 rounded-[2px] text-xs font-semibold bg-[#1D4ED8] hover:bg-[#1E40AF] text-white border border-[#1D4ED8] transition-all inline-flex items-center gap-1.5 cursor-pointer"
                      title="Tạo khung đầy đủ 7 Part với 200 câu hỏi"
                    >
                      Full Test (200 câu)
                    </button>
                    <button
                      type="button"
                      onClick={handleResetToListening100Blank}
                      className="px-3 py-1.5 rounded-[2px] text-xs font-semibold bg-white hover:bg-[#F8FAFC] text-[#111827] border border-[#D1D5DB] transition-all inline-flex items-center gap-1.5 cursor-pointer"
                      title="Tạo khung 100 câu phần Nghe (Part 1 – Part 4)"
                    >
                      <Headphones size={13} className="text-[#1D4ED8]" /> Phần Nghe (100 câu)
                    </button>
                    <button
                      type="button"
                      onClick={handleResetToReading100Blank}
                      className="px-3 py-1.5 rounded-[2px] text-xs font-semibold bg-white hover:bg-[#F8FAFC] text-[#111827] border border-[#D1D5DB] transition-all inline-flex items-center gap-1.5 cursor-pointer"
                      title="Tạo khung 100 câu phần Đọc (Part 5 – Part 7)"
                    >
                      <FileText size={13} className="text-[#1D4ED8]" /> Phần Đọc (100 câu)
                    </button>
                    <button
                      type="button"
                      onClick={handleApplyMiniETSTest}
                      className="px-3 py-1.5 rounded-[2px] text-xs font-semibold bg-white hover:bg-[#F8FAFC] text-[#111827] border border-[#D1D5DB] transition-all inline-flex items-center gap-1.5 cursor-pointer"
                      title="Tạo khung Mini Test 50 câu rút gọn"
                    >
                      Mini Test (50 câu)
                    </button>
                    <button
                      type="button"
                      onClick={() => setEtsGuideOpen(true)}
                      className="px-3 py-1.5 rounded-[2px] text-xs font-semibold bg-white hover:bg-[#F8FAFC] text-[#4B5563] border border-[#D1D5DB] transition-all inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <BookOpen size={13} className="text-[#1D4ED8]" /> Cấu trúc đề
                    </button>
                  </div>
                </div>

                {/* Live Progress Bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#374151]">
                    <span>
                      Tổng số câu: <strong className="text-[#111111] text-sm">{etsMetrics.totalCount}</strong> / 200 câu
                      {etsMetrics.isFullETS ? (
                        <span className="text-[#1D4ED8] ml-2 font-semibold">· Đủ 200 câu</span>
                      ) : (
                        <span className="text-[#4B5563] ml-2 font-normal">
                          (Nghe: {etsMetrics.listeningCount}/100 · Đọc: {etsMetrics.readingCount}/100)
                        </span>
                      )}
                    </span>
                    <span className="text-[#1D4ED8] font-mono font-semibold">
                      {Math.min(100, Math.round((etsMetrics.totalCount / 200) * 100))}%
                    </span>
                  </div>
                  <div className="w-full bg-[#E5E7EB] rounded-[2px] h-2 overflow-hidden">
                    <div
                      className="bg-[#1D4ED8] h-full transition-all duration-300"
                      style={{ width: `${Math.min(100, (etsMetrics.totalCount / 200) * 100)}%` }}
                    />
                  </div>
                </div>

                {/* Unified Part Tabs & Missing Part Adder */}
                <div className="pt-1 space-y-2">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <span className="text-xs font-semibold text-[#374151]">
                      Danh sách phần thi ({formParts.length}/7 phần):
                    </span>
                    {formParts.length < 7 && (
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs text-[#6B7280]">Thêm phần:</span>
                        {[1, 2, 3, 4, 5, 6, 7]
                          .filter((pNum) => !formParts.some((p) => p.partNumber === pNum))
                          .map((pNum) => (
                            <button
                              key={pNum}
                              type="button"
                              onClick={() => handleAddFullETSPart(pNum)}
                              className="text-xs px-2.5 py-1 rounded-[2px] font-semibold bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE] hover:bg-[#DBEAFE] transition-all cursor-pointer"
                            >
                              + Part {pNum}
                            </button>
                          ))}
                      </div>
                    )}
                  </div>

                  <div className="test-builder-part-tabs flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Chọn phần đề thi">
                    {formParts.map((part, idx) => {
                      const isActive = idx === activePartIndex;
                      const totalQInPart = part.contextQuestions.reduce(
                        (acc, cq) => acc + (cq.questions?.length || 0),
                        0
                      );
                      const standard = ETS_STRUCTURE_SPECS[part.partNumber]?.standardQuestions || totalQInPart;

                      return (
                        <div key={part.partNumber} className="test-builder-part-tab-wrap">
                          <button
                            id={`test-builder-part-tab-${part.partNumber}`}
                            type="button"
                            aria-pressed={isActive}
                            onClick={() => setActivePartIndex(idx)}
                            className={`test-builder-part-tab ${isActive ? 'is-active' : ''}`}
                          >
                            <span>Part {part.partNumber}</span>
                            <span className="test-builder-question-count">
                              {totalQInPart}/{standard} câu
                            </span>
                          </button>
                          {formParts.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemovePart(idx)}
                              className="test-builder-remove-part"
                              title="Xóa phần này khỏi đề thi"
                              aria-label={`Xóa Part ${part.partNumber}`}
                            >
                              <X size={13} />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* ACTIVE PART DETAILS BUILDER */}
              {activePart && (() => {
                const activePartQuestionCount = activePart.contextQuestions.reduce(
                  (acc, cq) => acc + (cq.questions?.length || 0),
                  0
                );
                const activePartMaxQuestions =
                  ETS_STRUCTURE_SPECS[activePart.partNumber]?.standardQuestions || 54;
                const canAddMoreToActivePart = activePartQuestionCount < activePartMaxQuestions;

                return (
                  <div
                    id={`test-builder-part-panel-${activePart.partNumber}`}
                    role="region"
                    aria-labelledby={`test-builder-part-tab-${activePart.partNumber}`}
                    className="test-builder-part-panel space-y-6"
                  >
                    {/* Part Header & Action */}
                    <div className="flex items-center justify-between pb-4 border-b border-[#D1D5DB] flex-wrap gap-3">
                      <div>
                        <h4 className="font-semibold text-[#111111] text-lg m-0 flex items-center gap-2.5 flex-wrap">
                          <span>{PART_DEFINITIONS[activePart.partNumber]?.name || `Part ${activePart.partNumber}`}</span>
                          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-[2px] bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]">
                            {ETS_PART_DIRECTIONS[activePart.partNumber]?.questionRange}
                          </span>
                        </h4>
                        <p className="text-xs text-[#4B5563] m-0 mt-1">
                          {ETS_STRUCTURE_SPECS[activePart.partNumber]?.description}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap">
                        {canAddMoreToActivePart && (
                          <button
                            type="button"
                            onClick={handleResetActivePartToBlank}
                            className="btn btn-outline btn-sm text-xs font-semibold text-[#111827] inline-flex items-center gap-1.5 hover:bg-[#F8FAFC]"
                            title={`Tạo đủ ${activePartMaxQuestions} câu cho Part ${activePart.partNumber}`}
                          >
                            <RotateCcw size={13} className="text-[#1D4ED8]" />
                            Tạo đủ {activePartMaxQuestions} câu
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => setShowPartDirections(!showPartDirections)}
                          className="btn btn-outline btn-sm text-xs font-semibold text-[#111827] inline-flex items-center gap-1.5"
                        >
                          <BookOpen size={13} />
                          {showPartDirections ? 'Ẩn hướng dẫn' : 'Hướng dẫn'}
                          {showPartDirections ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                        </button>

                        {canAddMoreToActivePart && (
                          <button
                            type="button"
                            onClick={() => handleAddContextQuestion(activePartIndex)}
                            className="btn btn-primary btn-sm text-xs font-semibold inline-flex items-center gap-1.5"
                          >
                            <PlusCircle size={14} />
                            {activePart.partNumber === 1
                              ? 'Thêm câu hỏi tranh'
                              : activePart.partNumber === 2
                                ? 'Thêm câu hỏi'
                                : activePart.partNumber === 3
                                  ? 'Thêm đoạn hội thoại'
                                  : activePart.partNumber === 4
                                    ? 'Thêm bài nói'
                                    : activePart.partNumber === 5
                                      ? 'Thêm câu hỏi'
                                      : activePart.partNumber === 6
                                        ? 'Thêm đoạn văn'
                                        : 'Thêm bài đọc'}
                          </button>
                        )}
                      </div>
                    </div>

                    {/* TOEIC REFERENCE DIRECTIONS */}
                    {showPartDirections && ETS_PART_DIRECTIONS[activePart.partNumber] && (
                      <div className="p-4 rounded-[2px] bg-[#F8FAFC] border border-[#D1D5DB] space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE] font-semibold text-xs px-2.5 py-0.5 rounded-[2px]">
                                Hướng dẫn tham khảo
                              </span>
                              <strong className="text-xs text-[#111827] font-semibold">
                                Part {activePart.partNumber} · Cấu trúc TOEIC
                              </strong>
                            </div>
                            <p className="text-xs text-[#4B5563] leading-relaxed italic m-0 pt-1">
                              "{ETS_PART_DIRECTIONS[activePart.partNumber].directions}"
                            </p>
                          </div>
                        </div>

                        {/* Sample Statement for Part 1 */}
                        {activePart.partNumber === 1 && ETS_PART_DIRECTIONS[1].sampleStatement && (
                          <div className="p-3 rounded-[2px] bg-white border border-[#D1D5DB] text-xs text-[#374151] space-y-1">
                            <span className="font-semibold text-[#111827] block text-xs">
                              Ví dụ câu mẫu tham khảo (Sample Statement):
                            </span>
                            <p className="m-0 italic text-[#4B5563]">
                              {ETS_PART_DIRECTIONS[1].sampleStatement}
                            </p>
                          </div>
                        )}

                        {/* Audio Format Note for Teacher/Admin */}
                        <div className="p-3 rounded-[2px] bg-[#EFF6FF] border border-[#BFDBFE] text-xs flex items-center gap-2 text-[#111827]">
                          <Volume2 size={16} className="text-[#1D4ED8] shrink-0" />
                          <div>
                            <strong className="text-[#111111]">Quy cách định dạng file nghe và câu hỏi: </strong>
                            <span>{ETS_PART_DIRECTIONS[activePart.partNumber].audioFormatNote}</span>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Context Questions List */}
                    {activePart.partNumber === 1 ? (
                      renderPart1QuestionsBuilder()
                    ) : activePart.partNumber === 2 ? (
                      renderPart2QuestionsBuilder()
                    ) : activePart.partNumber === 3 ? (
                      renderPart3QuestionsBuilder()
                    ) : activePart.partNumber === 4 ? (
                      renderPart4QuestionsBuilder()
                    ) : activePart.partNumber === 5 ? (
                      renderPart5QuestionsBuilder()
                    ) : activePart.partNumber === 6 ? (
                      renderPart6QuestionsBuilder()
                    ) : activePart.partNumber === 7 ? (
                      renderPart7QuestionsBuilder()
                    ) : (
                      <div className="space-y-6">
                        {activePart.contextQuestions.map((cq, cqIdx) => {
                          let countBefore = 0;
                          for (let i = 0; i < cqIdx; i++) {
                            countBefore += (activePart.contextQuestions[i]?.questions?.length || 0);
                          }
                          let startQ = 1;
                          if (activePart.partNumber === 1) startQ = cqIdx + 1;
                          else if (activePart.partNumber === 2) startQ = cqIdx + 7;
                          else if (activePart.partNumber === 3) startQ = 32 + cqIdx * 3;
                          else if (activePart.partNumber === 4) startQ = 71 + cqIdx * 3;
                          else if (activePart.partNumber === 5) startQ = 101 + cqIdx;
                          else if (activePart.partNumber === 6) startQ = 131 + countBefore;
                          else if (activePart.partNumber === 7) startQ = 147 + countBefore;
                          const endQ = startQ + Math.max(0, (cq.questions?.length || 1) - 1);

                          return (
                            <div
                              key={cqIdx}
                              className="p-4 rounded-[2px] border border-[#D1D5DB] bg-[#F8FAFC] relative space-y-4"
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-semibold text-xs text-[#111827] flex items-center gap-1.5">
                                  <Layers size={14} className="text-[#1D4ED8]" />
                                  {activePart.partNumber === 1
                                    ? `Câu hỏi tranh #${cqIdx + 1} (File nghe và Ảnh riêng lẻ)`
                                    : activePart.partNumber === 2
                                      ? `Câu hỏi #${cqIdx + 7} (File nghe riêng lẻ · 3 lựa chọn A, B, C)`
                                      : activePart.partNumber === 3
                                        ? `Đoạn hội thoại #${cqIdx + 1} (Câu ${startQ} - ${endQ}) · 1 File Audio phát chung cho 3 câu hỏi`
                                        : activePart.partNumber === 4
                                          ? `Bài nói ngắn #${cqIdx + 1} (Câu ${startQ} - ${endQ}) · 1 File Audio phát chung cho 3 câu hỏi`
                                          : activePart.partNumber === 5
                                            ? `Câu hỏi #${startQ} (Ngữ pháp và Từ vựng độc lập)`
                                            : activePart.partNumber === 6
                                              ? `Bài đọc điền khuyết #${cqIdx + 1} (Câu ${startQ} - ${endQ}) · 1 Đoạn văn có ${cq.questions?.length || 4} chỗ trống`
                                              : `Bài đọc hiểu #${cqIdx + 1} (Câu ${startQ} - ${endQ}) · ${cq.questions?.length || 0} câu hỏi`}
                                </span>

                                {activePart.contextQuestions.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveContextQuestion(activePartIndex, cqIdx)}
                                    className="text-xs text-[#B91C1C] hover:text-[#991B1B] font-semibold inline-flex items-center gap-1"
                                  >
                                    <Trash2 size={13} /> Xóa cụm này
                                  </button>
                                )}
                              </div>

                              {/* Audio & Image URLs (Only for Parts that need them) */}
                              {activePart.partNumber <= 4 && (
                                <div className={`grid gap-4 ${activePart.partNumber === 2 ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'}`}>
                                  {/* Audio URL & Upload */}
                                  <div>
                                    <div className="flex items-center justify-between mb-1">
                                      <label className="block text-xs font-semibold text-[#374151]">
                                        {activePart.partNumber <= 2
                                          ? `File Audio cho Câu hỏi này (MP3 riêng lẻ):`
                                          : `File Audio phát chung cho 3 câu hỏi này (MP3 dính liền):`}
                                      </label>
                                      <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[2px] text-xs font-semibold bg-white text-[#111827] hover:bg-[#F8FAFC] border border-[#D1D5DB] cursor-pointer transition-all">
                                        <UploadCloud size={13} className="text-[#1D4ED8]" />
                                        {uploadingKey === `${activePartIndex}-${cqIdx}-audio` ? 'Đang tải lên...' : 'Tải MP3 từ máy'}
                                        <input
                                          type="file"
                                          accept="audio/mpeg,audio/wav,audio/x-wav,audio/mp4,.mp3,.wav,.m4a"
                                          className="hidden"
                                          disabled={uploadingKey === `${activePartIndex}-${cqIdx}-audio`}
                                          onChange={(e) => handleFileUpload(e, activePartIndex, cqIdx, 'audio')}
                                        />
                                      </label>
                                    </div>
                                    <div className="relative">
                                      <Volume2
                                        size={16}
                                        className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6B7280]"
                                      />
                                      <input
                                        type="text"
                                        placeholder="https://.../audio.mp3 hoặc bấm nút tải MP3 ở trên"
                                        value={cq.audioUrl || ''}
                                        onChange={(e) =>
                                          handleUpdateContextField(
                                            activePartIndex,
                                            cqIdx,
                                            'audioUrl',
                                            e.target.value
                                          )
                                        }
                                        className="w-full pl-9 pr-3 py-2 rounded-[2px] border border-[#D1D5DB] text-xs bg-white outline-none"
                                      />
                                    </div>
                                    {cq.audioUrl && (
                                      <audio
                                        src={cq.audioUrl}
                                        controls
                                        className="w-full h-8 mt-2 rounded-[2px]"
                                      />
                                    )}
                                  </div>

                                  {/* Image URL & Upload */}
                                  {activePart.partNumber !== 2 && (
                                    <div>
                                      <div className="flex items-center justify-between mb-1">
                                        <label className="block text-xs font-semibold text-[#374151]">
                                          {activePart.partNumber === 1
                                            ? 'Hình ảnh tranh mô tả (Bắt buộc cho Part 1):'
                                            : 'Hình ảnh biểu đồ / bảng biểu (Graphic Questions nếu có):'}
                                        </label>
                                        <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[2px] text-xs font-semibold bg-white text-[#111827] hover:bg-[#F8FAFC] border border-[#D1D5DB] cursor-pointer transition-all">
                                          <UploadCloud size={13} className="text-[#1D4ED8]" />
                                          {uploadingKey === `${activePartIndex}-${cqIdx}-image` ? 'Đang tải lên...' : 'Tải ảnh từ máy'}
                                          <input
                                            type="file"
                                            accept="image/jpeg,image/png,.jpg,.jpeg,.png"
                                            className="hidden"
                                            disabled={uploadingKey === `${activePartIndex}-${cqIdx}-image`}
                                            onChange={(e) => handleFileUpload(e, activePartIndex, cqIdx, 'image')}
                                          />
                                        </label>
                                      </div>
                                      <div className="relative">
                                        <ImageIcon
                                          size={16}
                                          className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6B7280]"
                                        />
                                        <input
                                          type="text"
                                          placeholder="https://.../image.jpg hoặc bấm nút tải ảnh ở trên"
                                          value={cq.imageUrl || ''}
                                          onChange={(e) =>
                                            handleUpdateContextField(
                                              activePartIndex,
                                              cqIdx,
                                              'imageUrl',
                                              e.target.value
                                            )
                                          }
                                          className="w-full pl-9 pr-3 py-2 rounded-[2px] border border-[#D1D5DB] text-xs bg-white outline-none"
                                        />
                                      </div>
                                      {cq.imageUrl && (
                                        <img
                                          src={cq.imageUrl}
                                          alt="Minh họa câu hỏi"
                                          className="h-20 object-contain mt-2 border border-[#D1D5DB] rounded-[2px] bg-white p-1"
                                          onError={(e) => (e.target.style.display = 'none')}
                                        />
                                      )}
                                    </div>
                                  )}
                                </div>
                              )}

                              {/* Paragraph Reading (Part 6, 7) */}
                              {activePart.partNumber >= 6 && (
                                <div>
                                  <label className="block text-xs font-semibold text-[#374151] mb-1">
                                    Đoạn văn đọc hiểu (Reading Passage / Paragraph):
                                  </label>
                                  <textarea
                                    rows={4}
                                    placeholder="Nhập nội dung đoạn văn, email, thông báo, bài báo..."
                                    value={cq.paragraph || ''}
                                    onChange={(e) =>
                                      handleUpdateContextField(
                                        activePartIndex,
                                        cqIdx,
                                        'paragraph',
                                        e.target.value
                                      )
                                    }
                                    className="w-full p-3 rounded-[2px] border border-[#D1D5DB] text-xs bg-white outline-none"
                                  />
                                </div>
                              )}

                              {/* Transcript (Part 1, 2, 3, 4) */}
                              {activePart.partNumber <= 4 && (
                                <div>
                                  <label className="block text-xs font-semibold text-[#374151] mb-1">
                                    Lời thoại nghe (Audio Transcript):
                                  </label>
                                  <textarea
                                    rows={2}
                                    placeholder="Lời thoại của người nói trong đoạn ghi âm..."
                                    value={cq.transcript || ''}
                                    onChange={(e) =>
                                      handleUpdateContextField(
                                        activePartIndex,
                                        cqIdx,
                                        'transcript',
                                        e.target.value
                                      )
                                    }
                                    className="w-full p-2.5 rounded-[2px] border border-[#D1D5DB] text-xs bg-white outline-none"
                                  />
                                </div>
                              )}

                              {/* Questions List Inside This Context */}
                              <div className="pt-3 border-t border-[#D1D5DB] space-y-4">
                                <div className="flex items-center justify-between">
                                  <span className="text-xs font-semibold text-[#374151]">
                                    {activePart.partNumber === 1
                                      ? 'Câu hỏi mô tả tranh:'
                                      : activePart.partNumber === 2
                                        ? 'Câu hỏi phản hồi (Chỉ 3 đáp án A, B, C):'
                                        : activePart.partNumber === 3 || activePart.partNumber === 4
                                          ? `Danh sách câu hỏi của bài nghe này (${cq.questions.length} câu - Chuẩn ETS: 3 câu):`
                                          : activePart.partNumber === 5
                                            ? 'Câu hỏi điền khuyết ngữ pháp / từ vựng:'
                                            : activePart.partNumber === 6
                                              ? `Danh sách câu hỏi của đoạn văn này (${cq.questions.length} câu - Chuẩn ETS: 4 câu):`
                                              : `Danh sách câu hỏi đọc hiểu (${cq.questions.length} câu):`}
                                  </span>

                                  {activePart.partNumber !== 1 && activePart.partNumber !== 2 && activePart.partNumber !== 5 && (
                                    <button
                                      type="button"
                                      onClick={() => handleAddQuestion(activePartIndex, cqIdx)}
                                      className="text-xs font-semibold text-[#1D4ED8] hover:underline inline-flex items-center gap-1"
                                    >
                                      <Plus size={13} /> + Thêm câu hỏi vào bài này
                                    </button>
                                  )}
                                </div>

                                {cq.questions.map((q, qIdx) => {
                                  const itemQNum = startQ + qIdx;
                                  return (
                                    <div
                                      key={qIdx}
                                      className="bg-white p-4 rounded-[2px] border border-[#D1D5DB] space-y-3"
                                    >
                                      <div className="flex items-center justify-between">
                                        <span className="font-semibold text-xs text-[#111827] bg-[#F8FAFC] border border-[#D1D5DB] px-2.5 py-1 rounded-[2px]">
                                          Câu hỏi #{itemQNum}
                                        </span>
                                        {cq.questions.length > 1 && (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleRemoveQuestion(activePartIndex, cqIdx, qIdx)
                                            }
                                            className="text-xs text-[#B91C1C] hover:text-[#991B1B]"
                                            title="Xóa câu hỏi này"
                                          >
                                            <Trash2 size={13} />
                                          </button>
                                        )}
                                      </div>

                                      {/* Question Content */}
                                      <div>
                                        <input
                                          type="text"
                                          required
                                          placeholder="Nhập nội dung câu hỏi (ví dụ: What is the purpose of the email?)..."
                                          value={q.questionContent || ''}
                                          onChange={(e) =>
                                            handleUpdateQuestionField(
                                              activePartIndex,
                                              cqIdx,
                                              qIdx,
                                              'questionContent',
                                              e.target.value
                                            )
                                          }
                                          className="w-full px-3 py-2 rounded-[2px] border border-[#D1D5DB] text-xs font-semibold text-[#111111] outline-none focus:border-[#1D4ED8]"
                                        />
                                      </div>

                                      {/* ETS Part 2 Notice */}
                                      {activePart.partNumber === 2 && (
                                        <div className="p-2 rounded-[2px] bg-[#EFF6FF] border border-[#BFDBFE] text-[#1E3A8A] text-[11px] font-medium flex items-center gap-1.5">
                                          <Info size={14} className="text-[#1D4ED8] shrink-0" />
                                          <span>
                                            <strong>Quy chuẩn ETS Part 2:</strong> Phần Hỏi - Đáp chỉ có <strong>3 lựa chọn A, B, C</strong>. Lựa chọn D được tự động ẩn theo đúng cấu trúc bài thi thực tế.
                                          </span>
                                        </div>
                                      )}

                                      {/* Options A, B, C, D (Part 2 only has A, B, C) */}
                                      <div className={`grid gap-2.5 text-xs ${activePart.partNumber === 2 ? 'grid-cols-1 md:grid-cols-3' : 'grid-cols-1 md:grid-cols-2'}`}>
                                        <div className="flex items-center gap-2">
                                          <span className="font-semibold text-[#374151] w-4">A.</span>
                                          <input
                                            type="text"
                                            required
                                            placeholder="Nội dung lựa chọn A"
                                            value={q.optionA || ''}
                                            onChange={(e) =>
                                              handleUpdateQuestionField(
                                                activePartIndex,
                                                cqIdx,
                                                qIdx,
                                                'optionA',
                                                e.target.value
                                              )
                                            }
                                            className="flex-1 px-2.5 py-1.5 rounded-[2px] border border-[#D1D5DB] outline-none focus:border-[#1D4ED8]"
                                          />
                                        </div>

                                        <div className="flex items-center gap-2">
                                          <span className="font-semibold text-[#374151] w-4">B.</span>
                                          <input
                                            type="text"
                                            required
                                            placeholder="Nội dung lựa chọn B"
                                            value={q.optionB || ''}
                                            onChange={(e) =>
                                              handleUpdateQuestionField(
                                                activePartIndex,
                                                cqIdx,
                                                qIdx,
                                                'optionB',
                                                e.target.value
                                              )
                                            }
                                            className="flex-1 px-2.5 py-1.5 rounded-[2px] border border-[#D1D5DB] outline-none focus:border-[#1D4ED8]"
                                          />
                                        </div>

                                        <div className="flex items-center gap-2">
                                          <span className="font-semibold text-[#374151] w-4">C.</span>
                                          <input
                                            type="text"
                                            placeholder="Nội dung lựa chọn C"
                                            value={q.optionC || ''}
                                            onChange={(e) =>
                                              handleUpdateQuestionField(
                                                activePartIndex,
                                                cqIdx,
                                                qIdx,
                                                'optionC',
                                                e.target.value
                                              )
                                            }
                                            className="flex-1 px-2.5 py-1.5 rounded-[2px] border border-[#D1D5DB] outline-none focus:border-[#1D4ED8]"
                                          />
                                        </div>

                                        {activePart.partNumber !== 2 && (
                                          <div className="flex items-center gap-2">
                                            <span className="font-semibold text-[#374151] w-4">D.</span>
                                            <input
                                              type="text"
                                              placeholder="Nội dung lựa chọn D"
                                              value={q.optionD || ''}
                                              onChange={(e) =>
                                                handleUpdateQuestionField(
                                                  activePartIndex,
                                                  cqIdx,
                                                  qIdx,
                                                  'optionD',
                                                  e.target.value
                                                )
                                              }
                                              className="flex-1 px-2.5 py-1.5 rounded-[2px] border border-[#D1D5DB] outline-none focus:border-[#1D4ED8]"
                                            />
                                          </div>
                                        )}
                                      </div>

                                      {/* Correct Answer & Explanation */}
                                      <div className="flex items-center justify-between flex-wrap gap-3 pt-2 border-t border-[#E5E7EB]">
                                        <div className="flex items-center gap-2">
                                          <span className="text-xs font-semibold text-[#374151]">Đáp án đúng:</span>
                                          {(activePart.partNumber === 2 ? ['A', 'B', 'C'] : ['A', 'B', 'C', 'D']).map((opt) => {
                                            const isCorrect = (q.correctAnswer || 'A') === opt;
                                            return (
                                              <button
                                                key={opt}
                                                type="button"
                                                onClick={() =>
                                                  handleUpdateQuestionField(
                                                    activePartIndex,
                                                    cqIdx,
                                                    qIdx,
                                                    'correctAnswer',
                                                    opt
                                                  )
                                                }
                                                className={`w-7 h-7 rounded-[2px] font-semibold text-xs border transition-all ${isCorrect
                                                  ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                                                  : 'bg-white text-[#374151] border-[#D1D5DB] hover:bg-[#F8FAFC]'
                                                  }`}
                                              >
                                                {opt}
                                              </button>
                                            );
                                          })}
                                        </div>

                                        <div className="flex-1 min-w-[200px]">
                                          <input
                                            type="text"
                                            placeholder="Lời giải thích / Dịch nghĩa..."
                                            value={q.explanation || ''}
                                            onChange={(e) =>
                                              handleUpdateQuestionField(
                                                activePartIndex,
                                                cqIdx,
                                                qIdx,
                                                'explanation',
                                                e.target.value
                                              )
                                            }
                                            className="w-full px-2.5 py-1.5 rounded-[2px] border border-[#D1D5DB] text-xs outline-none"
                                          />
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Action Buttons Footer */}
              <div className="flex items-center justify-between gap-3 pt-4 border-t border-[#D1D5DB] flex-wrap">
                <div className="text-xs text-[#4B5563]">
                  <span className="font-semibold text-[#111827]">Mẹo:</span> Bạn có thể bấm <strong className="text-[#111827]">Lưu bản nháp</strong> hoặc nhấn{' '}
                  <kbd className="px-1.5 py-0.5 text-xs font-mono font-semibold text-[#111827] bg-white border border-[#D1D5DB] rounded-[2px]">
                    Ctrl + S
                  </kbd>{' '}
                  bất kỳ lúc nào khi chưa điền xong toàn bộ câu hỏi.
                </div>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    className="btn btn-outline text-xs font-semibold py-2 px-4"
                    disabled={actionLoading}
                    onClick={handleCloseBuilder}
                  >
                    Quay lại danh sách
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSaveExam(null, 'DRAFT', true)}
                    className="px-4 py-2 rounded-[2px] bg-white hover:bg-[#F8FAFC] text-[#111827] border border-[#D1D5DB] hover:border-[#1D4ED8] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-all"
                    disabled={actionLoading || isLoadingTestDetail}
                    title="Lưu bản nháp và tiếp tục soạn thảo"
                  >
                    <Clock size={14} className="text-[#4B5563]" />
                    Lưu bản nháp
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-[2px] bg-[#1D4ED8] hover:bg-[#1E40AF] text-white border border-[#1D4ED8] inline-flex items-center gap-2 text-xs font-semibold cursor-pointer transition-all"
                    disabled={actionLoading || isLoadingTestDetail}
                  >
                    <Save size={15} />
                    {actionLoading
                      ? 'Đang lưu...'
                      : formStatus === 'PUBLISHED'
                        ? (builderMode === 'edit' ? 'Lưu và Xuất bản' : 'Xuất bản đề thi')
                        : 'Lưu bản nháp và Thoát'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* INCOMPLETE PUBLISH VALIDATION MODAL (EDITORIAL MODAL INSTEAD OF WINDOW.CONFIRM) */}
      <Modal
        isOpen={Boolean(incompletePublishInfo)}
        onClose={() => setIncompletePublishInfo(null)}
        title="Đề thi chưa đủ điều kiện xuất bản"
        maxWidth="520px"
      >
        {incompletePublishInfo && (
          <div className="py-2 space-y-4">
            <div className="p-3.5 rounded-[2px] bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B] space-y-1.5">
              <div className="font-semibold text-sm text-[#7F1D1D] flex items-center gap-2">
                <AlertTriangle size={16} className="text-[#DC2626] shrink-0" />
                <span>Không thể xuất bản ngay do còn mục chưa hoàn thiện:</span>
              </div>
              <p className="m-0 leading-relaxed text-[#7F1D1D]">
                • {incompletePublishInfo.firstIssue}
              </p>
              {incompletePublishInfo.extraCount > 0 && (
                <p className="m-0 text-[#991B1B] font-medium">
                  (Và {incompletePublishInfo.extraCount} mục khác trong đề thi chưa điền đầy đủ).
                </p>
              )}
            </div>

            <p className="m-0 text-sm text-[#374151] leading-relaxed">
              Để xuất bản, mọi câu hỏi cần có đầy đủ phương án và nội dung theo quy định của từng Part. Bạn có muốn lưu đề thi này ở trạng thái <strong>Bản nháp</strong> để tiếp tục hoàn thiện sau không?
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2 pt-3 border-t border-[#E5E7EB]">
              <button
                type="button"
                onClick={() => setIncompletePublishInfo(null)}
                disabled={actionLoading}
                className="px-3.5 py-2 text-xs font-semibold rounded-[2px] bg-white hover:bg-[#F8FAFC] text-[#374151] border border-[#D1D5DB] cursor-pointer transition-all"
              >
                Quay lại kiểm tra
              </button>
              <button
                type="button"
                onClick={() => {
                  const keepOpen = incompletePublishInfo.keepOpen;
                  setIncompletePublishInfo(null);
                  setFormStatus('DRAFT');
                  handleSaveExam(null, 'DRAFT', keepOpen);
                }}
                disabled={actionLoading}
                className="px-4 py-2 text-xs font-semibold rounded-[2px] bg-[#1D4ED8] hover:bg-[#1E40AF] text-white border border-[#1D4ED8] cursor-pointer transition-all inline-flex items-center justify-center gap-1.5"
              >
                <Clock size={13} />
                Lưu thành Bản nháp
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* SAFE EXIT CONFIRMATION MODAL (3 OPTIONS WHEN UNSAVED CHANGES EXIST) */}
      <Modal
        isOpen={closeConfirmOpen}
        onClose={() => setCloseConfirmOpen(false)}
        title="Lưu thay đổi trước khi thoát?"
        maxWidth="480px"
      >
        <div className="py-2">
          <p className="m-0 mb-4 text-sm text-[#374151] leading-relaxed">
            Đề thi <strong>"{formTitle || selectedTest?.titleTest || 'Chưa đặt tên'}"</strong> có các thay đổi chưa được lưu. Bạn muốn lưu lại bản nháp hay thoát ngay?
          </p>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2 pt-3 border-t border-[#E5E7EB]">
            <button
              type="button"
              onClick={handleDiscardAndClose}
              disabled={actionLoading}
              className="px-3.5 py-2 text-xs font-semibold rounded-[2px] bg-white hover:bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA] cursor-pointer transition-all"
            >
              Thoát không lưu
            </button>
            <button
              type="button"
              onClick={handleSaveDraftAndClose}
              disabled={actionLoading}
              className="px-3.5 py-2 text-xs font-semibold rounded-[2px] bg-white hover:bg-[#F8FAFC] text-[#111827] border border-[#D1D5DB] hover:border-[#1D4ED8] cursor-pointer transition-all inline-flex items-center justify-center gap-1.5"
            >
              <Clock size={13} className="text-[#4B5563]" />
              Lưu bản nháp và Thoát
            </button>
            <button
              type="button"
              onClick={() => setCloseConfirmOpen(false)}
              disabled={actionLoading}
              className="px-4 py-2 text-xs font-semibold rounded-[2px] bg-[#1D4ED8] hover:bg-[#1E40AF] text-white border border-[#1D4ED8] cursor-pointer transition-all"
            >
              Tiếp tục chỉnh sửa
            </button>
          </div>
        </div>
      </Modal>

      {/* DELETE CONFIRMATION MODAL */}
      <Modal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title={classroomId ? 'Xác nhận xóa đề lớp' : 'Xác nhận xóa hoặc gỡ đề'}
        maxWidth="460px"
      >
        <div className="text-center py-3">
          <AlertTriangle size={44} className="text-[#DC2626] mx-auto mb-3" />
          <h4 className="m-0 mb-2 text-base font-bold text-[#111111]">
            {classroomId ? 'Bạn có chắc chắn muốn xóa đề lớp này?' : 'Bạn có chắc chắn muốn gỡ đề khỏi website?'}
          </h4>
          <p className="m-0 mb-5 text-sm text-[#4B5563]">
            {classroomId ? (
              <>Đề <strong>"{selectedTest?.titleTest}"</strong> sẽ bị xóa nếu chưa được dùng trong kết quả hoặc bài tập; đề đã được tham chiếu sẽ bị backend từ chối xóa.</>
            ) : (
              <>Đề <strong>"{selectedTest?.titleTest}"</strong> sẽ bị gỡ khỏi catalog. Nếu đã có lượt làm hoặc giao dịch, hệ thống chuyển đề về bản nháp để giữ lịch sử; nếu chưa có, đề sẽ bị xóa cùng nội dung.</>
            )}
          </p>

          <div className="flex justify-center gap-3">
            <button
              type="button"
              className="btn btn-outline"
              disabled={actionLoading}
              onClick={() => setDeleteModalOpen(false)}
            >
              Hủy bỏ
            </button>
            <button
              type="button"
              className="btn btn-danger inline-flex items-center gap-1.5"
              disabled={actionLoading}
              onClick={handleConfirmDelete}
            >
              <Trash2 size={16} /> {actionLoading ? 'Đang xử lý...' : 'Xác nhận'}
            </button>
          </div>
        </div>
      </Modal>

      {/* ========================================================================= */}
      {/* TOEIC REFERENCE STRUCTURE GUIDE */}
      {/* ========================================================================= */}
      <Modal
        isOpen={etsGuideOpen}
        onClose={() => setEtsGuideOpen(false)}
        className="test-structure-reference-modal"
        title="Cẩm nang cấu trúc TOEIC Listening and Reading (tài liệu tham khảo)"
        maxWidth="900px"
      >
        <div className="test-structure-reference space-y-5 text-[#111827] text-xs leading-relaxed max-h-[75vh] overflow-y-auto pr-2">
          {/* Header Overview Banner */}
          <div className="test-structure-reference-banner p-4">
            <h3 className="text-base font-bold m-0 flex items-center gap-2 text-[#111111]">
              <BookOpen size={17} className="text-[#1D4ED8]" />
              Tổng quan cấu trúc đề TOEIC tham khảo
            </h3>
            <p className="text-xs mt-1 mb-3 text-[#4B5563]">
              Khung luyện tập tham chiếu gồm <strong>200 câu</strong> trong <strong>120 phút</strong> (Listening 100 câu / 45 phút; Reading 100 câu / 75 phút). Điểm quy đổi trong hệ thống là điểm ước tính phục vụ luyện tập, không thay thế phiếu điểm ETS chính thức.
            </p>
            <div className="test-structure-reference-stats grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 text-center">
              <div className="bg-[#F8FAFC] border border-[#D1D5DB] rounded-[2px] p-2.5">
                <span className="block text-[11px] text-[#4B5563] font-semibold">Tổng số câu</span>
                <strong className="text-base text-[#111111]">200 câu</strong>
              </div>
              <div className="bg-[#F8FAFC] border border-[#D1D5DB] rounded-[2px] p-2.5">
                <span className="block text-[11px] text-[#4B5563] font-semibold">Thời gian thi</span>
                <strong className="text-base text-[#111111]">120 phút</strong>
              </div>
              <div className="bg-[#EFF6FF] border border-[#BFDBFE] rounded-[2px] p-2.5">
                <span className="block text-[11px] text-[#1D4ED8] font-semibold">Phần Listening</span>
                <strong className="text-base text-[#1D4ED8]">100 câu / 45 phút</strong>
              </div>
              <div className="bg-[#EFF6FF] border border-[#BFDBFE] rounded-[2px] p-2.5">
                <span className="block text-[11px] text-[#1D4ED8] font-semibold">Phần Reading</span>
                <strong className="text-base text-[#1D4ED8]">100 câu / 75 phút</strong>
              </div>
            </div>
          </div>

          {/* Section 1: Listening Comprehension Table */}
          <div className="space-y-2">
            <h4 className="font-bold text-sm text-[#111111] flex items-center gap-2 m-0">
              <Volume2 size={16} className="text-[#1D4ED8]" />
              I. Cấu trúc phần thi Nghe hiểu (Listening Comprehension · 100 câu / 45 phút)
            </h4>
            <div className="border border-[#D1D5DB] rounded-[2px] overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F1F1F1] text-[#111111] font-semibold border-b border-[#D1D5DB]">
                    <th className="p-2.5">Phần thi</th>
                    <th className="p-2.5">Nội dung bài thi</th>
                    <th className="p-2.5">Quy cách và Chi tiết yêu cầu</th>
                    <th className="p-2.5 text-center">Số câu</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB] bg-white">
                  <tr>
                    <td className="p-2.5 font-semibold text-[#111111] whitespace-nowrap">Part 1</td>
                    <td className="p-2.5 font-semibold text-[#1D4ED8]">Hình ảnh (Photographs)</td>
                    <td className="p-2.5 text-[#4B5563]">
                      Xem 1 bức hình và nghe 4 câu mô tả (A, B, C, D) trong audio. Chọn câu mô tả chính xác nhất.
                    </td>
                    <td className="p-2.5 text-center font-semibold text-[#111111] bg-[#F8FAFC]">6 câu</td>
                  </tr>
                  <tr>
                    <td className="p-2.5 font-semibold text-[#111111] whitespace-nowrap">Part 2</td>
                    <td className="p-2.5 font-semibold text-[#1D4ED8]">Hỏi và Đáp (Question - Response)</td>
                    <td className="p-2.5 text-[#4B5563]">
                      Nghe 1 câu hỏi hoặc câu nhận định và 3 câu phản hồi. <strong className="text-[#111111]">Lưu ý: Chỉ có 3 lựa chọn A, B, C (không có đáp án D).</strong>
                    </td>
                    <td className="p-2.5 text-center font-semibold text-[#111111] bg-[#F8FAFC]">25 câu</td>
                  </tr>
                  <tr>
                    <td className="p-2.5 font-semibold text-[#111111] whitespace-nowrap">Part 3</td>
                    <td className="p-2.5 font-semibold text-[#1D4ED8]">Hội thoại (Conversations)</td>
                    <td className="p-2.5 text-[#4B5563]">
                      Nghe 13 đoạn đối thoại (2–3 người). Mỗi đoạn kèm đúng 3 câu hỏi trắc nghiệm (A, B, C, D). Có thể kèm hình ảnh/biểu đồ.
                    </td>
                    <td className="p-2.5 text-center font-semibold text-[#111111] bg-[#F8FAFC]">39 câu (13 đoạn)</td>
                  </tr>
                  <tr>
                    <td className="p-2.5 font-semibold text-[#111111] whitespace-nowrap">Part 4</td>
                    <td className="p-2.5 font-semibold text-[#1D4ED8]">Độc thoại (Talks)</td>
                    <td className="p-2.5 text-[#4B5563]">
                      Nghe 10 đoạn độc thoại (thông báo, bài phát biểu, tin nhắn thoại). Mỗi đoạn kèm đúng 3 câu hỏi (A, B, C, D).
                    </td>
                    <td className="p-2.5 text-center font-semibold text-[#111111] bg-[#F8FAFC]">30 câu (10 bài)</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Section 2: Reading Comprehension Table */}
          <div className="space-y-2">
            <h4 className="font-bold text-sm text-[#111111] flex items-center gap-2 m-0">
              <BookOpen size={16} className="text-[#1D4ED8]" />
              II. Cấu trúc phần thi Đọc hiểu (Reading Comprehension · 100 câu / 75 phút)
            </h4>
            <div className="border border-[#D1D5DB] rounded-[2px] overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F1F1F1] text-[#111111] font-semibold border-b border-[#D1D5DB]">
                    <th className="p-2.5">Phần thi</th>
                    <th className="p-2.5">Nội dung câu hỏi</th>
                    <th className="p-2.5">Yêu cầu và Mục tiêu đánh giá</th>
                    <th className="p-2.5 text-center">Số câu</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB] bg-white">
                  <tr>
                    <td className="p-2.5 font-semibold text-[#111111] whitespace-nowrap">Part 5</td>
                    <td className="p-2.5 font-semibold text-[#1D4ED8]">Hoàn chỉnh câu (Incomplete Sentences)</td>
                    <td className="p-2.5 text-[#4B5563]">
                      Đánh giá khả năng hiểu cấu trúc ngữ pháp và từ vựng trong ngữ cảnh cụ thể, 4 lựa chọn A, B, C, D.
                    </td>
                    <td className="p-2.5 text-center font-semibold text-[#111111] bg-[#F8FAFC]">30 câu</td>
                  </tr>
                  <tr>
                    <td className="p-2.5 font-semibold text-[#111111] whitespace-nowrap">Part 6</td>
                    <td className="p-2.5 font-semibold text-[#1D4ED8]">Hoàn chỉnh đoạn văn (Text Completion)</td>
                    <td className="p-2.5 text-[#4B5563]">
                      4 đoạn văn với nhiều chỗ trống (thư từ, email, thông báo). Điền đúng từ hoặc câu phù hợp vào chỗ trống (4 câu/đoạn).
                    </td>
                    <td className="p-2.5 text-center font-semibold text-[#111111] bg-[#F8FAFC]">16 câu (4 đoạn)</td>
                  </tr>
                  <tr>
                    <td className="p-2.5 font-semibold text-[#111111] whitespace-nowrap" rowSpan={2}>
                      Part 7
                    </td>
                    <td className="p-2.5 font-semibold text-[#1D4ED8]">Đoạn đơn (Single Passages)</td>
                    <td className="p-2.5 text-[#4B5563]">
                      Gồm 10 đoạn văn đơn lẻ (thông báo, hóa đơn, tin nhắn, email...). Mỗi đoạn có từ 2–4 câu hỏi.
                    </td>
                    <td className="p-2.5 text-center font-semibold text-[#111111] bg-[#F8FAFC]">29 câu</td>
                  </tr>
                  <tr>
                    <td className="p-2.5 font-semibold text-[#1D4ED8]">Đoạn đa (Multiple Passages)</td>
                    <td className="p-2.5 text-[#4B5563]">
                      Gồm 5 nhóm đoạn văn liên kết (2 bài đoạn đôi Double Passages + 3 bài đoạn ba Triple Passages). Mỗi bài có đúng 5 câu hỏi.
                    </td>
                    <td className="p-2.5 text-center font-semibold text-[#111111] bg-[#F8FAFC]">25 câu (5 bài x 5)</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Section 3: Key Business Topics */}
          <div className="bg-[#F8FAFC] p-4 rounded-[2px] border border-[#D1D5DB] space-y-2">
            <h4 className="font-bold text-xs text-[#111111] m-0">
              III. Các chủ đề thực tế thường gặp trong bài thi TOEIC
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 text-[11px] text-[#4B5563]">
              <div className="bg-white p-2.5 rounded-[2px] border border-[#D1D5DB]">
                <strong className="text-[#111111] block mb-0.5">Môi trường văn phòng</strong>
                Cuộc họp, thư từ, email, thông báo nội bộ, thiết bị văn phòng, quy trình làm việc.
              </div>
              <div className="bg-white p-2.5 rounded-[2px] border border-[#D1D5DB]">
                <strong className="text-[#111111] block mb-0.5">Kinh doanh và Doanh nghiệp</strong>
                Hợp đồng, thương lượng giá, tiếp thị, bán hàng, hội nghị, chiến lược kinh doanh.
              </div>
              <div className="bg-white p-2.5 rounded-[2px] border border-[#D1D5DB]">
                <strong className="text-[#111111] block mb-0.5">Nhân sự và Tuyển dụng</strong>
                Phỏng vấn, lương thưởng, thăng chức, nghỉ phép, đào tạo nhân viên mới.
              </div>
              <div className="bg-white p-2.5 rounded-[2px] border border-[#D1D5DB]">
                <strong className="text-[#111111] block mb-0.5">Tài chính và Ngân sách</strong>
                Ngân hàng, kế toán, báo cáo doanh thu, đầu tư, thuế, hóa đơn chi phí.
              </div>
              <div className="bg-white p-2.5 rounded-[2px] border border-[#D1D5DB]">
                <strong className="text-[#111111] block mb-0.5">Mua hàng và Vận chuyển</strong>
                Đặt hàng, theo dõi đơn hàng (tracking), khiếu nại giao nhận, vận chuyển hàng hóa.
              </div>
              <div className="bg-white p-2.5 rounded-[2px] border border-[#D1D5DB]">
                <strong className="text-[#111111] block mb-0.5">Du lịch và Khách sạn</strong>
                Đặt vé máy bay, lịch trình di chuyển, phòng khách sạn, hoãn/hủy chuyến bay.
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              className="btn btn-primary px-5 py-2 font-semibold text-xs"
              onClick={() => setEtsGuideOpen(false)}
            >
              Đóng cẩm nang
            </button>
          </div>
        </div>
      </Modal>

      {/* MODAL XEM ẢNH GỐC SẮC NÉT (LIGHTBOX) */}
      <Modal
        isOpen={Boolean(previewImageModalUrl)}
        onClose={() => setPreviewImageModalUrl(null)}
        title="Chi tiết bức ảnh minh họa"
        maxWidth="820px"
      >
        <div className="space-y-3 p-1">
          {previewImageModalUrl && (
            <div className="bg-[#F8FAFC] rounded-[2px] p-2 flex items-center justify-center border border-[#D1D5DB] overflow-hidden">
              <img
                src={previewImageModalUrl}
                alt="Ảnh phóng to"
                className="max-h-[70vh] w-auto max-w-full object-contain"
              />
            </div>
          )}
          <div className="flex justify-between items-center text-xs text-[#4B5563] pt-2 border-t border-[#E5E7EB] flex-wrap gap-2">
            <span className="truncate max-w-full sm:max-w-[550px] font-mono text-[11px] text-[#6B7280]">
              {previewImageModalUrl}
            </span>
            <button
              type="button"
              className="btn btn-outline btn-sm font-semibold text-xs"
              onClick={() => setPreviewImageModalUrl(null)}
            >
              Đóng xem ảnh
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default TestManagementPage;
