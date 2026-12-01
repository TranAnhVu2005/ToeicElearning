package com.ctu_cit_nienLuanNganh.toeicLearning.module.classroom.service;

import com.ctu_cit_nienLuanNganh.toeicLearning.module.classroom.dto.ClassMemberResponse;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.classroom.dto.ClassroomInvitationResponse;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.classroom.dto.ClassroomResponse;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.classroom.request.ChangeClassMemberStatusRequest;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.classroom.request.ClassroomAnnouncementRequest;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.classroom.request.CreateClassroomRequest;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.classroom.request.CustomizeClassroomRequest;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.classroom.request.InviteStudentsRequest;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.classroom.request.JoinClassroomRequest;
import com.ctu_cit_nienLuanNganh.toeicLearning.common.enums.ErrorCode;
import com.ctu_cit_nienLuanNganh.toeicLearning.common.exception.AppException;
import com.ctu_cit_nienLuanNganh.toeicLearning.common.service.AuditEventService;
import com.ctu_cit_nienLuanNganh.toeicLearning.entity.ClassMember;
import com.ctu_cit_nienLuanNganh.toeicLearning.entity.Classroom;
import com.ctu_cit_nienLuanNganh.toeicLearning.entity.User;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.notification.service.NotificationService;
import com.ctu_cit_nienLuanNganh.toeicLearning.repository.ClassMemberRepository;
import com.ctu_cit_nienLuanNganh.toeicLearning.repository.ClassroomRepository;
import com.ctu_cit_nienLuanNganh.toeicLearning.repository.UserRepository;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Pattern;

/**
 * Service xử lý nghiệp vụ cốt lõi của lớp học: tạo/sửa lớp, tùy chỉnh giao diện, xoay mã lớp,
 * xin tham gia/duyệt thành viên, mời học viên hàng loạt qua Gmail và đăng thông báo bảng tin.
 * Được gọi từ ClassRoomController, phối hợp với NotificationService và ClassroomEmailService.
 */
@Service
@RequiredArgsConstructor
public class ClassroomService {
    private static final String ROLE_TEACHER = "ROLE_TEACHER";
    private static final String ROLE_USER = "ROLE_USER";
    private static final String PENDING = "PENDING";
    private static final String APPROVED = "APPROVED";
    private static final String BLOCKED = "BLOCKED";
    private static final String REMOVED = "REMOVED";
    private static final String CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final Set<String> ALLOWED_THEME_COLORS = Set.of(
            "blue", "green", "pink", "orange", "cyan", "purple", "royal", "slate"
    );
    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$");

    private final ClassroomRepository classroomRepository;
    private final ClassMemberRepository classMemberRepository;
    private final UserRepository userRepository;
    private final AuditEventService auditEventService;
    private final NotificationService notificationService;
    private final ClassroomEmailService classroomEmailService;
    private final SecureRandom secureRandom = new SecureRandom();

    /** Tạo lớp học mới, sinh mã tham gia 8 ký tự duy nhất và gắn giáo viên hiện tại làm chủ lớp. */
    @Transactional
    public ClassroomResponse createClassroom(User currentUser, CreateClassroomRequest request) {
        requireRole(currentUser, ROLE_TEACHER);
        String className = request.getClassName().trim();
        if (className.isBlank()) throw new AppException(ErrorCode.VALIDATION_ERROR);

        Classroom classroom = Classroom.builder()
                .className(className)
                .description(normalizeDescription(request.getDescription()))
                .classCode(generateUniqueCode())
                .teacher(currentUser)
                .build();
        Classroom saved = classroomRepository.save(classroom);
        auditEventService.record(currentUser, "CLASSROOM_CREATED", "CLASSROOM", saved.getId(), "status=ACTIVE");
        return toClassroomResponse(saved, "OWNED", true);
    }

    /** Giáo viên chủ lớp cập nhật tên và mô tả lớp học dưới khóa bi quan FOR UPDATE. */
    @Transactional
    public ClassroomResponse updateClassroom(User currentUser, String classroomId, CreateClassroomRequest request) {
        Classroom classroom = requireOwnedClassroomForUpdate(currentUser, classroomId);
        String className = request.getClassName().trim();
        if (className.isBlank()) throw new AppException(ErrorCode.VALIDATION_ERROR);

        classroom.setClassName(className);
        classroom.setDescription(normalizeDescription(request.getDescription()));
        Classroom saved = classroomRepository.save(classroom);
        auditEventService.record(currentUser, "CLASSROOM_UPDATED", "CLASSROOM", saved.getId(),
                "fields=className,description");
        return toClassroomResponse(saved, "OWNED", true);
    }

