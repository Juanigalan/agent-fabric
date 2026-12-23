package com.softtek.agentic.fabric;

import com.softtek.agentic.fabric.config.AiProperties;
import com.softtek.agentic.fabric.security.JwtProperties;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;

@SpringBootApplication
@EnableConfigurationProperties({JwtProperties.class, AiProperties.class})
public class AgenticFabricBackendApplication {

	public static void main(String[] args) {
		SpringApplication.run(AgenticFabricBackendApplication.class, args);
	}

}
