package com.softtek.agentic.fabric.repository;

import com.softtek.agentic.fabric.entity.Approval;
import com.softtek.agentic.fabric.security.Role;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface ApprovalRepository extends JpaRepository<Approval, UUID> {
    List<Approval> findByRevisionId(UUID revisionId);
    Optional<Approval> findByRevisionIdAndRole(UUID revisionId, Role role);
}
