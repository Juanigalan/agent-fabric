package com.softtek.agentic.fabric.service;

import com.softtek.agentic.fabric.dto.GenesisDesignDto;
import com.softtek.agentic.fabric.dto.SaveGenesisDesignRequest;
import com.softtek.agentic.fabric.entity.GenesisDesign;
import com.softtek.agentic.fabric.entity.Revision;
import com.softtek.agentic.fabric.repository.GenesisDesignRepository;
import com.softtek.agentic.fabric.repository.RevisionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;
import java.util.UUID;

@Service
public class GenesisDesignService {

    private final GenesisDesignRepository genesisDesignRepository;
    private final RevisionRepository revisionRepository;

    public GenesisDesignService(GenesisDesignRepository genesisDesignRepository, RevisionRepository revisionRepository) {
        this.genesisDesignRepository = genesisDesignRepository;
        this.revisionRepository = revisionRepository;
    }

    @Transactional(readOnly = true)
    public GenesisDesignDto findByRevision(UUID revisionId) {
        return genesisDesignRepository.findByRevisionId(revisionId)
                .map(GenesisDesignDto::fromEntity)
                .orElse(null);
    }

    @Transactional
    public GenesisDesignDto save(SaveGenesisDesignRequest request) {
        Revision revision = revisionRepository.findById(request.revisionId())
                .orElseThrow(() -> new IllegalArgumentException("Revisión no encontrada"));

        GenesisDesign design = genesisDesignRepository.findByRevisionId(request.revisionId())
                .orElseGet(() -> GenesisDesign.builder().revision(revision).build());

        design.setDeployment(request.deployment());
        design.setCloudProvider(request.cloudProvider());
        design.setUsersChannel(request.usersChannel());
        design.setIntegrationProfile(request.integrationProfile());
        design.setDataType(request.dataType());
        design.setSecurityProfile(request.securityProfile());
        design.setPatterns(defaultMap(request.patterns()));
        design.setInfrastructure(defaultMap(request.infrastructure()));
        design.setSecurity(defaultMap(request.security()));
        design.setIntegrations(defaultMap(request.integrations()));
        design.setSummary(request.summary());

        return GenesisDesignDto.fromEntity(genesisDesignRepository.save(design));
    }

    private Map<String, Object> defaultMap(Map<String, Object> value) {
        return value != null ? value : Map.of();
    }
}