    /**
     * Tùy chỉnh màu chủ đề (themeColor) và ảnh bìa (bannerUrl) cho lớp học.
     * Chỉ chấp nhận màu trong allowlist 8 màu và URL ảnh thuộc preset, Cloudinary hoặc /api/media/local/.
     */
    @Transactional
    public ClassroomResponse customizeAppearance(User currentUser, String classroomId, CustomizeClassroomRequest request) {
        Classroom classroom = requireOwnedClassroomForUpdate(currentUser, classroomId);
        String normalizedTheme = normalizeThemeColor(request.getThemeColor());
        String normalizedBanner = normalizeBannerUrl(request.getBannerUrl());

        classroom.setThemeColor(normalizedTheme);
        classroom.setBannerUrl(normalizedBanner);
        Classroom saved = classroomRepository.save(classroom);
        auditEventService.record(currentUser, "CLASSROOM_APPEARANCE_UPDATED", "CLASSROOM", saved.getId(),
                "themeColor=" + (normalizedTheme == null ? "default" : normalizedTheme));
        return toClassroomResponse(saved, "OWNED", true);
    }

    private String normalizeThemeColor(String rawThemeColor) {
        if (rawThemeColor == null || rawThemeColor.isBlank()) {
            return null;
        }
        String normalized = rawThemeColor.trim().toLowerCase(Locale.ROOT);
        if (!ALLOWED_THEME_COLORS.contains(normalized)) {
            throw new AppException(ErrorCode.VALIDATION_ERROR);
        }
        return normalized;
    }

    private String normalizeBannerUrl(String rawBannerUrl) {
        if (rawBannerUrl == null || rawBannerUrl.isBlank()) {
            return null;
        }
        String trimmed = rawBannerUrl.trim();
        if (trimmed.startsWith("preset:")) {
            String presetKey = trimmed.substring("preset:".length()).trim();
            if (presetKey.isEmpty() || presetKey.length() > 40 || !presetKey.matches("^[a-z0-9-]+$")) {
                throw new AppException(ErrorCode.VALIDATION_ERROR);
            }
            return "preset:" + presetKey;
        }
        if (trimmed.startsWith("https://res.cloudinary.com/") || trimmed.startsWith("/api/media/local/")) {
            return trimmed;
        }
        throw new AppException(ErrorCode.VALIDATION_ERROR);
    }

    /** Đổi mã tham gia lớp học mới dưới khóa FOR UPDATE; mã cũ lập tức hết hiệu lực, thành viên cũ giữ nguyên. */
    @Transactional
    public ClassroomResponse rotateJoinCode(User currentUser, String classroomId) {
        Classroom classroom = requireOwnedClassroomForUpdate(currentUser, classroomId);
        classroom.setClassCode(generateUniqueCode());
        auditEventService.record(currentUser, "CLASSROOM_JOIN_CODE_ROTATED", "CLASSROOM", classroom.getId(), "joinCode=rotated");
        return toClassroomResponse(classroomRepository.save(classroom), "OWNED", true);
    }

    /** Lấy danh sách lớp theo vai trò: TEACHER xem lớp mình tạo, USER xem các lớp đã tham gia (trừ REMOVED). */
    @Transactional
    public List<ClassroomResponse> getMyClassrooms(User currentUser) {
        String role = roleName(currentUser);
        if (ROLE_TEACHER.equals(role)) {
            return classroomRepository.findByTeacher_IdOrderByCreatedAtDesc(currentUser.getId()).stream()
                    .map(classroom -> toClassroomResponse(classroom, "OWNED", true)).toList();
        }
        requireRole(currentUser, ROLE_USER);
        return classMemberRepository.findByStudent_IdOrderByJoinedAtDesc(currentUser.getId()).stream()
                .filter(member -> !REMOVED.equals(member.getStatus()))
                .map(member -> toClassroomResponse(member.getClassroom(), member.getStatus(), false)).toList();
    }

