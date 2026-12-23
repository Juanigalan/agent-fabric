package com.softtek.agentic.fabric.repository;

import com.softtek.agentic.fabric.entity.Initiative;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface InitiativeRepository extends JpaRepository<Initiative, UUID> {
    List<Initiative> findByProjectIdOrderByUpdatedAtDesc(UUID projectId);
}
