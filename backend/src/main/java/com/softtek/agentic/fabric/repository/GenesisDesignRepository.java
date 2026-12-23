package com.softtek.agentic.fabric.repository;

import com.softtek.agentic.fabric.entity.GenesisDesign;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface GenesisDesignRepository extends JpaRepository<GenesisDesign, UUID> {
    Optional<GenesisDesign> findByRevisionId(UUID revisionId);
}
