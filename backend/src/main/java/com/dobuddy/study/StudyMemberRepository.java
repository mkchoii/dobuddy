package com.dobuddy.study;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface StudyMemberRepository extends JpaRepository<StudyMember, Integer> {

    long countByStudyId(Integer studyId);

    @Query("select count(distinct sm.user.id) from StudyMember sm where sm.study.cohortNo = :cohortNo")
    long countDistinctUsersByCohortNo(@Param("cohortNo") Short cohortNo);

    boolean existsByStudyIdAndUserId(
            Integer studyId,
            Integer userId
    );

    List<StudyMember> findAllByStudyId(Integer studyId);

    @EntityGraph(attributePaths = {"study", "user"})
    List<StudyMember> findAllByStudyCohortNo(Short cohortNo);

    Optional<StudyMember> findByIdAndStudyId(Integer studyMemberId, Integer studyId);
    void deleteAllByUserId(Integer userId);
    Optional<StudyMember> findByUserId(Integer userId);
    boolean existsByUserId(Integer userId);
    Optional<StudyMember> findByStudyIdAndUserId(
            Integer StudyId,
            Integer UserId
    );
    void deleteAllByStudyId(Integer studyId);
}
