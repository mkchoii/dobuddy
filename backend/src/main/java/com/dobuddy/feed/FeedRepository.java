package com.dobuddy.feed;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface FeedRepository extends JpaRepository<Feed, Integer> {
    boolean existsByTaskId(Integer taskId);

    @Query("""
            select f from Feed f
            join fetch f.user u
            join fetch f.task t
            where t.isCompleted = true
              and exists (select 1 from StudyMember sm where sm.user.id = u.id)
            order by f.createdAt desc, f.id desc
            """)
    List<Feed> findAllVisibleOrderByCreatedAtDesc();
}
