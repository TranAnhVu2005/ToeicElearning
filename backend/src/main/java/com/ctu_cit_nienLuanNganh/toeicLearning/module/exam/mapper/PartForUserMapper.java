package com.ctu_cit_nienLuanNganh.toeicLearning.module.exam.mapper;

import com.ctu_cit_nienLuanNganh.toeicLearning.entity.ContextQuestion;
import com.ctu_cit_nienLuanNganh.toeicLearning.entity.Part;
import com.ctu_cit_nienLuanNganh.toeicLearning.entity.Test;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.exam.dto.PartForUserResponseDTO;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Mapper gom thông tin Test, Part và danh sách ContextQuestion thành PartForUserResponseDTO.
 * Được ExamServiceImpl.getPart gọi sau khi đã kiểm tra quyền truy cập đề và ký URL media.
 */
@Component
public class PartForUserMapper {
    /** Đóng gói tên đề, tên Part và danh sách cụm câu hỏi của Part đó cho phản hồi API. */
    public PartForUserResponseDTO toDTO(Test test, Part part, List<ContextQuestion> contextQuestionList){
        return PartForUserResponseDTO
                .builder()
                .nameTest(test.getTitleTest())
                .namePart(part.getNamePart())
                .contextQuestionList(contextQuestionList)
                .build();
    }
}