    /**
     * Học viên gửi yêu cầu tham gia lớp bằng mã lớp 8 ký tự.
     * Khóa dòng lớp theo mã để tránh race condition; chặn chủ lớp tự tham gia và người từng bị BLOCKED/REMOVED.
     */
    @Transactional
    public ClassroomResponse joinClassroom(User currentUser, JoinClassroomRequest request) {
        requireRole(currentUser, ROLE_USER);
        String code = request.getClassCode().trim().toUpperCase(Locale.ROOT);
        Classroom classroom = classroomRepository.findByClassCodeForUpdate(code)
                .orElseThrow(() -> new AppException(ErrorCode.RESOURCE_NOT_FOUND));
        if (classroom.getTeacher().getId().equals(currentUser.getId())) {
            throw new AppException(ErrorCode.VALIDATION_ERROR);
        }

        ClassMember existing = classMemberRepository
                .findByClassroom_IdAndStudent_Id(classroom.getId(), currentUser.getId()).orElse(null);
        if (existing != null) {
            if (BLOCKED.equals(existing.getStatus()) || REMOVED.equals(existing.getStatus())) {
                throw new AppException(ErrorCode.UNAUTHORIZED);
            }
            return toClassroomResponse(classroom, existing.getStatus(), false);
        }

        ClassMember member = classMemberRepository.save(ClassMember.builder()
                .classroom(classroom)
                .student(currentUser)
                .status(PENDING)
                .build());
        auditEventService.record(currentUser, "CLASS_MEMBERSHIP_REQUESTED", "CLASS_MEMBERSHIP", member.getId(), "status=PENDING");
        notificationService.createNotification(
                classroom.getTeacher(),
                "Yêu cầu tham gia lớp học mới",
                "Học viên " + currentUser.getUserName() + " (" + currentUser.getUserEmail()
                        + ") vừa gửi yêu cầu tham gia lớp \"" + classroom.getClassName() + "\". Vui lòng vào Quản lý lớp học để phê duyệt.",
                "CLASSROOM_JOIN_REQUEST",
                "/classrooms"
        );
        return toClassroomResponse(classroom, PENDING, false);
    }

    /** Giáo viên xem danh sách thành viên trong lớp, có thể lọc theo trạng thái membership. */
    @Transactional
    public List<ClassMemberResponse> getMembers(User currentUser, String classroomId, String status) {
        Classroom classroom = requireOwnedClassroom(currentUser, classroomId);
        List<ClassMember> members;
        if (status == null || status.isBlank()) {
            members = classMemberRepository.findByClassroom_IdOrderByJoinedAtAsc(classroom.getId());
        } else {
            String normalizedStatus = status.trim().toUpperCase(Locale.ROOT);
            if (!List.of(PENDING, APPROVED, BLOCKED, REMOVED).contains(normalizedStatus)) {
                throw new AppException(ErrorCode.VALIDATION_ERROR);
            }
            members = classMemberRepository.findByClassroom_IdAndStatusOrderByJoinedAtAsc(
                    classroom.getId(), normalizedStatus);
        }
        return members.stream().map(this::toMemberResponse).toList();
    }

    /** Giáo viên duyệt (APPROVED), khóa (BLOCKED) hoặc gỡ (REMOVED) thành viên dưới khóa FOR UPDATE và báo cho học viên. */
    @Transactional
    public ClassMemberResponse changeMemberStatus(User currentUser, String classroomId, String memberId,
                                                   ChangeClassMemberStatusRequest request) {
        Classroom classroom = requireOwnedClassroom(currentUser, classroomId);
        ClassMember member = classMemberRepository.findOwnedForUpdate(memberId, classroom.getId())
                .orElseThrow(() -> new AppException(ErrorCode.RESOURCE_NOT_FOUND));
        String previousStatus = member.getStatus();
        member.setStatus(request.getStatus());
        if (!previousStatus.equals(request.getStatus())) {
            auditEventService.record(currentUser, "CLASS_MEMBERSHIP_STATUS_CHANGED", "CLASS_MEMBERSHIP", member.getId(),
                    "status=" + previousStatus + "->" + request.getStatus());
            if (APPROVED.equals(request.getStatus())) {
                notificationService.createNotification(
                        member.getStudent(),
                        "Yêu cầu tham gia lớp học đã được duyệt",
                        "Giáo viên " + currentUser.getUserName() + " đã chấp thuận bạn vào lớp \""
                                + classroom.getClassName() + "\". Bạn đã có thể truy cập tài liệu và làm bài tập của lớp.",
                        "CLASSROOM_MEMBER_APPROVED",
                        "/classrooms"
                );
            } else if (BLOCKED.equals(request.getStatus()) || REMOVED.equals(request.getStatus())) {
                notificationService.createNotification(
                        member.getStudent(),
                        "Cập nhật trạng thái thành viên lớp học",
                        "Quyền truy cập của bạn tại lớp \"" + classroom.getClassName() + "\" đã được cập nhật ("
                                + (BLOCKED.equals(request.getStatus()) ? "Tạm khóa quyền truy cập" : "Đã gỡ khỏi danh sách lớp") + ").",
                        "CLASSROOM_MEMBER_STATUS",
                        "/classrooms"
                );
            }
        }
        return toMemberResponse(classMemberRepository.save(member));
    }

