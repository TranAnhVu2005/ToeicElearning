package com.ctu_cit_nienLuanNganh.toeicLearning.repository;

import com.ctu_cit_nienLuanNganh.toeicLearning.entity.ClassMember;
import com.ctu_cit_nienLuanNganh.toeicLearning.repository.base.BaseRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

/**
 * Truy vấn dữ liệu thành viên lớp học (ClassMember).
 * Hỗ trợ kiểm tra tư cách thành viên, đếm sĩ số và khóa bản ghi khi học viên tham gia hoặc rời lớp.
 */
public interface ClassMemberRepository extends BaseRepository<ClassMember, String> {
    Optional<ClassMember> findByClassroom_IdAndStudent_Id(String classroomId, String studentId);

    // Khóa dòng thành viên theo (class_id, student_id) khi xử lý tham gia lớp / chấp nhận lời mời để tránh ghi đè đồng thời.
    // Dùng native SQL SELECT ... FOR UPDATE vì Hibernate 7.4 sinh "FOR UPDATE OF alias" gây lỗi cú pháp trên MariaDB.
    @Query(value = "SELECT m.* FROM class_member m WHERE m.class_id = :classroomId AND m.student_id = :studentId FOR UPDATE",
            nativeQuery = true)
    Optional<ClassMember> findForUpdateByClassroomAndStudent(@Param("classroomId") String classroomId,
                                                             @Param("studentId") String studentId);

    // Khóa dòng thành viên thuộc đúng lớp học (theo memberId + classroomId) khi giáo viên duyệt hoặc xóa thành viên.
    // Dùng native SQL SELECT ... FOR UPDATE để tương thích MariaDB/Hibernate 7.4, tránh lỗi "FOR UPDATE OF alias".
    @Query(value = "SELECT m.* FROM class_member m WHERE m.id = :memberId AND m.class_id = :classroomId FOR UPDATE",
            nativeQuery = true)
    Optional<ClassMember> findOwnedForUpdate(@Param("memberId") String memberId,
                                             @Param("classroomId") String classroomId);

    List<ClassMember> findByStudent_IdOrderByJoinedAtDesc(String studentId);
    List<ClassMember> findByClassroom_IdOrderByJoinedAtAsc(String classroomId);
    List<ClassMember> findByClassroom_IdAndStatusOrderByJoinedAtAsc(String classroomId, String status);
    long countByClassroom_IdAndStatus(String classroomId, String status);
}