    private Classroom requireOwnedClassroom(User currentUser, String classroomId) {
        requireRole(currentUser, ROLE_TEACHER);
        return classroomRepository.findById(classroomId)
                .filter(classroom -> classroom.getTeacher().getId().equals(currentUser.getId()))
                .orElseThrow(() -> new AppException(ErrorCode.RESOURCE_NOT_FOUND));
    }

    private Classroom requireOwnedClassroomForUpdate(User currentUser, String classroomId) {
        requireRole(currentUser, ROLE_TEACHER);
        return classroomRepository.findByIdForUpdate(classroomId)
                .filter(classroom -> classroom.getTeacher().getId().equals(currentUser.getId()))
                .orElseThrow(() -> new AppException(ErrorCode.RESOURCE_NOT_FOUND));
    }

    private void requireRole(User user, String expectedRole) {
        if (!expectedRole.equals(roleName(user))) throw new AppException(ErrorCode.UNAUTHORIZED);
    }

    private String roleName(User user) {
        return user.getRole() == null ? "" : user.getRole().getRoleName();
    }

    private String generateUniqueCode() {
        for (int attempt = 0; attempt < 8; attempt++) {
            StringBuilder code = new StringBuilder(8);
            for (int index = 0; index < 8; index++) {
                code.append(CODE_ALPHABET.charAt(secureRandom.nextInt(CODE_ALPHABET.length())));
            }
            if (!classroomRepository.existsByClassCode(code.toString())) return code.toString();
        }
        throw new AppException(ErrorCode.DATA_INTEGRITY_VIOLATION);
    }

    private String normalizeDescription(String description) {
        if (description == null) return null;
        String normalized = description.trim();
        return normalized.isBlank() ? null : normalized;
    }

    /**
     * Đăng thông báo mới lên bảng tin lớp học: lưu thông báo in-app cho toàn bộ học viên APPROVED
     * và gọi ClassroomEmailService gửi email HTML thông báo song song.
     */
    @Transactional
    public int postAnnouncement(User currentUser, String classroomId, ClassroomAnnouncementRequest request) {
        Classroom classroom = requireOwnedClassroom(currentUser, classroomId);
        String content = request.getContent() == null ? "" : request.getContent().trim();
        if (content.isBlank()) {
            throw new AppException(ErrorCode.VALIDATION_ERROR);
        }
        String customTitle = request.getTitle() == null ? "" : request.getTitle().trim();
        String notificationTitle = customTitle.isBlank()
                ? "Thông báo mới từ lớp " + classroom.getClassName()
                : "[" + classroom.getClassName() + "] " + customTitle;
        List<ClassMember> approvedMembers = classMemberRepository
                .findByClassroom_IdAndStatusOrderByJoinedAtAsc(classroom.getId(), APPROVED);
        List<User> approvedStudents = new ArrayList<>();
        for (ClassMember member : approvedMembers) {
            if (member.getStudent() != null) {
                approvedStudents.add(member.getStudent());
            }
            notificationService.createNotification(
                    member.getStudent(),
                    notificationTitle,
                    "Giáo viên " + currentUser.getUserName() + ": " + content,
                    "CLASSROOM_ANNOUNCEMENT",
                    "/classrooms"
            );
        }
        classroomEmailService.sendAnnouncementEmails(classroom, customTitle, content, currentUser, approvedStudents);
        auditEventService.record(currentUser, "CLASSROOM_ANNOUNCEMENT_POSTED", "CLASSROOM", classroom.getId(),
                "recipients=" + approvedMembers.size());
        return approvedMembers.size();
    }

    /**
     * Mời học viên hàng loạt qua danh sách Gmail (tối đa 100 địa chỉ hợp lệ mỗi lần).
     * Nếu Gmail đã có tài khoản ROLE_USER trên hệ thống và chưa vào lớp thì tự động duyệt thẳng APPROVED,
     * tạo thông báo in-app và gửi email xác nhận; ngược lại gửi thư mời kèm mã lớp và link ?joinCode=.
     */
    @Transactional
    public ClassroomInvitationResponse inviteStudentsByEmail(
            User currentUser,
            String classroomId,
            InviteStudentsRequest request
    ) {
        Classroom classroom = requireOwnedClassroom(currentUser, classroomId);
        Set<String> normalizedEmails = new LinkedHashSet<>();
        if (request.getEmails() != null) {
            for (String rawEntry : request.getEmails()) {
                if (rawEntry == null || rawEntry.isBlank()) continue;
                for (String token : rawEntry.split("[,;\\s\\n\\r]+")) {
                    String candidate = token.trim().toLowerCase(Locale.ROOT);
                    if (!candidate.isEmpty() && EMAIL_PATTERN.matcher(candidate).matches()) {
                        normalizedEmails.add(candidate);
                    }
                }
            }
        }
        if (normalizedEmails.isEmpty()) {
            throw new AppException(ErrorCode.VALIDATION_ERROR);
        }
        if (normalizedEmails.size() > 100) {
            throw new AppException(ErrorCode.VALIDATION_ERROR);
        }

        String customMessage = request.getMessage() == null ? null : request.getMessage().trim();
        String teacherEmail = currentUser.getUserEmail() == null ? "" : currentUser.getUserEmail().trim().toLowerCase(Locale.ROOT);

        int emailedCount = 0;
        int autoApprovedCount = 0;
        int alreadyMemberCount = 0;
        List<String> invitedEmails = new ArrayList<>();

        for (String email : normalizedEmails) {
            if (email.equals(teacherEmail)) {
                continue;
            }
            User existingUser = userRepository.findByUserEmailWithRole(email).orElse(null);
            boolean autoApproved = false;

            if (existingUser != null && ROLE_USER.equals(roleName(existingUser))) {
                ClassMember member = classMemberRepository
                        .findByClassroom_IdAndStudent_Id(classroom.getId(), existingUser.getId())
                        .orElse(null);
                if (member != null && APPROVED.equals(member.getStatus())) {
                    alreadyMemberCount++;
                    continue;
                }
                if (member == null) {
                    classMemberRepository.save(ClassMember.builder()
                            .classroom(classroom)
                            .student(existingUser)
                            .status(APPROVED)
                            .build());
                } else {
                    member.setStatus(APPROVED);
                    classMemberRepository.save(member);
                }
                autoApproved = true;
                autoApprovedCount++;
                notificationService.createNotification(
                        existingUser,
                        "Lời mời tham gia lớp học: " + classroom.getClassName(),
                        "Giáo viên " + currentUser.getUserName() + " đã mời và thêm bạn vào lớp \""
                                + classroom.getClassName() + "\"."
                                + (customMessage != null && !customMessage.isBlank() ? " Lời nhắn: " + customMessage : ""),
                        "CLASSROOM_INVITED",
                        "/classrooms"
                );
            }

            classroomEmailService.sendClassroomInvitationEmail(
                    classroom,
                    currentUser,
                    email,
                    customMessage,
                    autoApproved
            );
            emailedCount++;
            invitedEmails.add(email);
        }

        auditEventService.record(
                currentUser,
                "CLASSROOM_INVITATIONS_SENT",
                "CLASSROOM",
                classroom.getId(),
                "emailed=" + emailedCount + ";autoApproved=" + autoApprovedCount + ";alreadyMember=" + alreadyMemberCount
        );

        return ClassroomInvitationResponse.builder()
                .totalProcessed(normalizedEmails.size())
                .emailedCount(emailedCount)
                .autoApprovedCount(autoApprovedCount)
                .alreadyMemberCount(alreadyMemberCount)
                .mailConfigured(classroomEmailService.isConfigured())
                .invitedEmails(invitedEmails)
                .build();
    }

    private ClassroomResponse toClassroomResponse(Classroom classroom, String status, boolean includeCode) {
        long approvedCount = classMemberRepository.countByClassroom_IdAndStatus(classroom.getId(), APPROVED);
        Long pendingCount = includeCode
                ? classMemberRepository.countByClassroom_IdAndStatus(classroom.getId(), PENDING)
                : null;
        return ClassroomResponse.builder()
                .id(classroom.getId())
                .className(classroom.getClassName())
                .description(classroom.getDescription())
                .classCode(includeCode ? classroom.getClassCode() : null)
                .themeColor(classroom.getThemeColor())
                .bannerUrl(classroom.getBannerUrl())
                .teacherName(classroom.getTeacher().getUserName())
                .teacherEmail(classroom.getTeacher().getUserEmail())
                .status(status)
                .approvedMemberCount(approvedCount)
                .pendingMemberCount(pendingCount)
                .createdAt(classroom.getCreatedAt())
                .build();
    }

    private ClassMemberResponse toMemberResponse(ClassMember member) {
        return ClassMemberResponse.builder()
                .id(member.getId())
                .studentId(member.getStudent().getId())
                .studentName(member.getStudent().getUserName())
                .studentEmail(member.getStudent().getUserEmail())
                .status(member.getStatus())
                .joinedAt(member.getJoinedAt())
                .build();
    }
}
